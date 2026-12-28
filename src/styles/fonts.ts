import { Instrument_Sans, Newsreader } from 'next/font/google'

const sans = Instrument_Sans({ variable: '--font-sans', subsets: ['latin'] })
const serif = Newsreader({ variable: '--font-serif', subsets: ['latin'], axes: ['opsz'] })

/** Goes on <html>: theme variables on :root can't see fonts set any lower */
export const fontVariables = `${sans.variable} ${serif.variable}`
