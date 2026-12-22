// What Da Font: Tidy Up the Print Shop, by Fantastico Studio.
// Cream walls, a navy wainscot, ochre type cases with red compartments,
// lead sorts and posters printed in red and black. By day the sun comes in
// through the arched window; by night a lamp lights the shop.

import type { ThemeColors, ThemeMessageRule, ThemeSetArgs, ThemeSound, ThemeStyle } from 'claude-code'

import type { Claude2Gauge, SceneClock, SessionProgress } from '../types'
import { letters, r, rowWidth } from './glyphs'
import { makeColors } from './make-colors.js'
import { claude2Gauge, strokeMeasure, strokeWrite } from './quota-gauge'
import type { GaugeLook } from './quota-gauge'
import { H, W, fitRules, motionRules, seeded } from './scene-kit'
import type { Motion, Theme } from './scene-kit'

export const WHAT_DA_FONT = 'what-da-font'

/** How many sorts the composing stick holds: older ones slide off. */
export const STICK_SIZE = 10

/** How many printed posters hang on the line. */
export const POSTER_COUNT = 4

/** What the scene draws from the session's progress. */
export type PrintShop = {
  stick: readonly string[]
  posters: readonly string[]
  xp: number
  tidied: number
  /** claude_2's limits, printed on a proof under the lamp; absent or null, no proof. */
  claude2?: Claude2Gauge | null
  /** What time it is in the scene, as SessionProgress has it: absent, nothing moves. */
  clock?: SceneClock
}

// ---------------------------------------------------------------- colors

const palette = makeColors({
  label: 'What Da Font',
  roles: { accent: '#23606a', danger: '#a8322f', success: '#4a7a3a', warning: '#c07a1e', pro: '#6b4a86' },
  light: {
    gray: {
      anchors: {
        'surface-0': '#e9dcc0',
        'surface-1': '#efe4cc',
        'surface-2': '#f5ecd9',
        'text-primary': '#2b231a',
        'text-secondary': '#4f4232',
        'text-muted': '#6c5c47',
      },
    },
  },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#1b1611',
        'surface-1': '#231c16',
        'surface-2': '#2b231b',
        'surface-3': '#322920',
        'text-primary': '#f1e6cf',
        'text-secondary': '#cfbf9f',
        'text-muted': '#a8977a',
      },
    },
  },
})

/** The contrast notes makeColors wrote; a line that starts "Desktop won't paint" stops the look. */
export const colorProblems: readonly string[] = palette.problems

// The four message colors go in after makeColors, which doesn't take them.
// The person's messages are the master's notes on yellow paper, in both modes;
// Claude's replies sit on the cream panel of the game's interface by day and
// on dark paper by night.
const colors: ThemeColors = {
  ...palette.theme,
  inputs: {
    ...palette.theme.inputs,
    light: {
      ...palette.theme.inputs?.light,
      'bg-assistant-message': '#f4ecd9',
      'text-assistant-message': '#2b231a',
      'bg-user-message': '#ecd592',
      'text-user-message': '#33281a',
    },
    dark: {
      ...palette.theme.inputs?.dark,
      'bg-assistant-message': '#2a221a',
      'text-assistant-message': '#f1e6cf',
      'bg-user-message': '#d6bd76',
      'text-user-message': '#2a2015',
    },
  },
}

// ---------------------------------------------------------------- style

// The master's note: yellow paper, barely askew. Kept compact, since a pasted
// prompt can run long: body size, no italics, a thin margin.
const note: ThemeMessageRule = {
  backgroundColor: 'bg-user-message',
  color: 'text-user-message',
  fontFamily: ['serif'],
  fontSize: 15,
  lineHeight: 22,
  radius: 2,
  paddingX: 14,
  paddingY: 9,
  shadow: { x: 0, y: 2, blur: 6, color: '#0004' },
}

// The game's interface panel: rounded cream card, a thin inner rule and a dot in each corner.
const dot = (x: number, y: number): string => `M${x - 1.4} ${y}a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0Z`

const panel: ThemeMessageRule = {
  backgroundColor: 'bg-assistant-message',
  color: 'text-assistant-message',
  padding: 20,
  paddingTop: 22,
  shadow: { x: 0, y: 2, blur: 8, color: '#0003' },
  fill: {
    vector: {
      viewBox: 64,
      slice: 16,
      paths: [
        { d: 'M6 0H58A6 6 0 0 1 64 6V58A6 6 0 0 1 58 64H6A6 6 0 0 1 0 58V6A6 6 0 0 1 6 0Z', color: 'bg-assistant-message' },
        { d: 'M5 5H59V59H5Z', strokeWidth: 1, color: 'text-muted' },
        { d: dot(9, 9) + dot(55, 9) + dot(9, 55) + dot(55, 55), color: 'text-muted' },
      ],
    },
  },
}

const style: ThemeStyle = {
  Text: { fontFamily: ['serif'], fontSize: 16, lineHeight: 25 },
  Heading: { fontFamily: ['sans'], fontWeight: 'semibold', letterSpacing: 1.5 },
  UserMessage: [
    { ...note, rotate: -0.6 },
    { ...note, rotate: 0.5 },
  ],
  AssistantMessage: panel,
  ToolUse: {
    color: 'text-assistant-message',
    backgroundColor: 'bg-assistant-message',
    fontFamily: ['mono'],
    borderColor: 'text-muted',
    borderWidth: 1,
    radius: 4,
    paddingX: 10,
    paddingY: 4,
  },
}

// ---------------------------------------------------------------- sound

// A quiet room: low rumble, a far clink of type now and then, the old floor.
// Cues: a wooden tap on send, a lead sort on each tool call, the press at the end.
const sound: ThemeSound = {
  ambience: {
    layers: [
      { wave: 'brown', drone: true, gain: 0.12, filter: { type: 'lowpass', hz: 380 } },
      { wave: 'bell', notes: ['E6', 'G6', 'B6', 'D7'], scatter: 0.06, gain: 0.05, release: 0.35, filter: { type: 'highpass', hz: 1200 } },
      { wave: 'crackle', scatter: 0.04, gain: 0.05, release: 0.5, filter: { type: 'lowpass', hz: 1500 } },
    ],
    reverb: 0.25,
  },
  cues: {
    send: {
      layers: [
        { wave: 'triangle', notes: ['G3'], gain: 0.25, release: 0.12 },
        { wave: 'brown', gain: 0.2, release: 0.08, filter: { type: 'lowpass', hz: 700 } },
      ],
    },
    tool: {
      layers: [
        { wave: 'bell', notes: ['A6'], gain: 0.12, release: 0.12 },
        { wave: 'white', gain: 0.05, release: 0.03, filter: { type: 'highpass', hz: 3000 } },
      ],
    },
    done: {
      layers: [
        { wave: 'brown', gain: 0.35, release: 0.3, filter: { type: 'lowpass', hz: 260 } },
        { wave: 'bell', notes: ['C5', 'E5', 'G5'], step: 0.09, gain: 0.12, release: 0.8 },
      ],
      reverb: 0.3,
    },
    compact: {
      layers: [{ wave: 'pink', gain: 0.12, attack: 0.05, release: 0.4, filter: { type: 'bandpass', hz: 2200 } }],
    },
    ask: { layers: [{ wave: 'bell', notes: ['E5', 'A5'], step: 0.12, gain: 0.14, release: 0.6 }] },
    error: { layers: [{ wave: 'triangle', notes: ['E3', 'C3'], step: 0.15, gain: 0.18, release: 0.3 }] },
    click: { layers: [{ wave: 'bell', notes: ['C6', 'D6', 'E6', 'G6', 'A6'], gain: 0.1, release: 0.15 }] },
  },
}

/**
 * The whole look. `full` false leaves out style and sound, for a build that
 * refuses them.
 */
export function whatDaFontLook(full: boolean): ThemeSetArgs {
  const base: ThemeSetArgs = { colors, backdrop: { scene: WHAT_DA_FONT } }

  return full ? { ...base, style, sound } : base
}

// ---------------------------------------------------------------- scene

// The scene is drawn in a 1600 x 1000 box, cropped to fill any window. Four
// groups hold the subjects: LT and LB on the left (window, type case), RT and
// RB on the right (posters, lamp). Media rules below move them back into view
// when the window is narrower or wider than the box.

const CSS = [
  '.wall{fill:url(#wg)}.w1{stop-color:#f2e6cc}.w2{stop-color:#e3d3b2}',
  '.beam{fill:#6b4529}.beamd{fill:#4e311c}',
  '.brick{fill:#b4573f}.mortar{stroke:#dcc3a8;stroke-width:2;fill:none}.plaster{fill:none;stroke:#cdb894;stroke-width:3}',
  '.wains{fill:#2e3d55}.trim{fill:#1f2b40}.floor{fill:#b47a45}.plank{stroke:#93602f;stroke-width:2;fill:none}',
  '.case{fill:#d48a2e}.cased{fill:#a9681c}.casel{fill:#e2a046}.drawer{fill:#dc9638}.comp{fill:#a5363a}.handle{fill:#4a3624}',
  '.lead{fill:#80858f}.leadf{fill:#a3a8b1}.stick{fill:#9aa0a8}.stickd{fill:#676d75}',
  '.leadi{fill:none;stroke:#2f333a;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}',
  '.paper{fill:#f4ecd8}.edge{fill:none;stroke:#cdbb93;stroke-width:1.2}',
  '.ink{fill:none;stroke:#2b231a;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
  '.red{fill:none;stroke:#a8322f;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}',
  '.redf{fill:#a8322f}.inkf{fill:#2b231a}.peg{fill:#c59a5c}.line{fill:none;stroke:#6b5a45;stroke-width:2}',
  '.leaf{fill:#4f7a3a}.leaf2{fill:#6f9a4a}.vine{fill:none;stroke:#3f5f2c;stroke-width:2}',
  '.frame{fill:#6b4a2e}.glass{fill:#cfe3ea}.mull{fill:none;stroke:#6b4a2e;stroke-width:5}',
  '.moon{fill:#ece6cc}.star{fill:#d5ddea}',
  '.sb1{stop-color:#fff4d2;stop-opacity:.55}.sb2{stop-color:#fff4d2;stop-opacity:0}',
  '.mb1{stop-color:#a9c0e0;stop-opacity:.14}.mb2{stop-color:#a9c0e0;stop-opacity:0}',
  '.mote{fill:#fffaf0;opacity:.8}.lamp{fill:#25302a}.bulb{fill:#ffe9b0}',
  '.g1{stop-color:#ffd98a;stop-opacity:.35}.g2{stop-color:#ffd98a;stop-opacity:.12}.g3{stop-color:#ffd98a;stop-opacity:0}',
  '.badge{fill:#7a2a22}.gold{fill:none;stroke:#e8c27a;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.goldt{fill:none;stroke:#e8c27a;stroke-width:1}.goldf{fill:#e8c27a}',
  '.night{display:none}',
  '@media (prefers-color-scheme:dark){',
  '.w1{stop-color:#2e251c}.w2{stop-color:#221a14}.beam{fill:#2b1c12}.beamd{fill:#1d130c}',
  '.brick{fill:#5c2b20}.mortar{stroke:#3a2a20}.plaster{stroke:#3d3226}',
  '.wains{fill:#141b27}.trim{fill:#0d121a}.floor{fill:#2b1d13}.plank{stroke:#20150d}',
  '.case{fill:#8f5a22}.cased{fill:#6a3f15}.casel{fill:#a5692b}.drawer{fill:#96602a}.comp{fill:#5e1f22}.handle{fill:#1e150e}',
  '.lead{fill:#5a5f69}.leadf{fill:#757b86}.leadi{stroke:#1d2026}.stick{fill:#6a7078}.stickd{fill:#464b52}',
  '.paper{fill:#dacba5}.edge{stroke:#a89474}.red{stroke:#8e2a27}.redf{fill:#8e2a27}',
  '.peg{fill:#8a6a3e}.line{stroke:#5a4a39}.leaf{fill:#2c4521}.leaf2{fill:#3a5a2a}.vine{stroke:#24391b}',
  '.frame{fill:#3a2818}.glass{fill:#1b2840}.mull{stroke:#3a2818}',
  '.mote{fill:#ffe6b0;opacity:.45}.lamp{fill:#121915}.bulb{fill:#ffe3a0}',
  '.g1{stop-opacity:.6}.g2{stop-opacity:.22}.badge{fill:#5c1e18}',
  '.day{display:none}.night{display:inline}',
  '}',
  // The moving parts turn and grow around these points; MOTION says how.
  '.sway,.fresh{transform-box:fill-box;transform-origin:50% 0}',
  // claude_2's proof: bars inked in black, ochre from half, red from 80%; a spent window's frame blinks red.
  '.qf{fill:none;stroke:#2b231a;stroke-width:1.4}.qo{fill:#cdbb93;opacity:.5}.qm{fill:#c27a1c}',
  '.qmt{fill:none;stroke:#c27a1c;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}',
  '.qa{fill:none;stroke:#a8322f;stroke-width:2.2}',
  '@media (prefers-color-scheme:dark){.qf{stroke:#1d1711}.qo{fill:#a89474}.qm{fill:#9a6420}.qmt{stroke:#9a6420}.qa{stroke:#8e2a27}}',
].join('') + fitRules()

// The posters and the ivy sway, the dust drifts in the light and the lamp
// breathes; a new sort drops into the stick, a new poster unrolls.
const MOTION: Motion = {
  frames: {
    sway: '0%,100%{transform:rotate(0deg)}30%{transform:rotate(1.2deg)}70%{transform:rotate(-1.2deg)}',
    drift: '0%,100%{transform:translate(0,0)}50%{transform:translate(8px,-18px)}',
    breathe: '0%,100%{opacity:.88}50%{opacity:1}',
    drop: '0%{transform:translate(0,-34px);opacity:0}60%{opacity:1}100%{transform:translate(0,0);opacity:1}',
    unroll: '0%{transform:scale(1,0)}100%{transform:scale(1,1)}',
  },
  parts: {
    '.sway': { frames: 'sway', seconds: 9 },
    '.d1': { frames: 'sway', seconds: 11, ahead: 3 },
    '.d2': { frames: 'sway', seconds: 13, ahead: 6 },
    '.d3': { frames: 'sway', seconds: 10, ahead: 8 },
    '.mote': { frames: 'drift', seconds: 26 },
    '.m1': { frames: 'drift', seconds: 31, ahead: 9 },
    '.m2': { frames: 'drift', seconds: 23, ahead: 15 },
    '.glow': { frames: 'breathe', seconds: 8 },
    '.drop': { frames: 'drop', seconds: 0.7, easing: 'cubic-bezier(.2,.8,.3,1)', isOnce: true },
    '.fresh': { frames: 'unroll', seconds: 1, easing: 'ease-out', isOnce: true },
  },
}

function bricks(id: string, cx: number, cy: number, w: number, h: number, seed: number): { def: string; body: string } {
  const rand = seeded(seed)
  const corners = 11
  let blob = ''

  for (let i = 0; i < corners; i++) {
    const angle = (i / corners) * Math.PI * 2
    const reach = 0.78 + rand() * 0.3
    blob += `${i === 0 ? 'M' : 'L'}${r(cx + Math.cos(angle) * (w / 2) * reach)} ${r(cy + Math.sin(angle) * (h / 2) * reach)}`
  }
  blob += 'Z'

  const x0 = cx - w / 2
  const y0 = cy - h / 2
  let mortar = ''

  for (let row = 0; y0 + row * 13 <= cy + h / 2; row++) {
    const y = y0 + row * 13
    mortar += `M${r(x0)} ${r(y)}H${r(x0 + w)}`
    for (let x = x0 + (row % 2 === 0 ? 0 : 15); x <= x0 + w; x += 30) {
      mortar += `M${r(x)} ${r(y)}V${r(y + 13)}`
    }
  }

  return {
    def: `<clipPath id="${id}"><path d="${blob}"/></clipPath>`,
    body:
      `<g clip-path="url(#${id})"><rect class="brick" x="${r(x0)}" y="${r(y0)}" width="${r(w)}" height="${r(h)}"/>` +
      `<path class="mortar" d="${mortar}"/></g><path class="plaster" d="${blob}"/>`,
  }
}

function ivy(x: number, length: number, seed: number, sway: string): string {
  const rand = seeded(seed)
  const top = 52
  const steps = Math.max(3, Math.round(length / 24))
  let d = `M${x} ${top}`
  let leaves = ''
  let px = x
  let py = top

  for (let i = 1; i <= steps; i++) {
    const ny = top + (length * i) / steps
    const nx = x + (rand() - 0.5) * 16
    d += `Q${r((px + nx) / 2 + (rand() - 0.5) * 14)} ${r((py + ny) / 2)} ${r(nx)} ${r(ny)}`
    const side = i % 2 === 0 ? 1 : -1
    const lx = nx + side * 7
    const ly = ny - 4
    leaves +=
      `<ellipse class="${rand() > 0.5 ? 'leaf' : 'leaf2'}" cx="${r(lx)}" cy="${r(ly)}" rx="8" ry="4.5" ` +
      `transform="rotate(${r(side * (30 + rand() * 30))} ${r(lx)} ${r(ly)})"/>`
    px = nx
    py = ny
  }

  return `<g class="sway ${sway}"><path class="vine" d="${d}"/>${leaves}</g>`
}

function sortOnFloor(x: number, y: number, angle: number): string {
  return (
    `<g transform="rotate(${angle} ${x} ${y})"><rect class="lead" x="${x - 7}" y="${y - 4}" width="14" height="8" rx="1.5"/>` +
    `<rect class="leadf" x="${x - 7}" y="${y - 4}" width="14" height="3" rx="1"/></g>`
  )
}

// Lead sorts on the floor, left and right in turn, so each click tidies one you can see.
const FLOOR: readonly (readonly [number, number, number])[] = [
  [320, 958, 12], [1250, 962, -18], [410, 972, -25], [1340, 952, 30],
  [500, 950, 40], [1450, 975, 8], [575, 980, -8], [1540, 958, -35],
  [355, 985, 70], [1295, 985, 55], [455, 942, -60], [1400, 940, -70],
  [540, 962, 22], [1500, 990, 15], [590, 946, -30], [1580, 945, 80],
]

/** How many sorts lie on the floor before anyone tidies. */
export const FLOOR_SORTS = FLOOR.length

const WINDOW =
  '<path class="frame" d="M58 436V232A102 102 0 0 1 262 232V436Z"/>' +
  '<path class="glass" d="M74 422V234A86 86 0 0 1 246 234V422Z"/>' +
  '<g class="night"><circle class="moon" cx="200" cy="205" r="16"/><circle class="glass" cx="208" cy="199" r="14"/>' +
  '<circle class="star" cx="110" cy="250" r="1.6"/><circle class="star" cx="150" cy="190" r="1.3"/>' +
  '<circle class="star" cx="225" cy="300" r="1.4"/><circle class="star" cx="100" cy="340" r="1.2"/></g>' +
  '<path class="mull" d="M160 148V422M74 300H246M74 362H246M160 234L100 170M160 234L220 170"/>' +
  '<rect class="frame" x="48" y="432" width="224" height="12" rx="2"/>'

const MOTES: readonly (readonly [number, number, number, string])[] = [
  [230, 330, 2.2, ''], [300, 380, 1.6, 'm1'], [350, 470, 2.4, 'm2'], [420, 520, 1.8, ''],
  [470, 610, 2, 'm1'], [520, 700, 1.5, 'm2'], [560, 760, 2.2, ''], [400, 420, 1.4, 'm2'], [610, 800, 1.8, 'm1'],
]

function typeCase(): string {
  let s = ''
  // The case's name board, as on the cases in the game.
  s += '<rect class="cased" x="203" y="520" width="14" height="40"/>'
  s += '<rect class="paper" x="118" y="468" width="184" height="58" rx="3"/><rect class="edge" x="123" y="473" width="174" height="48" rx="2"/>'
  s += `<g class="ink">${letters('RAZIONALE', 210 - rowWidth(9, 16, 0.3) / 2, 489, 16, false, 0.3)}</g>`
  // The open tray of compartments.
  s += '<path class="casel" d="M48 560H372L390 604H30Z"/>'
  for (let i = 0; i < 9; i++) {
    const x = 56 + i * 36
    s += `<path class="comp" d="M${r(x + 2)} 566H${r(x + 32)}L${r(x + 34)} 598H${r(x)}Z"/>`
  }
  s += '<rect class="case" x="30" y="600" width="360" height="18" rx="2"/>'
  // The body and its drawers.
  s += '<rect class="case" x="40" y="616" width="340" height="312"/>'
  s += '<rect class="cased" x="40" y="616" width="12" height="312"/><rect class="cased" x="368" y="616" width="12" height="312"/>'
  for (let row = 0; row < 6; row++) {
    const y = 626 + row * 49
    for (const x of [60, 216]) {
      s += `<rect class="drawer" x="${x}" y="${y}" width="144" height="41" rx="2"/>`
      s += `<rect class="paper" x="${x + 52}" y="${y + 7}" width="40" height="11" rx="1"/>`
      s += `<rect class="handle" x="${x + 60}" y="${y + 25}" width="24" height="6" rx="3"/>`
    }
  }
  s += '<rect class="cased" x="34" y="926" width="352" height="14" rx="2"/>'

  return s
}

function composingStick(set: readonly string[], fresh: boolean): string {
  let s = '<rect class="stickd" x="52" y="544" width="10" height="56" rx="2"/><rect class="stickd" x="62" y="546" width="296" height="4"/>'

  set.forEach((letter, i) => {
    const x = 68 + i * 29
    const tile =
      `<rect class="lead" x="${x}" y="548" width="26" height="40" rx="2"/>` +
      `<rect class="leadf" x="${x + 3}" y="551" width="20" height="34" rx="1"/>` +
      `<g class="leadi">${letters(letter, x + 13 - (10 * 18) / 14 / 2, 559, 18, true)}</g>`
    s += fresh && i === set.length - 1 ? `<g class="drop">${tile}</g>` : tile
  })
  s += '<rect class="stick" x="56" y="588" width="308" height="10" rx="2"/>'

  return s
}

// The clothesline: a curve from one nail to the other.
const LINE = { x0: 1170, y0: 110, cx: 1385, cy: 152, x1: 1590, y1: 100 }
const SLOTS = [1225, 1318, 1411, 1504]

function lineY(x: number): number {
  const t = (x - LINE.x0) / (LINE.x1 - LINE.x0)

  return (1 - t) * (1 - t) * LINE.y0 + 2 * (1 - t) * t * LINE.cy + t * t * LINE.y1
}

function poster(word: string, cx: number, sway: string, fresh: boolean): string {
  const w = 78
  const h = 104
  const x = cx - w / 2
  const y = lineY(cx) + 2
  const text = word.slice(0, 10)
  const rows = text.length <= 5 ? [text] : [text.slice(0, Math.ceil(text.length / 2)), text.slice(Math.ceil(text.length / 2))]
  const longest = Math.max(...rows.map(row => row.length))
  const size = Math.min(26, (58 * 14) / (13 * longest - 3))
  const top = rows.length === 1 ? y + 52 - size / 2 : y + 46 - size - 4
  let body = `<rect class="paper" x="${r(x)}" y="${r(y)}" width="${w}" height="${h}" rx="1.5"/><rect class="edge" x="${r(x + 4)}" y="${r(y + 4)}" width="${w - 8}" height="${h - 8}"/>`
  body += `<rect class="redf" x="${r(x + 10)}" y="${r(y + 12)}" width="${w - 20}" height="2.4"/><rect class="redf" x="${r(x + 10)}" y="${r(y + 17)}" width="${w - 20}" height="0.9"/>`
  rows.forEach((row, i) => {
    const rowX = cx - rowWidth(row.length, size, 0.3) / 2
    body += `<g class="${i === 0 ? 'red' : 'ink'}">${letters(row, rowX, top + i * (size + 8), size, false, 0.3)}</g>`
  })
  body += `<rect class="inkf" x="${r(x + 14)}" y="${r(y + 88)}" width="${w - 28}" height="0.9"/>`
  body += `<rect class="inkf" x="${r(cx - 2.5)}" y="${r(y + 86)}" width="5" height="5" transform="rotate(45 ${r(cx)} ${r(y + 88.5)})"/>`
  const sheet = fresh ? `<g class="fresh">${body}</g>` : body
  const peg = `<rect class="peg" x="${r(cx - 4)}" y="${r(y - 9)}" width="8" height="17" rx="1.5"/>`

  return `<g class="sway ${sway}">${sheet}${peg}</g>`
}

function xpBadge(xp: number): string {
  const label = `XP ${Math.min(xp, 999999)}`
  const x = 1186
  const y = 302
  const size = 14
  const textWidth = rowWidth(label.length, size, 0.3)
  const w = Math.round(textWidth + 44)

  return (
    `<rect class="badge" x="${x}" y="${y}" width="${w}" height="36" rx="4"/>` +
    `<rect class="goldt" x="${x + 3.5}" y="${y + 3.5}" width="${w - 7}" height="29" rx="2.5"/>` +
    `<rect class="goldf" x="${x + 10}" y="${y + 15}" width="6" height="6" transform="rotate(45 ${x + 13} ${y + 18})"/>` +
    `<rect class="goldf" x="${x + w - 16}" y="${y + 15}" width="6" height="6" transform="rotate(45 ${x + w - 13} ${y + 18})"/>` +
    `<g class="gold">${letters(label, x + 22, y + 11, size, false, 0.3)}</g>`
  )
}

function wallPoster(): string {
  const x = 1404
  const y = 286
  let s =
    `<rect class="paper" x="${x}" y="${y}" width="92" height="122" rx="1.5"/><rect class="edge" x="${x + 4}" y="${y + 4}" width="84" height="114"/>` +
    `<circle class="redf" cx="${x + 46}" cy="${y + 7}" r="3.5"/>`
  ;['GOOD', 'TYPE', 'GOOD', 'DAYS'].forEach((word, i) => {
    const size = 12
    s += `<g class="${i % 2 === 0 ? 'ink' : 'red'}">${letters(word, x + 46 - rowWidth(4, size, 0.3) / 2, y + 20 + i * 24, size, false, 0.3)}</g>`
  })

  return s
}

// claude_2's limits, set in the shop's stroke letters on a proof pinned under
// the lamp, between the bricks and the wainscot.
const PROOF = { x: 1176, y: 496, w: 260, h: 150 }

const PROOF_GAUGE: GaugeLook = {
  x: PROOF.x + 16,
  y: PROOF.y + 18,
  right: PROOF.x + PROOF.w - 16,
  barX: PROOF.x + 50,
  barW: 128,
  barH: 16,
  titleSize: 13,
  nameSize: 11,
  smallSize: 8,
  readAtDy: 4,
  firstRowDy: 36,
  rowGap: 44,
  nameDy: 2.5,
  resetDy: 22,
  write: strokeWrite(0.3),
  measure: strokeMeasure(0.3),
  classes: {
    title: 'red',
    readAt: 'ink',
    name: 'ink',
    reset: 'ink',
    frame: 'qf',
    alarm: 'qa qblink',
    off: 'qo',
    bars: ['inkf', 'qm', 'redf'],
    shares: ['ink', 'qmt', 'red'],
  },
}

function quotaProof(gauge: Claude2Gauge): string {
  const { x, y, w, h } = PROOF

  return (
    `<rect class="paper" x="${x}" y="${y}" width="${w}" height="${h}" rx="1.5"/><rect class="edge" x="${x + 4}" y="${y + 4}" width="${w - 8}" height="${h - 8}"/>` +
    `<circle class="redf" cx="${x + w / 2}" cy="${y + 7}" r="3.5"/>` +
    `<rect class="redf" x="${x + 14}" y="${y + 40}" width="${w - 28}" height="1.6"/>` +
    claude2Gauge(gauge, PROOF_GAUGE)
  )
}

const LAMP =
  '<circle class="glow" cx="1540" cy="540" r="200" fill="url(#lg)"/>' +
  '<path class="handle" d="M1600 466H1544V482H1536V472H1590V466Z"/>' +
  '<path class="lamp" d="M1514 482H1566L1584 518H1496Z"/>' +
  '<ellipse class="bulb" cx="1540" cy="520" rx="11" ry="6"/>'

/** The print shop, drawn from the session's progress. */
export function printShopScene(shop: PrintShop): string {
  const brickA = bricks('ba', 560, 270, 180, 96, 7)
  const brickB = bricks('bb', 1090, 560, 150, 80, 19)
  const brickC = bricks('bc', 1300, 440, 110, 64, 31)
  const stick = shop.stick.slice(-STICK_SIZE)
  const posters = shop.posters.slice(-POSTER_COUNT)
  const tidied = Math.max(0, Math.min(FLOOR.length, shop.tidied))
  const floorLeft: string[] = []
  const floorRight: string[] = []

  FLOOR.forEach(([x, y, angle], i) => {
    if (i < tidied) {
      return
    }
    ;(x < W / 2 ? floorLeft : floorRight).push(sortOnFloor(x, y, angle))
  })

  const defs =
    '<defs>' +
    '<linearGradient id="wg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="w1"/><stop offset="1" class="w2"/></linearGradient>' +
    '<radialGradient id="lg"><stop offset="0" class="g1"/><stop offset=".45" class="g2"/><stop offset="1" class="g3"/></radialGradient>' +
    '<linearGradient id="sb" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" class="sb1"/><stop offset="1" class="sb2"/></linearGradient>' +
    '<linearGradient id="mb" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" class="mb1"/><stop offset="1" class="mb2"/></linearGradient>' +
    brickA.def + brickB.def + brickC.def +
    '</defs>'

  const base =
    `<rect class="wall" width="${W}" height="${H}"/>` +
    brickA.body + brickB.body +
    `<g class="B"><rect class="trim" y="694" width="${W}" height="10"/><rect class="wains" y="704" width="${W}" height="${H - 704}"/>` +
    `<rect class="floor" y="880" width="${W}" height="${H - 880}"/>` +
    `<path class="plank" d="M0 906H${W}M0 936H${W}M0 968H${W}M210 880V906M690 880V906M1180 880V906M430 906V936M960 906V936M1420 906V936M120 936V968M610 936V968M1100 936V968M330 968V${H}M880 968V${H}M1360 968V${H}"/></g>` +
    `<g class="T"><rect class="beam" width="${W}" height="44"/><rect class="beamd" y="44" width="${W}" height="10"/></g>`

  const leftTop =
    '<g class="LT">' +
    '<path class="day" fill="url(#sb)" d="M80 250L246 236L860 880L540 880Z"/>' +
    '<path class="night" fill="url(#mb)" d="M80 250L246 236L860 880L540 880Z"/>' +
    WINDOW +
    MOTES.map(([x, y, size, variant]) => `<circle class="mote ${variant}" cx="${x}" cy="${y}" r="${size}"/>`).join('') +
    ivy(330, 150, 3, 'd1') + ivy(352, 110, 5, 'd2') + ivy(396, 170, 11, '') +
    '</g>'

  const rightTop =
    '<g class="RT">' +
    LAMP +
    brickC.body +
    `<path class="line" d="M${LINE.x0} ${LINE.y0}Q${LINE.cx} ${LINE.cy} ${LINE.x1} ${LINE.y1}"/>` +
    `<circle class="handle" cx="${LINE.x0}" cy="${LINE.y0}" r="4"/><circle class="handle" cx="${LINE.x1}" cy="${LINE.y1}" r="4"/>` +
    posters.map((word, i) => poster(word, SLOTS[i] ?? SLOTS[0] ?? 1225, ['', 'd1', 'd2', 'd3'][i] ?? '', stick.length === 0 && i === posters.length - 1)).join('') +
    wallPoster() +
    xpBadge(shop.xp) +
    (shop.claude2 === undefined || shop.claude2 === null ? '' : quotaProof(shop.claude2)) +
    ivy(1572, 120, 23, 'd3') +
    '</g>'

  // The case stands right of where the app's sidebar usually covers the scene,
  // a little smaller, so the stick stays in view beside the conversation.
  const leftBottom =
    `<g class="LB"><g transform="translate(292 136) scale(0.85)">${typeCase()}${composingStick(stick, true)}</g>` +
    `${floorLeft.join('')}</g>`
  const rightBottom = `<g class="RB">${floorRight.join('')}</g>`

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">` +
    `<style>${CSS}${motionRules(MOTION, shop.clock)}</style>` +
    defs + base + leftTop + rightTop + leftBottom + rightBottom +
    '</svg>'
  )
}

/** What Da Font, as the mod lists it. */
export const whatDaFont: Theme = {
  id: WHAT_DA_FONT,
  title: 'What Da Font',
  look: whatDaFontLook,
  scene: (progress: SessionProgress) => {
    const tidied = Math.min(FLOOR_SORTS, progress.clicks)

    return printShopScene({
      stick: progress.turnCalls,
      posters: progress.prints,
      xp: progress.calls * 10 + progress.turnsDone * 25 + tidied,
      tidied,
      claude2: progress.claude2,
      clock: progress.clock,
    })
  },
  alt: "The print shop of What Da Font: a type case with a composing stick, posters on a line, a lamp and an arched window, and claude_2's usage on a proof under the lamp where its runs left a reading",
  still: { turnCalls: [...'WHATDAFONT'], prints: ['INK', 'TYPE', 'SERIF', 'FONT'], calls: 64, turnsDone: 9, clicks: 3, turnCount: 10, busy: false },
  clickLimit: FLOOR_SORTS,
  clickDone: 'The floor is tidy. Good type, good days.',
  problems: colorProblems,
  blurb: 'the print shop: a sort for every tool call, a poster for every finished turn',
}
