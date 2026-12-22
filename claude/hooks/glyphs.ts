// Stroke letters for the scenes: geometric, like the type in What Da Font's cases.
// A scene may not embed fonts, so every letter is a path. Each glyph sits in a
// box 10 units wide and 14 tall and is drawn as a stroke, never filled.

export const GLYPH_WIDTH = 10
export const GLYPH_HEIGHT = 14

const GLYPHS: Readonly<Record<string, string>> = {
  A: 'M0.5 14L5 0L9.5 14M2.2 8.6H7.8',
  B: 'M1 14V0H5.6A3.3 3.4 0 0 1 5.6 6.8H1M5.6 6.8H6A3.6 3.6 0 0 1 6 14H1',
  C: 'M9 2A5 7 0 1 0 9 12',
  D: 'M1 0V14H4A6 7 0 0 0 4 0Z',
  E: 'M9.5 0H1V14H9.5M1 7H8',
  F: 'M9.5 0H1V14M1 7H8',
  G: 'M9 2A5 7 0 1 0 10.5 7H6',
  H: 'M1 0V14M9 0V14M1 7H9',
  I: 'M5 0V14',
  J: 'M8 0V10A3.5 4 0 0 1 1 10',
  K: 'M1 0V14M9.5 0L1 8.5M4.2 5.6L9.5 14',
  L: 'M1 0V14H9',
  M: 'M1 14V0L5 10L9 0V14',
  N: 'M1 14V0L9 14V0',
  O: 'M5 0A4.6 7 0 1 0 5 14A4.6 7 0 1 0 5 0',
  P: 'M1 14V0H5.6A3.5 3.5 0 0 1 5.6 7H1',
  Q: 'M5 0A4.6 7 0 1 0 5 14A4.6 7 0 1 0 5 0M6.5 10L10 14.5',
  R: 'M1 14V0H5.6A3.5 3.5 0 0 1 5.6 7H1M5 7L9.5 14',
  S: 'M9.2 2.2C7.8 0 2 0 1.5 3.4C1 7 9.6 6.4 9.6 10.4C9.6 14.6 2.4 15 0.8 11.8',
  T: 'M0 0H10M5 0V14',
  U: 'M1 0V9A4 5 0 0 0 9 9V0',
  V: 'M0.5 0L5 14L9.5 0',
  W: 'M0 0L2.5 14L5 4L7.5 14L10 0',
  X: 'M0.8 0L9.2 14M9.2 0L0.8 14',
  Y: 'M0.5 0L5 7L9.5 0M5 7V14',
  Z: 'M1 0H9.2L0.8 14H9.2',
  '0': 'M5 0A4.2 7 0 1 0 5 14A4.2 7 0 1 0 5 0',
  '1': 'M2.6 3L6 0V14',
  '2': 'M1.2 3.6C1.2 -0.8 9 -0.8 9 3.8C9 7 1 10 1 14H9.4',
  '3': 'M1 0.6H9L4.6 5.8C10.2 5.4 10.4 14 5 14C3 14 1.6 13.3 0.8 12',
  '4': 'M7.4 14V0L0.6 9.8H9.8',
  '5': 'M9 0H2L1.3 6.2C3 5 9.8 5 9.7 9.8C9.6 14.6 3 15 1 12',
  '6': 'M7.8 0.6L2.2 7.8M1.2 9.8A3.8 4.2 0 1 0 8.8 9.8A3.8 4.2 0 1 0 1.2 9.8',
  '7': 'M0.6 0H9.4L4 14',
  '8': 'M5 6.4A3.4 3.2 0 1 1 5 0A3.4 3.2 0 1 1 5 6.4A4 3.8 0 1 0 5 14A4 3.8 0 1 0 5 6.4',
  '9': 'M2.2 13.4L7.8 6.2M8.8 4.2A3.8 4.2 0 1 0 1.2 4.2A3.8 4.2 0 1 0 8.8 4.2',
  '?': 'M1.4 3.6C1.4 -0.8 8.8 -0.8 8.8 3.6C8.8 6.2 5 6.6 5 9.6M5 12.8V13.4',
  // For claude_2's gauge: times, dates and shares. A dot is a stroke short enough for its round cap.
  ':': 'M5 3.6V4.4M5 10.6V11.4',
  '/': 'M8.5 0L1.5 14',
  '%': 'M8.6 0.6L1.4 13.4M2.6 0.6A1.8 2.4 0 1 0 2.6 5.4A1.8 2.4 0 1 0 2.6 0.6M7.4 8.6A1.8 2.4 0 1 0 7.4 13.4A1.8 2.4 0 1 0 7.4 8.6',
  '<': 'M9 1.5L1 7L9 12.5',
}

/** Rounds a coordinate to one decimal, to keep the markup short. */
export function r(value: number): string {
  return String(Math.round(value * 10) / 10)
}

/** The letter a glyph exists for: A to Z and 0 to 9, anything else a question mark. */
export function glyphFor(character: string): string {
  const upper = character.toUpperCase()

  return GLYPHS[upper] === undefined ? '?' : upper
}

/** How far one letter moves the pen, at a given letter height and tracking. */
export function advanceOf(height: number, tracking: number): number {
  return (GLYPH_WIDTH * (1 + tracking) * height) / GLYPH_HEIGHT
}

/** The width a row of `count` letters takes. */
export function rowWidth(count: number, height: number, tracking: number): number {
  if (count <= 0) {
    return 0
  }

  return advanceOf(height, tracking) * (count - 1) + (GLYPH_WIDTH * height) / GLYPH_HEIGHT
}

/** The width `letters` draws a text at: a space moves the pen less than a letter. */
export function textWidth(text: string, height: number, tracking = 0.35): number {
  const advance = advanceOf(height, tracking)
  let pen = 0
  let end = 0

  for (const character of text) {
    if (character === ' ') {
      pen += advance * 0.6
      continue
    }
    end = pen + (GLYPH_WIDTH * height) / GLYPH_HEIGHT
    pen += advance
  }

  return end
}

/**
 * Paths for a row of letters, its top left corner at (x, y), each letter
 * `height` tall. `mirrored` flips every letter as it sits on a piece of type.
 * The caller wraps the result in a group that sets the stroke.
 */
export function letters(text: string, x: number, y: number, height: number, mirrored = false, tracking = 0.35): string {
  const scale = height / GLYPH_HEIGHT
  const k = Math.round(scale * 1000) / 1000
  const advance = advanceOf(height, tracking)
  let pen = x
  let out = ''

  for (const character of text) {
    if (character === ' ') {
      pen += advance * 0.6
      continue
    }
    const d = GLYPHS[glyphFor(character)] ?? ''
    const transform = mirrored
      ? `translate(${r(pen + GLYPH_WIDTH * scale)} ${r(y)}) scale(${-k} ${k})`
      : `translate(${r(pen)} ${r(y)}) scale(${k})`
    out += `<path d="${d}" transform="${transform}"/>`
    pen += advance
  }

  return out
}
