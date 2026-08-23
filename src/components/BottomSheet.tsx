'use client'
import { useState, useRef, useEffect, useCallback } from 'react'
import { Z_INDEX } from '@/lib/mapUiConstants'

interface BottomSheetProps {
  isOpen: boolean
  onClose: () => void
  children: React.ReactNode
  snapPoints?: number[] // Heights in vh (e.g., [30, 60, 90])
  defaultSnap?: number // Index of default snap point
  // Rendered between the drag handle and the scrollable content, and part
  // of the same draggable hit area as the handle (e.g. a tab bar). Without
  // this, only the ~28px handle bar itself can start a drag, which reads as
  // "the sheet won't move" when a thumb naturally lands just below it.
  header?: React.ReactNode
}

// Drag physics tuned to feel like Instagram's comments sheet: the sheet
// tracks the finger 1:1 (no threshold/step snapping while dragging), and
// only decides which snap point to settle on - or whether to close - once
// the finger lifts, based on where it ended up and how fast it was moving.
const VELOCITY_CLOSE_THRESHOLD = 0.6 // px/ms downward to force-close regardless of position
const VELOCITY_FLICK_THRESHOLD = 0.35 // px/ms to honor direction over nearest-point snapping
const RUBBER_BAND_RESISTANCE = 0.4 // how much drag "fights back" past the top-most snap point

export default function BottomSheet({
  isOpen,
  onClose,
  children,
  snapPoints = [40, 85],
  defaultSnap = 0,
  header
}: BottomSheetProps) {
  const [currentSnap, setCurrentSnap] = useState(defaultSnap)
  const [isDragging, setIsDragging] = useState(false)
  const sheetRef = useRef<HTMLDivElement>(null)

  const maxSnapVh = Math.max(...snapPoints)

  // Drag bookkeeping lives in refs, not state - touchmove fires far too
  // often for setState-per-frame to stay smooth, so we write directly to
  // the DOM via style.transform and only touch React state on release.
  const dragState = useRef({
    startClientY: 0,
    startTranslateY: 0,
    lastClientY: 0,
    lastTimestamp: 0,
    velocity: 0, // px/ms, positive = moving down
  })

  const vhToPx = useCallback((vh: number) => (vh / 100) * window.innerHeight, [])

  const translateYForSnap = useCallback((snapIndex: number) => {
    return vhToPx(maxSnapVh) - vhToPx(snapPoints[snapIndex])
  }, [maxSnapVh, snapPoints, vhToPx])

  const closeTranslateY = useCallback(() => vhToPx(maxSnapVh), [maxSnapVh, vhToPx])

  const applyTransform = useCallback((translateY: number, animate: boolean) => {
    const el = sheetRef.current
    if (!el) return
    el.style.transition = animate ? 'transform 0.35s cubic-bezier(0.32, 0.72, 0, 1)' : 'none'
    el.style.transform = `translateY(${Math.max(0, translateY)}px)`
  }, [])

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
      setCurrentSnap(defaultSnap)
      // Start off-screen and animate in, rather than popping straight to
      // the snap position.
      requestAnimationFrame(() => {
        applyTransform(closeTranslateY(), false)
        requestAnimationFrame(() => {
          applyTransform(translateYForSnap(defaultSnap), true)
        })
      })
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen])

  // Keep the sheet correctly positioned across viewport resizes (e.g.
  // mobile keyboard/orientation change) while not actively dragging.
  useEffect(() => {
    if (!isOpen || isDragging) return
    const handleResize = () => applyTransform(translateYForSnap(currentSnap), false)
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [isOpen, isDragging, currentSnap, applyTransform, translateYForSnap])

  const beginDrag = (clientY: number) => {
    const el = sheetRef.current
    if (!el) return
    setIsDragging(true)
    const currentTransform = new DOMMatrixReadOnly(getComputedStyle(el).transform)
    dragState.current = {
      startClientY: clientY,
      startTranslateY: currentTransform.m42,
      lastClientY: clientY,
      lastTimestamp: performance.now(),
      velocity: 0,
    }
    el.style.transition = 'none'
  }

  const updateDrag = (clientY: number) => {
    const el = sheetRef.current
    if (!el) return

    const now = performance.now()
    const dt = now - dragState.current.lastTimestamp
    if (dt > 0) {
      dragState.current.velocity = (clientY - dragState.current.lastClientY) / dt
    }
    dragState.current.lastClientY = clientY
    dragState.current.lastTimestamp = now

    let translateY = dragState.current.startTranslateY + (clientY - dragState.current.startClientY)

    // Rubber-band past the tallest snap point instead of hard-stopping -
    // the sheet can still be pulled up a bit, it just resists.
    if (translateY < 0) {
      translateY = translateY * RUBBER_BAND_RESISTANCE
    }

    applyTransform(translateY, false)
  }

  const endDrag = () => {
    const el = sheetRef.current
    if (!el) return
    setIsDragging(false)

    const currentTransform = new DOMMatrixReadOnly(getComputedStyle(el).transform)
    const endTranslateY = Math.max(0, currentTransform.m42)
    const velocity = dragState.current.velocity // px/ms, positive = down

    // Fast downward flick closes regardless of how far it's traveled.
    if (velocity > VELOCITY_CLOSE_THRESHOLD) {
      applyTransform(closeTranslateY(), true)
      onClose()
      return
    }

    // A clear flick (up or down) honors direction over nearest-point
    // snapping, matching how Instagram's sheet feels responsive to gesture
    // speed rather than just final position.
    let targetSnap = currentSnap
    if (velocity > VELOCITY_FLICK_THRESHOLD) {
      targetSnap = Math.max(0, currentSnap - 1)
    } else if (velocity < -VELOCITY_FLICK_THRESHOLD) {
      targetSnap = Math.min(snapPoints.length - 1, currentSnap + 1)
    } else {
      // Otherwise settle on whichever snap point (or fully closed) ended
      // up physically closest to where the finger let go.
      let bestDistance = Math.abs(endTranslateY - closeTranslateY())
      let bestIsClose = true
      snapPoints.forEach((_, index) => {
        const distance = Math.abs(endTranslateY - translateYForSnap(index))
        if (distance < bestDistance) {
          bestDistance = distance
          bestIsClose = false
          targetSnap = index
        }
      })
      if (bestIsClose) {
        applyTransform(closeTranslateY(), true)
        onClose()
        return
      }
    }

    setCurrentSnap(targetSnap)
    applyTransform(translateYForSnap(targetSnap), true)
  }

  const handleTouchStart = (e: React.TouchEvent) => beginDrag(e.touches[0].clientY)
  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return
    updateDrag(e.touches[0].clientY)
  }
  const handleTouchEnd = () => {
    if (!isDragging) return
    endDrag()
  }

  const handleMouseDown = (e: React.MouseEvent) => beginDrag(e.clientY)

  useEffect(() => {
    if (!isDragging) return
    const handleMouseMove = (e: MouseEvent) => updateDrag(e.clientY)
    const handleMouseUp = () => endDrag()
    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)
    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDragging])

  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.4)',
          zIndex: Z_INDEX.bottomSheet,
          opacity: isOpen ? 1 : 0,
          transition: 'opacity 0.3s ease'
        }}
      />

      {/* Bottom Sheet */}
      <div
        ref={sheetRef}
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          height: `${maxSnapVh}vh`,
          background: 'var(--background)',
          borderTopLeftRadius: 'var(--radius-lg)',
          borderTopRightRadius: 'var(--radius-lg)',
          boxShadow: '0 -4px 20px rgba(0, 0, 0, 0.3)',
          zIndex: Z_INDEX.bottomSheetContent,
          willChange: 'transform',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}
      >
        {/* Drag zone: the handle bar plus any header content (e.g. a tab
            row) share one hit area, so a thumb landing anywhere in this
            region - not just on the thin 4px bar - can drag the sheet. */}
        <div
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onMouseDown={handleMouseDown}
          style={{
            cursor: 'grab',
            flexShrink: 0,
            touchAction: 'none'
          }}
        >
          <div
            style={{
              padding: '1rem 0.75rem 0.5rem',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              minHeight: '44px',
              boxSizing: 'border-box'
            }}
          >
            <div
              style={{
                width: '40px',
                height: '4px',
                borderRadius: '2px',
                background: 'var(--muted-foreground)',
                opacity: 0.4
              }}
            />
          </div>
          {header && (
            <div style={{ padding: '0 1rem' }}>
              {header}
            </div>
          )}
        </div>

        {/* Content */}
        <div
          style={{
            flex: 1,
            overflowY: isDragging ? 'hidden' : 'auto',
            padding: '0 1rem 1rem 1rem'
          }}
        >
          {children}
        </div>
      </div>
    </>
  )
}
