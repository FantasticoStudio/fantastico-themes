// Space as Black Paradox draws it: pixel art over a violet nebula, a pale moon,
// a blue planet below, purple asteroids and streaks of light. The
// bounty hunter's gullwing car faces a wave of the Hellraisers' ships, under the
// game's HUD: the health bar, the score in lime with the red bounty coin, the
// seven lieutenants to catch and the chips equipped in the garage.

import type { Claude2Gauge, SessionProgress } from '../types'
import { facetBall } from './odd-rock-out-scene'
import { claude2Gauge, pixelMeasure, pixelWrite } from './quota-gauge'
import type { GaugeLook } from './quota-gauge'
import { H, W, bitmap, fitRules, pixelText, seeded, sprite } from './scene-kit'

/** Ships in a wave: one goes down for each tool call, and a new wave flies in when it is cleared. */
export const WAVE = 6

/** While Claude works the car fires once in this many milliseconds. */
export const FIRE_MS = 1000

/** The Hellraisers' lieutenants: one caught for each finished turn. */
export const LIEUTENANTS = 7

/** Chips from the garage, one equipped for each click. */
export const CHIPS = ['repair', 'parry', 'missile', 'vampire'] as const

// ---------------------------------------------------------------- sprites

// The bounty hunter's car in profile, nose to the right, gullwing doors up:
// the game's own sprite, read pixel by pixel from the garage screen.
export const CAR = [
  '............llllllll....llllllll..........................',
  '............ccccccddc.caaaaaaac...........................',
  '..............dccdccdccccaaaaa............................',
  '..............daacccccafcdddd.............................',
  '...............aaaacccadddddd.............................',
  '..............haaaaacccdcccccc...............kk...........',
  '..gaca......fbgffffffffcghhlccaag..........deee...........',
  '..kgll.....fblffffffffffffbhhkkffbb.......kkkkkee.........',
  '..kdba.....gbgfffppyffyffkfabhkffffbd....eeeeeepk.........',
  '.bbbbbbbbbbbbdffffffffffffffdabhhbbbhhblkkkeeeepm.........',
  'mlllllllballldfffkkkffffffdffdllbhhhhhhhhhhgkkepk.........',
  'mllllllllbgllldffffffffffffffflllllllllhhhhhhhhekebjcd....',
  'mlllllllllbgllljfffffffffkfdddlllllbglllllllllhhhhyybhbyk.',
  '..aaaaaaaaalallljfffffffffkkdgallllgglllllllllllbhbyybhbyf',
  '..daaaacccccaaaaadffffffffffagaaagaaaaacccaaaagagbhhbalbab',
  '...caadfdfddccaaajkkekkkkkkgaaaagaaaadkffkdcaaaaaahbjjlja.',
  '....adffffffffcaajdddddddddgaaaagaaa.fffffffcaaaahfyfjjy..',
  '.......fkkff..daddddddddddddddddddjd.fffkffffaaaahlbgbl...',
  '.......fffff..djjjjjjjjjjjjjjjjjjjjd.ffffffffaaabaaaa.....',
]
export const CAR_COLORS = {
  j: 'v1', d: 'v2', c: 'v3', a: 'v4', g: 'v5', l: 'v6', b: 'v7', h: 'v8', e: 'v9', k: 'v10', f: 'v11', p: 'v12', y: 'v13', m: 'v14',
}

const FLAME = ['..ffhh', 'ffhhhh', '..ffhh']
const FLAME_COLORS = { f: 'ff', h: 'fh' }

// A Hellraisers fighter, nose to the left, engines glowing at the back.
const FIGHTER = [
  '........kkk.........',
  '......kkpppk........',
  '..kk.kpppppppk..kk..',
  '.kppkkprrrrrppkkyyk.',
  'kwwppppprrrrrppppyyk',
  '.kppkkprrrrrppkkyyk.',
  '..kk.kpppppppk..kk..',
  '......kkpppk........',
  '........kkk.........',
]
const FIGHTER_COLORS = { k: 'ek', p: 'ep', r: 'er', w: 'ew', y: 'ey' }

const BOOM = [
  '.....h.....',
  '..y..y..y..',
  '...fyyyf...',
  '.yfyhhhyfy.',
  '..yhhhhhy..',
  'hyyhhhhhyyh',
  '..yhhhhhy..',
  '.yfyhhhyfy.',
  '...fyyyf...',
  '..y..y..y..',
  '.....h.....',
]
const BOOM_COLORS = { h: 'bh', y: 'by', f: 'bf' }

// A lieutenant's horned mask.
const MASK = ['r.......r', 'rr.....rr', '.rrrrrrr.', '.rwwrwwr.', '.rrrrrrr.', '..rkkkr..', '..rrrrr..', '...rrr...']
const MASK_COLORS = { r: 'lt', w: 'lw', k: 'lk' }
const CROSS = ['1.....1', '.1...1.', '..1.1..', '...1...', '..1.1..', '.1...1.', '1.....1']

const CHIP = ['..g.g.g.g..', '.lllllllee.', '.leeeeeeee.', '.leedddeee.', '.leedddeee.', '.leedddeee.', '.leeeeeeee.', '.eeeeeeeee.', '..g.g.g.g..']

const COIN = ['..rrrrr..', '.rrrrrrr.', 'rrkrrrkrr', 'rrrkrkrrr', 'rrrrkrrrr', 'rrrkrkrrr', 'rrkrrrkrr', '.rrrrrrr.', '..rrrrr..']

// ---------------------------------------------------------------- style

const CSS = [
  '.sp{fill:url(#space)}',
  '.star{fill:#ffffff}.starc{fill:#9ff0ff}.starp{fill:#ff9ff0}',
  '.moon{fill:#c7cdef}.moond{fill:#a3aadc}.moonl{fill:#e6e9ff}.crater{fill:#aab1df}.rimlight{fill:none;stroke:#eef0ff;stroke-width:3;opacity:.5}',
  '.planet{fill:#2f6fd6}.planetd{fill:#1f4fa8}.cloud{fill:#e8f2ff;opacity:.7}.atmo{fill:none;stroke:#7fe0ff;stroke-width:16;opacity:.35}',
  '.a0{fill:#b878e8}.a1{fill:#9455cf}.a2{fill:#7038ad}.a3{fill:#4a2380}',
  '.streak{fill:#bff6ff;opacity:.22}',
  '.v1{fill:#01308d}.v2{fill:#0a2c60}.v3{fill:#023e75}.v4{fill:#025098}.v5{fill:#0567a8}.v6{fill:#026ec3}.v7{fill:#0291d0}',
  '.v8{fill:#00aaf1}.v9{fill:#7c9db9}.v10{fill:#4d4168}.v11{fill:#23111a}.v12{fill:#ff3d7a}.v13{fill:#ffd23a}.v14{fill:#d02ad0}',
  '.ff{fill:#ff9a2a}.fh{fill:#fff3a0}',
  '.ek{fill:#1a0a1e}.ep{fill:#ff3d8a}.er{fill:#c8243c}.ew{fill:#9ff0ff}.ey{fill:#ffd23a}',
  '.bh{fill:#ffffff}.by{fill:#ffe14a}.bf{fill:#ff8a2a}.bolt{fill:#e6ffff}.boltg{fill:#2ad4f0;opacity:.55}.spark{fill:#ffffff}',
  '.lt{fill:#ff3d5e}.lw{fill:#ffe14a}.lk{fill:#1a0a1e}.lime{fill:#b8ff3a}.limed{fill:#4f6e24}.dim{opacity:.28}',
  '.pin{fill:#8a8f9a}.chipl{fill:#ffffff;opacity:.35}.chipd{fill:#1a1a2a}.repair{fill:#3ad46a}.parry{fill:#ffcf3a}.missile{fill:#a66bff}.vampire{fill:#ff7a2a}',
  '.slot{fill:#0d1a10;opacity:.75}.slotl{fill:none;stroke:#b8ff3a;stroke-width:2}.slotd{fill:none;stroke:#4f6e24;stroke-width:2;stroke-dasharray:4 3}',
  '.cyan{fill:#2ad4f0}.navy{fill:#123a70}.frame{fill:none;stroke:#e8f53a;stroke-width:2.5}.seg{fill:#ff3d5e}.coin{fill:#ff2d4a}.coink{fill:#5a0a14}.shade{fill:#0b0a2e;opacity:.55}',
  // Pixel art moves in steps. Every idle animation changes on the same quarter
  // of a second, so the scene is redrawn four times a second and not at every
  // frame of the screen: each redraw also blurs the app's panels again, and at
  // 60 a second the scene cost the app one and a half CPU cores. Keep the lengths
  // and delays multiples of the step (.25s), or the redraws add up again. Stars and
  // streaks hold still: spread over the whole sky, moving they doubled what is left.
  '@keyframes bob{0%,100%{transform:translate(0,0)}50%{transform:translate(0,-6px)}}.bob{animation:bob 3s steps(6) infinite}.b2{animation-duration:4s;animation-timing-function:steps(8);animation-delay:-1s}.b3{animation-duration:5s;animation-timing-function:steps(10);animation-delay:-2s}',
  '@keyframes thrust{0%,100%{transform:scale(1,1)}50%{transform:scale(1.18,1)}}.thrust{transform-box:fill-box;transform-origin:100% 50%;animation:thrust 1s steps(2) infinite}',
  // While Claude works the car fires once a period, for as long as the turn runs:
  // the bolt leaves the nose (fo) with a muzzle flash (mz), crosses behind the
  // conversation and reaches the next ship of the wave (fi), which sparks (hit)
  // and jolts. Each moving part rests where it shows, for a scene held still.
  // A redraw starts the period again, so each tool call fires a fresh bolt.
  // The shot is drawn pose by pose, on sixteenths of the period, for the same reason.
  '@keyframes fo{0%{transform:translate(0px,0);opacity:1}6.25%{transform:translate(130px,0)}12.5%{transform:translate(260px,0)}18.75%{transform:translate(390px,0)}25%,100%{transform:translate(520px,0);opacity:0}}',
  `.fo{animation:fo ${FIRE_MS}ms step-end infinite}`,
  '@keyframes mz{0%{transform:scale(1);opacity:1}6.25%{transform:scale(.6)}12.5%,100%{transform:scale(.3);opacity:0}}',
  `.mz{transform-box:fill-box;transform-origin:0% 50%;animation:mz ${FIRE_MS}ms step-end infinite}`,
  '@keyframes fi{0%{transform:translate(-300px,0);opacity:0}25%{transform:translate(-300px,0);opacity:1}31.25%{transform:translate(-200px,0)}37.5%{transform:translate(-100px,0)}43.75%{transform:translate(0px,0)}50%,100%{transform:translate(0px,0);opacity:0}}',
  `.fi{animation:fi ${FIRE_MS}ms step-end infinite}`,
  '@keyframes hit{0%{transform:scale(.4);opacity:0}50%{transform:scale(1.1);opacity:1}56.25%{transform:scale(1.25);opacity:.6}62.5%,100%{transform:scale(1.4);opacity:0}}',
  `.hit{transform-box:fill-box;transform-origin:50% 50%;animation:hit ${FIRE_MS}ms step-end infinite}`,
  `@keyframes jolt{0%{transform:translate(0px,0)}50%{transform:translate(6px,0)}62.5%,100%{transform:translate(0px,0)}}.jolt{animation:jolt ${FIRE_MS}ms step-end infinite}`,
  // A downed ship blows up once, as the tool call lands; a cleared wave makes way for the next, which flies in.
  '@keyframes boom{0%{transform:scale(.3);opacity:0}30%{transform:scale(1.2);opacity:1}100%{transform:scale(1.5);opacity:0}}',
  '.boom{opacity:0;transform-box:fill-box;transform-origin:50% 50%;animation:boom .75s steps(6) 1 both}',
  '@keyframes enter{0%{transform:translate(320px,0);opacity:0}100%{transform:translate(0px,0);opacity:1}}.enter{animation:enter .75s steps(12) 1 both}',
  '@keyframes pop{0%{transform:scale(0)}70%{transform:scale(1.2)}100%{transform:scale(1)}}',
  '.pop{transform-box:fill-box;transform-origin:50% 50%;animation:pop .5s ease-out 1 both}',
  // claude_2's gauge: lime, then yellow from half the window, red from 80%; a spent window blinks.
  '.q0{fill:#b8ff3a}.q1{fill:#ffcf3a}.q2{fill:#ff3d5e}.qoff{fill:#123a70;opacity:.8}.qtext{fill:#c7c3e8}',
  '.qalarm{fill:none;stroke:#ff3d5e;stroke-width:2.5}@keyframes qb{0%{opacity:1}50%{opacity:.25}}.qblink{animation:qb 1s step-end infinite}',
].join('') + fitRules()

// ---------------------------------------------------------------- space

function stars(): string {
  const rand = seeded(77)
  let white = ''
  let cyan = ''
  let pink = ''
  let glinting = ''

  for (let i = 0; i < 150; i++) {
    const x = Math.round(rand() * W)
    const y = Math.round(rand() * 820)
    const size = rand() < 0.15 ? 4 : rand() < 0.5 ? 3 : 2
    const square = `M${x} ${y}h${size}v${size}h-${size}z`
    const pick = rand()
    if (i % 9 === 0) {
      glinting += `<path class="star" d="${square}M${x - size} ${y + size / 2 - 0.5}h${size * 3}v1h-${size * 3}zM${x + size / 2 - 0.5} ${y - size}h1v${size * 3}h-1z"/>`
    } else if (pick < 0.6) {
      white += square
    } else if (pick < 0.82) {
      cyan += square
    } else {
      pink += square
    }
  }

  return `<path class="star" d="${white}"/><path class="starc" d="${cyan}"/><path class="starp" d="${pink}"/>${glinting}`
}

function moon(): string {
  return (
    '<circle class="moon" cx="760" cy="400" r="230"/>' +
    '<path class="moond" d="M760 170A230 230 0 0 1 760 630A170 230 0 0 0 760 170Z"/>' +
    '<path class="moonl" d="M640 210A230 230 0 0 0 560 430A200 220 0 0 1 640 210Z" style="opacity:.6"/>' +
    '<ellipse class="crater" cx="700" cy="330" rx="34" ry="26"/><ellipse class="crater" cx="830" cy="470" rx="46" ry="34"/>' +
    '<ellipse class="crater" cx="640" cy="490" rx="22" ry="17"/><ellipse class="crater" cx="790" cy="270" rx="18" ry="14"/><ellipse class="crater" cx="880" cy="350" rx="14" ry="11"/>' +
    '<circle class="rimlight" cx="760" cy="400" r="230"/>'
  )
}

// The planet's curve along the bottom, with its atmosphere and clouds.
function planet(): string {
  const rand = seeded(9)
  let clouds = ''

  for (let i = 0; i < 18; i++) {
    clouds += `<ellipse class="cloud" cx="${Math.round(rand() * W)}" cy="${Math.round(820 + rand() * 180)}" rx="${Math.round(60 + rand() * 140)}" ry="${Math.round(6 + rand() * 12)}"/>`
  }

  return (
    '<circle class="atmo" cx="800" cy="2050" r="1262"/>' +
    '<circle class="planet" cx="800" cy="2050" r="1250"/>' +
    '<circle class="planetd" cx="860" cy="2110" r="1250"/>' +
    `<g clip-path="url(#world)">${clouds}</g>`
  )
}

function streaks(): string {
  const rand = seeded(3)
  let s = ''

  for (let i = 0; i < 16; i++) {
    const x = Math.round(200 + rand() * 1300)
    const y = Math.round(60 + rand() * 700)
    const length = Math.round(60 + rand() * 140)
    s += `<rect class="streak" x="${x}" y="${y}" width="${length}" height="2"/>`
  }

  return s
}

const ASTEROID = ['a0', 'a1', 'a2', 'a3'] as const

// ---------------------------------------------------------------- the hunt

const FORMATION: readonly (readonly [number, number])[] = [
  [1270, 290], [1410, 340], [1280, 410], [1420, 470], [1290, 540], [1410, 600],
]

// Where the car's bolts leave its nose, in the car's own group.
const NOSE_X = 533
const NOSE_Y = 428

/** The car firing: a bolt leaving the nose and the muzzle flash on it. */
function carFire(): string {
  return (
    `<g class="fo"><rect class="boltg" x="${NOSE_X}" y="${NOSE_Y - 8}" width="130" height="16"/>` +
    `<rect class="bolt" x="${NOSE_X + 6}" y="${NOSE_Y - 3}" width="118" height="6"/></g>` +
    `<path class="mz spark" d="M${NOSE_X} ${NOSE_Y - 2}h18v4h-18zM${NOSE_X + 7} ${NOSE_Y - 9}h4v18h-4z"/>`
  )
}

/** The car's bolt reaching the ship at (x, y), nose to the left, and its spark. */
function incoming(x: number, y: number): string {
  const cy = y + 18

  return (
    `<g class="fi"><rect class="boltg" x="${x - 112}" y="${cy - 8}" width="116" height="16"/>` +
    `<rect class="bolt" x="${x - 106}" y="${cy - 3}" width="108" height="6"/></g>` +
    `<path class="hit spark" d="M${x - 8} ${cy - 2}h20v4h-20zM${x} ${cy - 10}h4v20h-4z"/>`
  )
}

function healthHud(firing: boolean): string {
  let segments = ''
  for (let i = 0; i < 16; i++) {
    segments += `M${333 + i * 13.4} 78h10v12h-10z`
  }

  return (
    '<rect class="navy" x="330" y="58" width="220" height="8"/><rect class="cyan" x="330" y="58" width="150" height="8"/>' +
    `<rect class="frame" x="330" y="74" width="220" height="20"/><path class="seg" d="${segments}"/>` +
    `<path class="lime" d="${pixelText('HELIX', 330, 104, 2.2)}"/>` +
    `<path class="${firing ? 'lime' : 'limed'}" d="${pixelText('LASER', 330, 126, 1.7)}"/>`
  )
}

// ---------------------------------------------------------------- claude_2

// The gauge sits under the HUD's HELIX and LASER, in the same column and the
// same pixel letters: the bars in the HUD's yellow frame, lime under half, yellow
// from half, red from 80%.
const HUD_GAUGE: GaugeLook = {
  x: 330,
  y: 160,
  right: 550,
  barX: 362,
  barW: 130,
  barH: 17,
  titleSize: 1.6,
  nameSize: 1.8,
  smallSize: 1.3,
  readAtDy: 1.6,
  firstRowDy: 20,
  rowGap: 38,
  nameDy: 3,
  resetDy: 23,
  write: pixelWrite,
  measure: pixelMeasure,
  classes: {
    title: 'lime',
    readAt: 'qtext',
    name: 'lime',
    reset: 'qtext',
    frame: 'frame',
    alarm: 'qalarm qblink',
    off: 'qoff',
    bars: ['q0', 'q1', 'q2'],
    shares: ['q0', 'q1', 'q2'],
  },
}

/** claude_2's limits as its last run read them: the 5-hour and the weekly window. */
export function claude2Hud(gauge: Claude2Gauge): string {
  return claude2Gauge(gauge, HUD_GAUGE)
}

function score(points: number): string {
  const digits = String(Math.min(points, 99999999))
  const px = 4
  const width = digits.length * 6 * px
  const x = 1516 - width

  return (
    `<path class="shade" d="${pixelText(digits, x + 3, 63, px)}"/><path class="lime" d="${pixelText(digits, x, 60, px)}"/>` +
    sprite(COIN, { r: 'coin', k: 'coink' }, 1524, 59, 3.2)
  )
}

function bounties(caught: number, fresh: boolean): string {
  let s = `<path class="lime" d="${pixelText('BOUNTIES', 1290, 112, 1.6)}"/>`

  for (let i = 0; i < LIEUTENANTS; i++) {
    const x = 1290 + i * 34
    const done = i < caught
    const mask = sprite(MASK, MASK_COLORS, x, 128, 3)
    const drawn = done ? `${mask}<path class="lime" d="${bitmap(CROSS, x + 3, 129, 3)}"/>` : `<g class="dim">${mask}</g>`
    s += fresh && done && i === caught - 1 ? `<g class="pop">${drawn}</g>` : drawn
  }

  return s
}

function chips(equipped: number, fresh: boolean): string {
  let s = `<path class="lime" d="${pixelText('EQUIPPED', 1250, 816, 1.8)}"/>`

  CHIPS.forEach((chip, i) => {
    const x = 1250 + i * 74
    const on = i < equipped
    s += `<rect class="slot" x="${x}" y="834" width="66" height="86"/><rect class="${on ? 'slotl' : 'slotd'}" x="${x}" y="834" width="66" height="86"/>`
    if (on) {
      const icon = sprite(CHIP, { g: 'pin', l: 'chipl', e: chip, d: 'chipd' }, x + 11, 846, 4)
      s += fresh && i === equipped - 1 ? `<g class="pop">${icon}</g>` : icon
    }
    const label = chip.toUpperCase()
    const px = 1.25
    s += `<path class="${on ? 'lime' : 'limed'}" d="${pixelText(label, x + 33 - (label.length * 6 * px) / 2, 900, px)}"/>`
  })

  return s
}

/** The hunt, drawn from the session's progress. */
export function spaceScene(progress: SessionProgress): string {
  // Ships down this turn; turnCalls stands in where an older session has no count.
  const kills = Math.max(progress.turnCount ?? 0, progress.turnCalls.length)
  // Claude is at work from the turn's start, before its first tool call.
  const firing = progress.busy === true || kills > 0
  const downInWave = firing ? kills % WAVE : 0
  const waveNumber = Math.floor(kills / WAVE) + 1
  const lastDown = firing && kills > 0 ? (kills - 1) % WAVE : -1
  const caught = progress.turnsDone === 0 ? 0 : ((progress.turnsDone - 1) % LIEUTENANTS) + 1
  const equipped = Math.max(0, Math.min(CHIPS.length, progress.clicks))
  const points = progress.calls * 100 + progress.turnsDone * 1000 + equipped * 250

  let wave = ''
  FORMATION.forEach(([x, y], i) => {
    if (i < downInWave) {
      return
    }
    // The first ship standing is the target: the car's bolts reach it, and it jolts.
    const ship = sprite(FIGHTER, FIGHTER_COLORS, x, y, 4)
    const drawn = firing && i === downInWave ? `<g class="jolt">${ship}</g>${incoming(x, y)}` : ship
    wave += `<g class="bob ${['', 'b2', 'b3'][i % 3] ?? ''}">${drawn}</g>`
  })
  // A wave just cleared: the next one flies in.
  if (firing && kills > 0 && downInWave === 0) {
    wave = `<g class="enter">${wave}</g>`
  }
  const downed = FORMATION[lastDown]
  if (downed !== undefined) {
    const [x, y] = downed
    wave += `<g class="boom">${sprite(BOOM, BOOM_COLORS, x + 18, y - 4, 4)}</g>`
  }
  if (firing) {
    wave += `<path class="lime" d="${pixelText(`WAVE ${waveNumber}`, 1270, 258, 1.6)}"/>`
  }

  const defs =
    '<defs>' +
    '<linearGradient id="space" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0a2e"/><stop offset=".55" stop-color="#2a1366"/><stop offset="1" stop-color="#4a1f8a"/></linearGradient>' +
    '<radialGradient id="nebp"><stop offset="0" stop-color="#ff3dcf" stop-opacity=".28"/><stop offset="1" stop-color="#ff3dcf" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="nebc"><stop offset="0" stop-color="#2ad4f0" stop-opacity=".16"/><stop offset="1" stop-color="#2ad4f0" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="nebv"><stop offset="0" stop-color="#7a3cff" stop-opacity=".3"/><stop offset="1" stop-color="#7a3cff" stop-opacity="0"/></radialGradient>' +
    '<clipPath id="world"><circle cx="800" cy="2050" r="1250"/></clipPath>' +
    '</defs>'

  const space =
    `<rect class="sp" width="${W}" height="${H}"/>` +
    '<ellipse cx="300" cy="260" rx="520" ry="300" fill="url(#nebv)"/><ellipse cx="1300" cy="520" rx="520" ry="320" fill="url(#nebp)"/>' +
    '<ellipse cx="1100" cy="160" rx="420" ry="200" fill="url(#nebc)"/><ellipse cx="420" cy="700" rx="440" ry="240" fill="url(#nebp)"/>' +
    stars() + streaks() + `<g transform="translate(80 -12)">${moon()}</g>` + planet() +
    facetBall(1180, 210, 30, 26, 801, ASTEROID, 0, false) + facetBall(600, 120, 18, 16, 802, ASTEROID, 0, false)

  const quota = progress.claude2 === undefined || progress.claude2 === null ? '' : claude2Hud(progress.claude2)
  const left =
    `<g class="LT">${healthHud(firing)}${quota}</g>` +
    '<g class="LB">' +
    facetBall(420, 690, 36, 30, 803, ASTEROID) +
    `<g class="bob"><g class="thrust">${sprite(FLAME, FLAME_COLORS, 309, 419, 3.5)}</g>${sprite(CAR, CAR_COLORS, 330, 384, 3.5)}${firing ? carFire() : ''}</g>` +
    '</g>'

  const right =
    `<g class="RT">${score(points)}${bounties(caught, !firing && progress.turnsDone > 0)}${wave}</g>` +
    `<g class="RB">${facetBall(1480, 730, 48, 40, 804, ASTEROID)}${chips(equipped, !firing && equipped > 0)}</g>`

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">` +
    `<style>${CSS}</style>` +
    defs + space + left + right +
    '</svg>'
  )
}

