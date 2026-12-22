// claude_2's gauge, laid out the same way in every scene: a title with the time
// of the reading, then a row for each window (its name, a segmented bar in a
// frame, the share used on the right) with the reset under it. Each scene gives
// the look: where it sits, how big, which letters and which classes, and draws
// the object it is on (a HUD, a proof on the wall, a chalkboard, a screen).

import type { Claude2Gauge, QuotaGauge } from '../types'
import { percentText } from './claude2-quota'
import { letters, r, textWidth } from './glyphs'
import { pixelText } from './scene-kit'

/** Segments of a bar: one lit for each tenth of the window used. */
export const QUOTA_SEGMENTS = 10

/** Draws a line of text, its top left at (x, y), `size` as the scene's letters read it. */
export type GaugeWrite = (text: string, x: number, y: number, size: number, cls: string) => string

export type GaugeLook = {
  /** The left edge of the title and of the windows' names, and the top of the title. */
  x: number
  y: number
  /** Where the share used and the time of the reading end, on the right. */
  right: number
  /** The bar's frame: left edge, width and height. The segments sit 3 units inside it. */
  barX: number
  barW: number
  barH: number
  titleSize: number
  nameSize: number
  /** The time of the reading and the resets. */
  smallSize: number
  /** From the title's top: the time of the reading, and the first window's frame. */
  readAtDy: number
  firstRowDy: number
  /** From one window's frame to the next; from a frame's top to its name and share, and to its reset. */
  rowGap: number
  nameDy: number
  resetDy: number
  write: GaugeWrite
  measure: (text: string, size: number) => number
  classes: {
    title: string
    readAt: string
    name: string
    reset: string
    frame: string
    /** The frame of a spent window. */
    alarm: string
    /** The segments not lit. */
    off: string
    /** The lit segments and the share used, by level: under half, from half, from 80%. */
    bars: readonly [string, string, string]
    shares: readonly [string, string, string]
  }
}

/** The level a share used is drawn at: 0 under half, 1 from half, 2 from 80%. */
export function quotaLevel(used: number): 0 | 1 | 2 {
  return used >= 0.8 ? 2 : used >= 0.5 ? 1 : 0
}

/** Pixel letters (scene-kit's font): `size` is the size of one pixel. */
export const pixelWrite: GaugeWrite = (text, x, y, size, cls) => `<path class="${cls}" d="${pixelText(text, x, y, size)}"/>`

/** How wide pixel letters are, the last glyph's gap left out. */
export function pixelMeasure(text: string, size: number): number {
  return (text.length * 6 - 1) * size
}

/** Stroke letters (glyphs.ts): `size` is the letters' height; the class sets the stroke. */
export function strokeWrite(tracking: number): GaugeWrite {
  return (text, x, y, size, cls) => `<g class="${cls}">${letters(text, x, y, size, false, tracking)}</g>`
}

export function strokeMeasure(tracking: number): (text: string, size: number) => number {
  return (text, size) => textWidth(text, size, tracking)
}

function row(name: string, gauge: QuotaGauge, top: number, look: GaugeLook): string {
  const { classes } = look
  const level = quotaLevel(gauge.used)
  const lit = Math.min(QUOTA_SEGMENTS, Math.round(gauge.used * QUOTA_SEGMENTS))
  const gap = 2
  const width = (look.barW - 6 - gap * (QUOTA_SEGMENTS - 1)) / QUOTA_SEGMENTS
  let on = ''
  let off = ''

  for (let i = 0; i < QUOTA_SEGMENTS; i++) {
    const segment = `M${r(look.barX + 3 + i * (width + gap))} ${r(top + 3)}h${r(width)}v${r(look.barH - 6)}h${r(-width)}z`
    if (i < lit) {
      on += segment
    } else {
      off += segment
    }
  }
  const frame = `<rect class="${gauge.isBlocked ? classes.alarm : classes.frame}" x="${look.barX}" y="${r(top)}" width="${look.barW}" height="${look.barH}"/>`
  const share = percentText(gauge.used)

  return (
    look.write(name, look.x, top + look.nameDy, look.nameSize, classes.name) +
    frame +
    (off === '' ? '' : `<path class="${classes.off}" d="${off}"/>`) +
    (on === '' ? '' : `<path class="${classes.bars[level]}" d="${on}"/>`) +
    look.write(share, look.right - look.measure(share, look.nameSize), top + look.nameDy, look.nameSize, classes.shares[level]) +
    (gauge.resets === '' ? '' : look.write(`RESET ${gauge.resets}`, look.barX, top + look.resetDy, look.smallSize, classes.reset))
  )
}

/** claude_2's limits as its last run read them: the 5-hour and the weekly window, a missing one left out. */
export function claude2Gauge(gauge: Claude2Gauge, look: GaugeLook): string {
  const readAt = `AS OF ${gauge.readAt}`
  let s =
    look.write('CLAUDE 2', look.x, look.y, look.titleSize, look.classes.title) +
    look.write(readAt, look.right - look.measure(readAt, look.smallSize), look.y + look.readAtDy, look.smallSize, look.classes.readAt)
  let top = look.y + look.firstRowDy

  for (const [name, window] of [['5H', gauge.fiveHour], ['7D', gauge.sevenDay]] as const) {
    if (window !== null) {
      s += row(name, window, top, look)
      top += look.rowGap
    }
  }

  return `<g class="claude2">${s}</g>`
}
