export const PICTURE_SHAPES = ['story', 'post'] as const
export type PictureShape = (typeof PICTURE_SHAPES)[number]

export function isPictureShape(value: string): value is PictureShape {
  return PICTURE_SHAPES.some(shape => shape === value)
}
