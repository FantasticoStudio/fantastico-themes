// The bar of Scratcher Simulator: salmon panelling, a shelf of bottles, a
// chequered floor, the payphone and the calendar, and through the bead curtain
// the green scratch-card machine with its lit slots, its green screen and its
// receipt. A ticket pinned to the wall is scratched as Claude works. By day the
// bar is lit; by night it is dim and the machine glows. No barista and no real
// brands: the bar's poster is a plain Bar Sport sign.

import type { Claude2Gauge, SessionProgress } from '../types'
import { letters, rowWidth } from './glyphs'
import { claude2Gauge, pixelMeasure, pixelWrite } from './quota-gauge'
import type { GaugeLook } from './quota-gauge'
import { H, W, fitRules, motionRules, pixelText, seeded, sprite } from './scene-kit'
import type { Motion } from './scene-kit'

/** Cells on a ticket: one scratched for each tool call in a turn. */
export const CELLS = 9

/** The ticket families, one per turn in turn. */
export const TICKETS = [
  { title: 'LUCKY 777', band: 'tk1' },
  { title: 'CATCH OF THE DAY', band: 'tk2' },
  { title: 'FRUIT FRENZY', band: 'tk3' },
  { title: 'DIAMOND RAIN', band: 'tk4' },
] as const

/** Lucky charms in capsules, one for each click. */
export const CHARMS = ['clover', 'horseshoe', 'cornicello', 'dice', 'ladybug'] as const

// ---------------------------------------------------------------- sprites

const SYMBOLS: Readonly<Record<string, readonly string[]>> = {
  cherry: ['.....gg..', '....g....', '...g.g...', '..g...g..', '.rr...rr.', 'rrrr.rrrr', 'rwrr.rwrr', 'rrrr.rrrr', '.rr...rr.'],
  seven: ['rrrrrrrr.', 'rrrrrrrr.', '.....rr..', '....rr...', '...rr....', '...rr....', '..rr.....', '..rr.....', '..rr.....'],
  bell: ['....y....', '...yyy...', '..yyyyy..', '..yyyyy..', '..yyyyy..', '.yyyyyyy.', 'yyyyyyyyy', '....k....', '...kk....'],
  clover: ['.gg...gg.', 'gggg.gggg', 'ggggggggg', '.ggg.ggg.', 'ggggggggg', 'gggg.gggg', '.gg.k.gg.', '....k....', '...k.....'],
  star: ['....y....', '....y....', '...yyy...', 'yyyyyyyyy', '.yyyyyyy.', '..yyyyy..', '..yy.yy..', '.yy...yy.', 'y.......y'],
  diamond: ['.........', '..ccccc..', '.cclcccc.', 'ccclccccc', '.ccccccc.', '..ccccc..', '...ccc...', '....c....', '.........'],
  lemon: ['.........', '.........', '...yyy...', '.yyyyyyy.', 'yyyyyyyyy', 'yyyyyyyyy', '.yyyyyyy.', '...yyy...', '.........'],
  coin: ['..ooooo..', '.ooooooo.', 'ookkkkkoo', 'ooookoooo', 'ooookoooo', 'ooookoooo', 'ooookoooo', '.ooooooo.', '..ooooo..'],
}
const SYMBOL_NAMES = Object.keys(SYMBOLS)
const SYMBOL_COLORS = { r: 'sr', g: 'sg', y: 'sy', k: 'sk', w: 'sw', c: 'sc', l: 'sl', o: 'so' }

const CHARM_ART: Readonly<Record<(typeof CHARMS)[number], readonly string[]>> = {
  clover: SYMBOLS.clover ?? [],
  horseshoe: ['.s.....s.', 'ss.....ss', 'ss.....ss', 'ss.....ss', 'ss.....ss', '.ss...ss.', '..sssss..'],
  cornicello: ['.......r.', '......rr.', '.....rr..', '....rrr..', '...rrr...', '..rrrr...', '.rrrr....', '.yyy.....'],
  dice: ['wwwwwww', 'wkwwwkw', 'wwwwwww', 'wwwkwww', 'wwwwwww', 'wkwwwkw', 'wwwwwww'],
  ladybug: ['...kkk...', '..rrkrr..', '.rkrkrkr.', '.rrrkrrr.', '.rkrkrkr.', '..rrkrr..'],
}
const CHARM_COLORS = { r: 'sr', g: 'sg', y: 'sy', k: 'sk', w: 'sw', s: 'ss' }

// ---------------------------------------------------------------- colors

// Each line is a class, its day color and its night color.
const PALETTE: readonly (readonly [string, string, string])[] = [
  ['wallt', 'fill:#ece6da', 'fill:#3a2c26'],
  ['panel', 'fill:#d9774f', 'fill:#6a3424'],
  ['paneld', 'fill:#bd6240', 'fill:#57291c'],
  ['panell', 'fill:#e88c63', 'fill:#7a3d2b'],
  ['shelf', 'fill:#c26a40', 'fill:#5a2e1e'],
  ['shelfd', 'fill:#8f4a2a', 'fill:#3e1f14'],
  ['base', 'fill:#7f8f80', 'fill:#3a423b'],
  ['tile1', 'fill:#e8e6dc', 'fill:#5c5a52'],
  ['tile2', 'fill:#4f6f6a', 'fill:#26332f'],
  ['b1', 'fill:#6a1a1a', 'fill:#3e1010'],
  ['b2', 'fill:#2f5a2a', 'fill:#1a3318'],
  ['b3', 'fill:#a8641e', 'fill:#5e3810'],
  ['b4', 'fill:#cfd6c8', 'fill:#6f746a'],
  ['b5', 'fill:#d9772a', 'fill:#7a4218'],
  ['blabel', 'fill:#efe3c4', 'fill:#8a7e66'],
  ['cap', 'fill:#2a1d16', 'fill:#140e0b'],
  ['frame', 'fill:#a8532f', 'fill:#4a2416'],
  ['room', 'fill:#3a2a2a', 'fill:#1a1212'],
  ['carpet', 'fill:#c84a6a', 'fill:#6a2234'],
  ['bead1', 'fill:#e8772a', 'fill:#a8501a'],
  ['bead2', 'fill:#f4efe2', 'fill:#a8a294'],
  ['bead3', 'fill:#c8302b', 'fill:#7a1c1a'],
  ['mach', 'fill:#3f7a4a', 'fill:#2f5f39'],
  ['machd', 'fill:#2f5f39', 'fill:#1f4027'],
  ['machl', 'fill:#5a9a62', 'fill:#3f7a4a'],
  ['orange', 'fill:#e8902a', 'fill:#c8741a'],
  ['oranged', 'fill:#b86a16', 'fill:#8a4e10'],
  ['slot', 'fill:#5a1414', 'fill:#3a0c0c'],
  ['slotl', 'fill:#e04a3a', 'fill:#ff5a3a'],
  ['lamp', 'fill:#ffe08a', 'fill:#fff0b0'],
  ['crt', 'fill:#0c0f0c', 'fill:#060806'],
  ['green', 'fill:#6dff7a', 'fill:#6dff7a'],
  ['dome', 'fill:#2a3a30', 'fill:#152018'],
  ['ball', 'fill:#d8303a', 'fill:#e83a44'],
  ['balll', 'fill:#ff8a8a', 'fill:#ff8a8a'],
  ['key', 'fill:#9aa09a', 'fill:#5a605a'],
  ['button', 'fill:#f4e03a', 'fill:#ffe83a'],
  ['ink', 'fill:#1c1a17', 'fill:#1c1a17'],
  ['paper', 'fill:#f6f3ea', 'fill:#d8d4c8'],
  ['phone', 'fill:#9aa0a6', 'fill:#4a4e52'],
  ['phoned', 'fill:#5a6066', 'fill:#2a2e32'],
  ['cal', 'fill:#f4efe2', 'fill:#9a9486'],
  ['field', 'fill:#3f8a4a', 'fill:#24502a'],
  ['sign', 'fill:#1f4a2f', 'fill:#12301e'],
  ['ticket', 'fill:#f6f0dc', 'fill:#d8d0b8'],
  ['silver', 'fill:#b8bcc4', 'fill:#8a8e96'],
  ['silverl', 'fill:#e2e5ea', 'fill:#b0b4bc'],
  ['silverd', 'fill:#8a8e96', 'fill:#5e626a'],
  ['qmark', 'fill:#6a6e76', 'fill:#4a4e56'],
  ['tshadow', 'fill:#2a1d16;opacity:.55', 'fill:#000000;opacity:.6'],
  ['tdeep', 'fill:#163a6a', 'fill:#163a6a'],
  ['coin', 'fill:#e7b53c', 'fill:#d9a632'],
  ['coinr', 'fill:#b98a1e', 'fill:#9a7016'],
  ['pin', 'fill:#c8302b', 'fill:#c8302b'],
  ['tk1', 'fill:#c8302b', 'fill:#a8221e'],
  ['tk2', 'fill:#5aaee6', 'fill:#3f86b8'],
  ['tk3', 'fill:#46a83a', 'fill:#2f7a2a'],
  ['tk4', 'fill:#2fa8b8', 'fill:#1f7f8a'],
  ['caps', 'fill:#f08ab0', 'fill:#b05a80'],
  ['capsb', 'fill:#8ab8f0', 'fill:#5a80b0'],
  ['capsl', 'fill:#ffffff;opacity:.45', 'fill:#ffffff;opacity:.25'],
  ['empty', 'fill:none;stroke:#8f4a2a;stroke-width:2;stroke-dasharray:4 3', 'fill:none;stroke:#7a3d2b;stroke-width:2;stroke-dasharray:4 3'],
  ['sr', 'fill:#d8303a', 'fill:#d8303a'],
  ['sg', 'fill:#3f9a3a', 'fill:#3f9a3a'],
  ['sy', 'fill:#f4c81a', 'fill:#f4c81a'],
  ['sk', 'fill:#2a1d16', 'fill:#2a1d16'],
  ['sw', 'fill:#ffffff', 'fill:#ffffff'],
  ['sc', 'fill:#3fc8e0', 'fill:#3fc8e0'],
  ['sl', 'fill:#c8f4ff', 'fill:#c8f4ff'],
  ['so', 'fill:#f08a1a', 'fill:#f08a1a'],
  ['ss', 'fill:#8a9098', 'fill:#8a9098'],
  ['glow', 'fill:url(#glow)', 'fill:url(#glow)'],
]

const CSS = [
  PALETTE.map(([name, day]) => `.${name}{${day}}`).join(''),
  '.g1{stop-color:#ffcf6a;stop-opacity:.25}.g2{stop-color:#ffcf6a;stop-opacity:0}',
  '.night{display:none}',
  '@media (prefers-color-scheme:dark){',
  PALETTE.filter(([, day, night]) => day !== night).map(([name, , night]) => `.${name}{${night}}`).join(''),
  '.g1{stop-color:#ff7a3a;stop-opacity:.5}',
  '.day{display:none}.night{display:inline}',
  '}',
  '.grain{fill:url(#grain)}',
  // The moving parts turn and grow around these points; MOTION says how.
  '.sway{transform-box:fill-box;transform-origin:50% 0}.pop{transform-box:fill-box;transform-origin:50% 50%}',
  // claude_2's LED board: green, amber from half, red from 80%; a spent window's frame blinks.
  '.qbox{fill:#2a1d14}.qface{fill:#0d110c}.qscrew{fill:#8a7a62}',
  '.qled{fill:#7dff8a}.qamber{fill:#ffb23a}.qred{fill:#ff4a3a}.qdim{opacity:.65}',
  '.qf{fill:none;stroke:#7dff8a;stroke-width:1.5;opacity:.8}.qo{fill:#7dff8a;opacity:.12}',
  '.qa{fill:none;stroke:#ff4a3a;stroke-width:2}',
].join('') + fitRules()

// The machine's lamps chase each other, the bead curtain sways and the coin
// rubs; the silver on a new cell wears off, a new line of the receipt prints.
const MOTION: Motion = {
  frames: {
    lit: '0%,100%{opacity:.75}50%{opacity:1}',
    sway: '0%,100%{transform:rotate(0deg)}50%{transform:rotate(1.4deg)}',
    scratch: '0%{opacity:1}100%{opacity:0}',
    rub: '0%,100%{transform:translate(0,0)}50%{transform:translate(-9px,-4px)}',
    print: '0%{transform:translate(0,-14px);opacity:0}100%{transform:translate(0,0);opacity:1}',
    pop: '0%{transform:scale(0)}70%{transform:scale(1.2)}100%{transform:scale(1)}',
  },
  parts: {
    '.lit': { frames: 'lit', seconds: 2.6 },
    '.l2': { frames: 'lit', seconds: 2.6, ahead: 0.9 },
    '.l3': { frames: 'lit', seconds: 2.6, ahead: 1.7 },
    '.sway': { frames: 'sway', seconds: 5 },
    '.s2': { frames: 'sway', seconds: 6.2, ahead: 2 },
    '.scratch': { frames: 'scratch', seconds: 0.7, easing: 'ease-in', isOnce: true, rest: 'opacity:0' },
    '.rub': { frames: 'rub', seconds: 0.9 },
    '.print': { frames: 'print', seconds: 0.6, easing: 'ease-out', isOnce: true },
    '.pop': { frames: 'pop', seconds: 0.5, easing: 'ease-out', isOnce: true },
  },
}

// ---------------------------------------------------------------- the bar

// The shelf along the top, crowded with bottles.
function bottles(): string {
  const rand = seeded(86)
  let s = ''
  let x = 8

  while (x < W - 10) {
    const kind = `b${1 + Math.floor(rand() * 5)}`
    const h = 52 + Math.round(rand() * 34)
    const w = 18 + Math.round(rand() * 8)
    const top = 132 - h
    const neck = Math.round(w * 0.36)
    s += `<rect class="${kind}" x="${x}" y="${top + 22}" width="${w}" height="${h - 22}" rx="3"/>`
    s += `<rect class="${kind}" x="${x + (w - neck) / 2}" y="${top}" width="${neck}" height="26"/>`
    s += `<rect class="cap" x="${x + (w - neck) / 2 - 1}" y="${top - 4}" width="${neck + 2}" height="6"/>`
    s += `<rect class="blabel" x="${x + 2}" y="${top + 40}" width="${w - 4}" height="${Math.round(h * 0.28)}"/>`
    x += w + 5 + Math.round(rand() * 6)
  }

  return `${s}<rect class="shelf" y="130" width="${W}" height="14"/><rect class="shelfd" y="142" width="${W}" height="8"/>`
}

function wall(): string {
  let s = `<rect class="wallt" width="${W}" height="150"/>`
  s += `<rect class="panel" y="150" width="${W}" height="680"/><rect class="paneld" y="150" width="${W}" height="16"/>`
  let seams = ''
  for (let x = 0; x < W; x += 200) {
    seams += `<rect class="paneld" x="${x}" y="176" width="6" height="650"/><rect class="panell" x="${x + 6}" y="176" width="3" height="650"/>`
  }
  s += seams
  // The chequered floor and the marble skirting.
  s += `<rect class="base" y="826" width="${W}" height="18"/><rect y="844" width="${W}" height="${H - 844}" fill="url(#tiles)"/>`

  return s
}

function barSport(): string {
  const size = 22
  const text = 'BAR SPORT'

  return (
    '<rect class="sign" x="680" y="196" width="240" height="58" rx="4"/><rect class="frame" x="686" y="202" width="228" height="46" rx="2" style="fill:none;stroke:#e8902a;stroke-width:2"/>' +
    `<g style="fill:none;stroke:#e8902a;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round">${letters(text, 800 - rowWidth(text.length, size, 0.3) / 2, 214, size, false, 0.3)}</g>`
  )
}

function payphone(): string {
  return (
    '<rect class="phone" x="110" y="380" width="80" height="150" rx="6"/><rect class="phoned" x="122" y="396" width="56" height="30" rx="2"/>' +
    '<rect class="crt" x="128" y="400" width="44" height="22"/><path class="phoned" d="M124 440h52v60h-52z"/>' +
    '<path class="cap" d="M96 400h16v100h-16z"/><path class="phoned" d="M104 500q0 40 30 60" style="fill:none;stroke:#2a1d16;stroke-width:3"/>'
  )
}

function calendar(): string {
  let dates = ''
  for (let i = 0; i < 28; i++) {
    dates += `M${688 + (i % 7) * 12} ${438 + Math.floor(i / 7) * 10}h8v6h-8z`
  }

  return (
    '<rect class="cal" x="680" y="330" width="96" height="152"/>' +
    `<path class="sr" d="${pixelText('CALCIO 86', 686, 336, 1.6)}"/>` +
    '<rect class="field" x="686" y="352" width="84" height="64"/><path class="sw" d="M686 384h84v1.5h-84zM728 352v64h-1.5v-64z"/>' +
    '<circle class="sr" cx="708" cy="384" r="5"/><circle class="tk2" cx="748" cy="378" r="5"/>' +
    `<path class="sk" d="${dates}"/>`
  )
}

// ---------------------------------------------------------------- the ticket

/** The symbol under a cell: a hash of the turn and the cell, so neighbours differ. */
function symbolOf(turn: number, cell: number): string {
  let h = Math.imul(turn + 1, 2654435761) ^ Math.imul(cell + 1, 40503)
  h = Math.imul(h ^ (h >>> 15), 2246822519)
  h = (h ^ (h >>> 13)) >>> 0

  return SYMBOL_NAMES[h % SYMBOL_NAMES.length] ?? 'cherry'
}

// Ticket art the families share: fruit, a fish, rain of diamonds.
const EXTRA: Readonly<Record<string, readonly string[]>> = {
  fish: ['...cccc.....', '.cccccccc..c', 'ckcccccccccc', 'cccccccccccc', '.llllllll..c', '...llll.....'],
  strawberry: ['.ggggg.', 'rrgrgrr', 'ryrrryr', 'rrryrrr', '.ryrrr.', '..rrr..', '...r...'],
  melon: ['rrrkrrrkrrr', '.rrrrrrrrr.', '..rrrkrrr..', '...wwwww...', '....ggg....'],
}
const EXTRA_COLORS = { c: 'sc', k: 'sk', l: 'sl', r: 'sr', g: 'sg', y: 'sy', w: 'sw' }

/** A rough patch where the coating was scratched away, inside a cell. */
function scratchedPatch(x: number, y: number, w: number, h: number, seed: number): string {
  const rand = seeded(seed)
  const points: string[] = []
  const corners = 14
  for (let i = 0; i < corners; i++) {
    const angle = (i / corners) * Math.PI * 2
    const reach = 0.86 + rand() * 0.16
    points.push(`${Math.round(x + w / 2 + Math.cos(angle) * (w / 2) * reach * 1.08)} ${Math.round(y + h / 2 + Math.sin(angle) * (h / 2) * reach * 1.08)}`)
  }

  return `<path class="paper" d="M${points.join('L')}Z"/>`
}

/** A pixel-text line, centred on `cx`, with a dark drop shadow. */
function title(text: string, cx: number, y: number, px: number, face: string): string {
  const x = cx - (text.length * 6 * px - px) / 2

  return `<path class="tshadow" d="${pixelText(text, x + px * 0.8, y + px * 0.8, px)}"/><path class="${face}" d="${pixelText(text, x, y, px)}"/>`
}

/** The family's printed header: the part that tells the tickets apart. */
function header(family: string, x: number, y: number, w: number): string {
  const cx = x + w / 2
  switch (family) {
    case 'LUCKY 777': {
      let s = `<rect class="sw" x="${cx - 74}" y="${y + 16}" width="148" height="30" rx="8"/>${title('LUCKY', cx, y + 22, 2.8, 'sr')}`
      for (let i = 0; i < 3; i++) {
        s += `<rect class="sw" x="${cx - 94 + i * 64}" y="${y + 54}" width="56" height="58" rx="6"/>`
        s += `<path class="sr" d="${pixelText('7', cx - 94 + i * 64 + 13, y + 61, 6)}"/>`
      }
      return `${s}<rect class="sw" x="${cx - 86}" y="${y + 120}" width="172" height="26" rx="8"/>${title('NUMBERS', cx, y + 125, 2.4, 'sr')}`
    }
    case 'FRUIT FRENZY':
      return (
        title('FRUIT', cx, y + 26, 4.6, 'sy') + title('FRENZY', cx, y + 74, 4.6, 'sy') +
        sprite(SYMBOLS.cherry ?? [], SYMBOL_COLORS, x + 14, y + 16, 3) + sprite(EXTRA.strawberry ?? [], EXTRA_COLORS, x + w - 36, y + 14, 3.2) +
        sprite(SYMBOLS.lemon ?? [], SYMBOL_COLORS, x + 12, y + 104, 3) + sprite(EXTRA.melon ?? [], EXTRA_COLORS, x + w - 48, y + 118, 3)
      )
    case 'CATCH OF THE DAY':
      return (
        `<path class="line" d="M${x + w - 46} ${y}V${y + 44}q0 14 -10 10" style="fill:none;stroke:#1c1a17;stroke-width:2"/>` +
        title('CATCH', cx, y + 22, 4.4, 'tdeep') + title('OF THE DAY', cx, y + 72, 2.6, 'tdeep') +
        sprite(EXTRA.fish ?? [], EXTRA_COLORS, x + 70, y + 104, 4.4)
      )
    default: {
      let s = title('DIAMOND', cx, y + 30, 3.6, 'sw') + title('RAIN', cx, y + 76, 4.2, 'sw')
      for (const [dx, dy] of [[14, 14], [w - 42, 22], [22, 110], [w - 50, 116], [w / 2 - 14, 118]] as const) {
        s += sprite(SYMBOLS.diamond ?? [], SYMBOL_COLORS, x + dx, y + dy, 3)
      }
      return s
    }
  }
}

/** The coin the barista gave you, a stranger's face on it. */
function coin(x: number, y: number): string {
  return (
    `<circle class="coinr" cx="${x}" cy="${y}" r="24"/><circle class="coin" cx="${x}" cy="${y}" r="21"/>` +
    `<circle cx="${x}" cy="${y}" r="16" style="fill:none;stroke:#b98a1e;stroke-width:1.5"/>` +
    `<path class="coinr" d="M${x - 5} ${y - 11}Q${x + 6} ${y - 12} ${x + 5} ${y - 2}L${x + 9} ${y + 2}L${x + 4} ${y + 4}Q${x + 6} ${y + 10} ${x - 2} ${y + 11}Q${x - 9} ${y + 4} ${x - 5} ${y - 11}Z"/>` +
    `<ellipse cx="${x - 8}" cy="${y - 9}" rx="6" ry="3" style="fill:#fff6c8;opacity:.6"/>`
  )
}

function ticket(turn: number, scratched: number, inTurn: boolean): string {
  const family = TICKETS[turn % TICKETS.length] ?? TICKETS[0]
  const x = 322
  const y = 352
  const w = 268
  const h = 402
  let s = `<g transform="rotate(-2 ${x + w / 2} ${y + h / 2})">`
  s += `<rect x="${x + 7}" y="${y + 9}" width="${w}" height="${h}" rx="10" style="fill:#000000;opacity:.22"/>`
  s += `<rect class="${family.band}" x="${x}" y="${y}" width="${w}" height="${h}" rx="10"/>`
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h / 2}" rx="10" style="fill:#ffffff;opacity:.12"/>`
  s += `<rect x="${x + 5}" y="${y + 5}" width="${w - 10}" height="${h - 10}" rx="7" style="fill:none;stroke:#ffffff;stroke-width:2;stroke-dasharray:6 4;opacity:.7"/>`
  s += header(family.title, x, y, w)

  // The scratch grid: silver coating with a question mark, until a tool call scratches it.
  const gx = x + 26
  const gy = y + 160
  s += `<rect x="${gx - 8}" y="${gy - 8}" width="232" height="208" rx="8" style="fill:#000000;opacity:.18"/>`
  for (let cell = 0; cell < CELLS; cell++) {
    const cx = gx + (cell % 3) * 74
    const cy = gy + Math.floor(cell / 3) * 66
    s += `<rect class="silverd" x="${cx}" y="${cy + 2}" width="68" height="60" rx="7"/><rect class="silver" x="${cx}" y="${cy}" width="68" height="58" rx="7"/>`
    if (cell < scratched) {
      s += scratchedPatch(cx + 5, cy + 5, 58, 48, turn * 31 + cell)
      s += sprite(SYMBOLS[symbolOf(turn, cell)] ?? [], SYMBOL_COLORS, cx + 16, cy + 11, 4)
      if (inTurn && cell === scratched - 1) {
        s += `<g class="scratch"><rect class="silver" x="${cx}" y="${cy}" width="68" height="58" rx="7"/></g>`
      }
    } else {
      s += `<path class="silverl" d="M${cx + 6} ${cy + 6}h20v3h-20zM${cx + 6} ${cy + 6}h3v14h-3z"/>`
      s += `<path class="qmark" d="${pixelText('?', cx + 24, cy + 14, 4)}"/>`
    }
  }

  // Footer: the rule, the barcode and the serial number.
  s += title('MATCH 3 TO WIN', x + w / 2, y + h - 50, 1.9, 'sw')
  let bars = ''
  const rand = seeded(turn + 7)
  for (let bx = x + 40; bx < x + w - 40; bx += 4) {
    if (rand() < 0.7) {
      bars += `M${bx} ${y + h - 26}h${rand() < 0.5 ? 2 : 3}v14h-${2}z`
    }
  }
  s += `<rect class="sw" x="${x + 34}" y="${y + h - 30}" width="${w - 68}" height="22" rx="2"/><path class="sk" d="${bars}"/>`
  s += `<circle class="pin" cx="${x + w / 2}" cy="${y + 8}" r="6"/>`

  // The coin: scratching the newest cell while Claude works, resting on the ticket otherwise.
  if (inTurn && scratched > 0) {
    const cell = scratched - 1
    const cx = gx + (cell % 3) * 74 + 52
    const cy = gy + Math.floor(cell / 3) * 66 + 44
    let flakes = ''
    const bits = seeded(cell + turn * 13)
    for (let i = 0; i < 9; i++) {
      flakes += `M${Math.round(cx - 40 + bits() * 50)} ${Math.round(cy - 20 + bits() * 40)}h3v2h-3z`
    }
    s += `<path class="silverd" d="${flakes}"/><g class="rub">${coin(cx, cy)}</g>`
  } else {
    s += coin(x + w - 26, y + h - 64)
  }

  return `${s}</g>`
}

function charms(count: number, fresh: boolean): string {
  let s = '<rect class="shelf" x="326" y="322" width="240" height="10"/><rect class="shelfd" x="326" y="330" width="240" height="5"/>'

  CHARMS.forEach((charm, i) => {
    const cx = 350 + i * 48
    const cy = 300
    if (i < count) {
      const art = CHARM_ART[charm]
      const width = (art[0]?.length ?? 9) * 3
      const capsule =
        `<circle class="${i % 2 === 0 ? 'caps' : 'capsb'}" cx="${cx}" cy="${cy}" r="22"/>` +
        sprite(art, CHARM_COLORS, cx - width / 2, cy - (art.length * 3) / 2, 3) +
        `<ellipse class="capsl" cx="${cx - 7}" cy="${cy - 9}" rx="7" ry="4"/>`
      s += fresh && i === count - 1 ? `<g class="pop">${capsule}</g>` : capsule
    } else {
      s += `<circle class="empty" cx="${cx}" cy="${cy}" r="20"/>`
    }
  })

  return s
}

// ---------------------------------------------------------------- the back room

function winOf(turn: number): number {
  return 5 + ((turn * 37) % 45)
}

function machine(turnsDone: number, fresh: boolean): string {
  const round = (Math.floor(turnsDone / 3) % 5) + 1
  const phase = (turnsDone % 3) + 1
  let earned = 0
  for (let turn = 1; turn <= turnsDone; turn++) {
    earned += winOf(turn)
  }
  const target = 50 * phase + 100 * (round - 1)

  let s = '<rect class="glow night" x="1150" y="300" width="420" height="560"/>'
  // Cabinet and header.
  s += '<rect class="machd" x="1266" y="338" width="188" height="466" rx="6"/><rect class="mach" x="1272" y="344" width="176" height="456" rx="4"/>'
  s += '<rect class="machl" x="1272" y="344" width="10" height="456"/>'
  s += `<g style="fill:none;stroke:#e8902a;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round">${letters('SCRATCHER', 1360 - rowWidth(9, 14, 0.25) / 2, 354, 14, false, 0.25)}</g>`
  // Four lit ticket slots.
  for (let i = 0; i < 4; i++) {
    const x = 1282 + i * 40
    s += `<rect class="slot" x="${x}" y="384" width="34" height="50" rx="2"/><circle class="lamp lit${['', ' l2', ' l3', ''][i] ?? ''}" cx="${x + 17}" cy="392" r="5"/>`
    s += `<rect class="${['tk2', 'tk2', 'tk1', 'tk4'][i] ?? 'tk1'}" x="${x + 6}" y="402" width="22" height="28" rx="1"/><rect class="ticket" x="${x + 8}" y="414" width="18" height="6"/>`
  }
  // The green screen.
  s += '<rect class="machd" x="1280" y="444" width="114" height="96" rx="3"/><rect class="crt" x="1284" y="448" width="106" height="88"/>'
  const lines = [`ROUND ${round}/5`, `PHASE ${phase}/3`, `EARN ${Math.min(earned, 99999)}`, `TARGET ${target}`]
  lines.forEach((line, i) => {
    s += `<path class="green" d="${pixelText(line, 1290, 456 + i * 19, 1.5)}"/>`
  })
  // The orange side: display, coin slot and the printer.
  s += '<rect class="orange" x="1400" y="444" width="44" height="236" rx="3"/><rect class="oranged" x="1400" y="444" width="5" height="236"/>'
  s += `<rect class="crt" x="1407" y="456" width="32" height="20"/><path class="green" d="${pixelText('T', 1414, 461, 1.4)}"/>`
  s += '<rect class="cap" x="1416" y="492" width="12" height="26" rx="2"/><rect class="cap" x="1406" y="606" width="32" height="6"/>'
  // The capsule dome, the keypad and the big button.
  s += '<rect class="dome" x="1282" y="550" width="112" height="84" rx="10"/>'
  const rand = seeded(12)
  for (let i = 0; i < 9; i++) {
    const bx = 1300 + (i % 3) * 36 + rand() * 4
    const by = 570 + Math.floor(i / 3) * 22 + rand() * 3
    s += `<circle class="ball" cx="${Math.round(bx)}" cy="${Math.round(by)}" r="10"/><circle class="balll" cx="${Math.round(bx - 3)}" cy="${Math.round(by - 3)}" r="3"/>`
  }
  let keys = ''
  for (let i = 0; i < 8; i++) {
    keys += `M${1284 + (i % 4) * 28} ${644 + Math.floor(i / 4) * 18}h22v12h-22z`
  }
  s += `<path class="key" d="${keys}"/>`
  s += `<rect class="button" x="1290" y="692" width="100" height="34" rx="3"/><path class="cap" d="${pixelText('SCRATCH', 1340 - 21 * 1.5, 703, 1.5)}"/>`
  s += '<rect class="machd" x="1260" y="798" width="200" height="12"/>'

  // The receipt, a line for each finished turn, the newest at the top.
  const shown = Math.min(6, turnsDone)
  if (shown > 0) {
    // A strip of paper with a torn, zigzag bottom edge.
    const bottom = 612 + 18 + shown * 13
    let strip = `M1408 612H1436V${bottom}`
    for (let x = 1436; x > 1408; x -= 4) {
      strip += `L${x - 2} ${bottom + 4}L${x - 4} ${bottom}`
    }
    s += `<path class="paper" d="${strip}Z"/>`
    for (let i = 0; i < shown; i++) {
      const turn = turnsDone - i
      const line = `<path class="ink" d="${pixelText(`+${winOf(turn)}`, 1411, 618 + i * 13, 1.1)}"/>`
      s += fresh && i === 0 ? `<g class="print">${line}</g>` : line
    }
  }

  return s
}

// claude_2's limits on an LED board over the doorway to the back room, between
// the shelf of bottles and the door frame, lit in the machine's green.
const LED = { x: 1212, y: 166, w: 296, h: 116 }

const LED_GAUGE: GaugeLook = {
  x: LED.x + 20,
  y: LED.y + 18,
  right: LED.x + LED.w - 20,
  barX: LED.x + 50,
  barW: 140,
  barH: 15,
  titleSize: 1.5,
  nameSize: 1.6,
  smallSize: 1.1,
  readAtDy: 2,
  firstRowDy: 20,
  rowGap: 33,
  nameDy: 2.5,
  resetDy: 19,
  write: pixelWrite,
  measure: pixelMeasure,
  classes: {
    title: 'qamber',
    readAt: 'qled qdim',
    name: 'qled',
    reset: 'qled qdim',
    frame: 'qf',
    alarm: 'qa qblink',
    off: 'qo',
    bars: ['qled', 'qamber', 'qred'],
    shares: ['qled', 'qamber', 'qred'],
  },
}

function quotaBoard(gauge: Claude2Gauge): string {
  const { x, y, w, h } = LED

  return (
    `<rect class="qbox" x="${x}" y="${y}" width="${w}" height="${h}" rx="4"/>` +
    `<rect class="qface" x="${x + 6}" y="${y + 6}" width="${w - 12}" height="${h - 12}" rx="2"/>` +
    `<circle class="qscrew" cx="${x + 3.5}" cy="${y + 3.5}" r="1.6"/><circle class="qscrew" cx="${x + w - 3.5}" cy="${y + 3.5}" r="1.6"/>` +
    `<circle class="qscrew" cx="${x + 3.5}" cy="${y + h - 3.5}" r="1.6"/><circle class="qscrew" cx="${x + w - 3.5}" cy="${y + h - 3.5}" r="1.6"/>` +
    claude2Gauge(gauge, LED_GAUGE)
  )
}

function doorway(): string {
  let s = '<rect class="frame" x="1212" y="290" width="296" height="540"/><rect class="room" x="1226" y="302" width="268" height="528"/>'
  s += '<path class="carpet" d="M1226 760H1494V830H1226Z"/>'

  return s
}

function curtain(): string {
  let s = ''
  const colors = ['bead1', 'bead2', 'bead3', 'bead2']

  for (const [left, seed] of [[1228, 1], [1458, 2]] as const) {
    for (let string = 0; string < 5; string++) {
      const x = left + string * 8
      let beads = ''
      for (let k = 0; k < 44; k++) {
        beads += `<rect class="${colors[(k + string) % colors.length] ?? 'bead1'}" x="${x}" y="${304 + k * 12}" width="5" height="9" rx="2"/>`
      }
      s += `<g class="sway${(string + seed) % 2 === 0 ? '' : ' s2'}">${beads}</g>`
    }
  }

  return s
}

/** The bar, drawn from the session's progress. */
export function barScene(progress: SessionProgress): string {
  const inTurn = progress.turnCalls.length > 0
  const scratched = Math.min(CELLS, progress.turnCalls.length)
  const charmsShown = Math.max(0, Math.min(CHARMS.length, progress.clicks))

  const defs =
    '<defs>' +
    '<pattern id="tiles" width="64" height="64" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect class="tile1" width="64" height="64"/><rect class="tile2" width="32" height="32"/><rect class="tile2" x="32" y="32" width="32" height="32"/></pattern>' +
    '<pattern id="grain" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="1" height="1" fill="#000" fill-opacity=".14"/><rect x="2" y="2" width="1" height="1" fill="#000" fill-opacity=".14"/><rect x="2" width="1" height="1" fill="#fff" fill-opacity=".08"/></pattern>' +
    '<radialGradient id="glow"><stop offset="0" class="g1"/><stop offset="1" class="g2"/></radialGradient>' +
    '</defs>'

  const base = wall() + bottles() + barSport() + calendar()
  const left = `<g class="LB">${payphone()}${charms(charmsShown, !inTurn && charmsShown > 0)}${ticket(progress.turnsDone, scratched, inTurn)}</g>`
  const board = progress.claude2 === undefined || progress.claude2 === null ? '' : quotaBoard(progress.claude2)
  const right = `<g class="RB">${board}${doorway()}${machine(progress.turnsDone, !inTurn && progress.turnsDone > 0)}${curtain()}</g>`

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">` +
    `<style>${CSS}${motionRules(MOTION, progress.clock)}</style>` +
    defs + base + left + right +
    `<rect class="grain" width="${W}" height="${H}"/>` +
    '</svg>'
  )
}
