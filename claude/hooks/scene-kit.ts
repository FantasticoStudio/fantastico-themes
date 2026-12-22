// What every scene shares: the box it is drawn in, how its sides come back into
// view in any window, a seeded random, and what a theme hands the mod.

import type { ThemeSetArgs } from 'claude-code'

import type { SessionProgress } from '../types'
import { r } from './glyphs'

/** The box every scene is drawn in, cropped to fill the window. */
export const W = 1600
export const H = 1000

/** One theme of the mod. */
export type Theme = {
  /** The scene's name and the command's argument. */
  id: string
  title: string
  /** `full` false leaves out style and sound, for a build that refuses them. */
  look: (full: boolean) => ThemeSetArgs
  scene: (progress: SessionProgress) => string
  alt: string
  /** How many clicks on the backdrop do something; the last one earns `clickDone`. */
  clickLimit: number
  clickDone: string
  /** makeColors' notes; a line that starts "Desktop won't paint" stops the look. */
  problems: readonly string[]
  /** One line for /fantastico. */
  blurb: string
}

/** A repeatable random sequence, so a scene draws the same way every time. */
export function seeded(seed: number): () => number {
  let state = seed >>> 0

  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0

    return state / 4294967296
  }
}

// ---------------------------------------------------------------- poses

/**
 * What a moving part looks like in each pose, as CSS declarations. The scenes
 * hold no CSS animation, not even a stepped one: a single one makes the desktop
 * app redraw the window at every frame of the screen, which cost 9% of a GPU
 * and a CPU core for as long as the scene was in view. A scene is a still
 * drawing instead, and the mod draws the next one once a beat while Claude works.
 */
export type Move = {
  /** At rest, while nothing happens (pose 0); the markup as it stands when left out. */
  rest?: string
  /** For one beat after something happened (pose 1): a tool call, the end of a turn, a click. */
  fresh?: string
  /** While Claude works (pose 2 and on), one after the other, then again from the first. */
  poses?: readonly string[]
}

/** The moving parts of a scene by CSS selector; a later one wins over an earlier. */
export type Moves = Readonly<Record<string, Move>>

/** The pose that shows what just happened. */
export const FRESH = 1

/** The frame of a spent usage window blinks in every scene while Claude works. */
const SHARED_MOVES: Moves = { '.qblink': { poses: ['opacity:.25', ''] } }

/** The CSS that puts a scene's moving parts in one pose. */
export function poseRules(moves: Moves, pose = 0): string {
  return Object.entries({ ...moves, ...SHARED_MOVES })
    .map(([selector, { rest = '', fresh = rest, poses = [] }]) => {
      const rule = pose < FRESH ? rest : pose === FRESH ? fresh : (poses[(pose - FRESH - 1) % poses.length] ?? rest)

      return rule === '' ? '' : `${selector}{${rule}}`
    })
    .join('')
}

/** The same poses, started `by` beats later, so that two parts don't move as one. */
export function later(poses: readonly string[], by: number): string[] {
  return poses.map((_, i) => poses[(i + by) % poses.length] ?? '')
}

/** Poses that move a part to each point in turn. */
export function moveTo(...points: readonly (readonly [number, number])[]): string[] {
  return points.map(([x, y]) => `transform:translate(${x}px,${y}px)`)
}

/** Poses that turn a part to each angle in turn. */
export function turnTo(...degrees: readonly number[]): string[] {
  return degrees.map(angle => `transform:rotate(${angle}deg)`)
}

const NARROW: readonly (readonly [number, number])[] = [
  [3, 2], [7, 5], [13, 10], [6, 5], [11, 10], [1, 1], [9, 10], [4, 5], [7, 10], [3, 5], [1, 2],
]
const WIDE: readonly (readonly [number, number])[] = [[9, 5], [2, 1], [11, 5], [12, 5], [13, 5], [3, 1], [7, 2]]

/**
 * CSS that keeps the four side groups in view. LT and LB hold the left
 * subjects, RT and RB the right ones; T and B are bands at the top and bottom.
 * Narrower than 16:10 the sides are cropped, so each side slides inwards; wider,
 * top and bottom are cropped, so each side shrinks around its middle and the
 * bands move in.
 */
export function fitRules(): string {
  let css = '.LT,.LB{transform-origin:0px 500px}.RT,.RB{transform-origin:1600px 500px}'

  for (const [num, den] of NARROW) {
    const dx = Math.round(W / 2 - (H / 2) * (num / den))
    css += `@media (max-aspect-ratio:${num}/${den}){.LT,.LB{transform:translate(${dx}px,0)}.RT,.RB{transform:translate(${-dx}px,0)}}`
  }
  for (const [num, den] of WIDE) {
    const k = W / H / (num / den)
    const dy = Math.round((H / 2) * (1 - k))
    const scale = Math.round(k * 1000) / 1000
    css += `@media (min-aspect-ratio:${num}/${den}){.LT,.LB,.RT,.RB{transform:scale(${scale})}.T{transform:translate(0,${dy}px)}.B{transform:translate(0,${-dy}px)}}`
  }

  return css
}

// ---------------------------------------------------------------- pixel art

// A 5 by 7 pixel font for the games' interfaces: each row of a glyph, top to bottom.
const FONT: Readonly<Record<string, string>> = {
  '0': '01110 10001 10011 10101 11001 10001 01110',
  '1': '00100 01100 00100 00100 00100 00100 01110',
  '2': '01110 10001 00001 00010 00100 01000 11111',
  '3': '11111 00010 00100 00010 00001 10001 01110',
  '4': '00010 00110 01010 10010 11111 00010 00010',
  '5': '11111 10000 11110 00001 00001 10001 01110',
  '6': '00110 01000 10000 11110 10001 10001 01110',
  '7': '11111 00001 00010 00100 01000 01000 01000',
  '8': '01110 10001 10001 01110 10001 10001 01110',
  '9': '01110 10001 10001 01111 00001 00010 01100',
  A: '01110 10001 10001 11111 10001 10001 10001',
  B: '11110 10001 10001 11110 10001 10001 11110',
  C: '01110 10001 10000 10000 10000 10001 01110',
  D: '11110 10001 10001 10001 10001 10001 11110',
  E: '11111 10000 10000 11110 10000 10000 11111',
  F: '11111 10000 10000 11110 10000 10000 10000',
  G: '01110 10001 10000 10111 10001 10001 01111',
  H: '10001 10001 10001 11111 10001 10001 10001',
  I: '01110 00100 00100 00100 00100 00100 01110',
  J: '00111 00010 00010 00010 00010 10010 01100',
  K: '10001 10010 10100 11000 10100 10010 10001',
  L: '10000 10000 10000 10000 10000 10000 11111',
  M: '10001 11011 10101 10101 10001 10001 10001',
  N: '10001 10001 11001 10101 10011 10001 10001',
  O: '01110 10001 10001 10001 10001 10001 01110',
  P: '11110 10001 10001 11110 10000 10000 10000',
  Q: '01110 10001 10001 10001 10101 10010 01101',
  R: '11110 10001 10001 11110 10100 10010 10001',
  S: '01111 10000 10000 01110 00001 00001 11110',
  T: '11111 00100 00100 00100 00100 00100 00100',
  U: '10001 10001 10001 10001 10001 10001 01110',
  V: '10001 10001 10001 10001 10001 01010 00100',
  W: '10001 10001 10001 10101 10101 10101 01010',
  X: '10001 10001 01010 00100 01010 10001 10001',
  Y: '10001 10001 01010 00100 00100 00100 00100',
  Z: '11111 00001 00010 00100 01000 10000 11111',
  '/': '00001 00010 00010 00100 01000 01000 10000',
  ':': '00000 01100 01100 00000 01100 01100 00000',
  '.': '00000 00000 00000 00000 00000 01100 01100',
  '-': '00000 00000 00000 11111 00000 00000 00000',
  '+': '00000 00100 00100 11111 00100 00100 00000',
  '?': '01110 10001 00001 00110 00100 00000 00100',
  '%': '11000 11001 00010 00100 01000 10011 00011',
  '<': '00010 00100 01000 10000 01000 00100 00010',
  ' ': '00000 00000 00000 00000 00000 00000 00000',
}

/** Path data for a bitmap of '1' pixels: one rectangle per run of lit pixels in a row. */
export function bitmap(rows: readonly string[], x: number, y: number, px: number, lit = '1'): string {
  let d = ''

  rows.forEach((row, j) => {
    let i = 0
    while (i < row.length) {
      if (row[i] !== lit) {
        i++
        continue
      }
      let run = 1
      while (row[i + run] === lit) {
        run++
      }
      d += `M${r(x + i * px)} ${r(y + j * px)}h${r(run * px)}v${r(px)}h${r(-run * px)}z`
      i += run
    }
  })

  return d
}

/** Path data for a line of pixel text, its top left at (x, y); each glyph is 6 pixels wide with its gap. */
export function pixelText(text: string, x: number, y: number, px: number): string {
  let d = ''

  ;[...text.toUpperCase()].forEach((character, i) => {
    const glyph = FONT[character] ?? FONT[' '] ?? ''
    d += bitmap(glyph.split(' '), x + i * 6 * px, y, px)
  })

  return d
}

/**
 * A pixel-art sprite: each row a string where a character names a color
 * ('.' is empty) and `colors` maps it to a class. One path per color.
 */
export function sprite(rows: readonly string[], colors: Readonly<Record<string, string>>, x: number, y: number, px: number): string {
  let s = ''

  for (const [code, name] of Object.entries(colors)) {
    const d = bitmap(rows, x, y, px, code)
    if (d !== '') {
      s += `<path class="${name}" d="${d}"/>`
    }
  }

  return s
}