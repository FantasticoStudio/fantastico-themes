// The footage of Green Inferno: a jungle clearing by a river, where the
// expedition left a crate and a jerry can, seen through an 80s camcorder.
// Posterized colors with ordered dithering, scanlines and a slow tracking
// band, then the viewfinder on top: corner marks, REC, the battery, the zoom
// bar, the evidence counter and the clips. Nothing graphic: the game's horror
// stays in the game.

import type { Claude2Gauge, SessionProgress } from '../types'
import { r } from './glyphs'
import { claude2Gauge, pixelMeasure, pixelWrite } from './quota-gauge'
import type { GaugeLook } from './quota-gauge'
import { H, W, bitmap, fitRules, motionRules, pixelText, seeded } from './scene-kit'
import type { Motion } from './scene-kit'

/** Points of interest in a case, as in the game's counter. */
export const EVIDENCE = 14

/** Clues hidden in the footage, one found per click. */
export const HIDDEN = 5

/** Clips shown in the corner, newest last. */
export const CLIPS_SHOWN = 4

// ---------------------------------------------------------------- pixels

// Pixel icons, a row each.
const MAGNIFIER = ['00111100000', '01000010000', '10000001000', '10000001000', '10000001000', '10000001000', '01000010000', '00111111000', '00000001100', '00000000110', '00000000011']
const BATTERY = ['111111111110', '100000000010', '101101101011', '101101101011', '101101101011', '100000000010', '111111111110']

// ---------------------------------------------------------------- style

const CSS = [
  '.bg{fill:#0f1a12}.c0{fill:#132017}.c1{fill:#1a2c1e}.c2{fill:#233a27}.c3{fill:#2f4b32}.c4{fill:#3f6040}.c5{fill:#567a50}.c6{fill:#7d9a6c}',
  '.trunk{fill:#1d1712}.trunkl{fill:#2f261c}.moss{fill:#3a5634}.vine{fill:none;stroke:#2f4b32;stroke-width:3;stroke-linecap:round}',
  '.water{fill:#2c5a61}.waterd{fill:#1f444b}.waterl{fill:#5f9a98}.glint{fill:none;stroke:#a9cfc4;stroke-width:2;stroke-linecap:round;opacity:.7}',
  '.mud{fill:#56553f}.mudl{fill:#77745c}.mudd{fill:#3e3d2e}.track{fill:none;stroke:#34331f;stroke-width:7;stroke-dasharray:6 5}.puddle{fill:#3b676b}',
  '.fg{fill:#08100a}.fgl{fill:#112016}',
  '.crate{fill:#6b5a3c}.crated{fill:#4f4230}.cratel{fill:#86744e}.stencil{fill:#2a2418}.trim{fill:#1b1d18}.seam{fill:none;stroke:#3a3022;stroke-width:1.5}',
  '.can{fill:#7a3d26}.canl{fill:#9a5435}.rim{fill:#6a6a60}',
  '.log{fill:#3b2c1f}.logl{fill:#55412d}.logend{fill:#7a5e3e}.ring{fill:none;stroke:#4e3a26;stroke-width:1.5}',
  '.shaft{fill:#d9e6c8;opacity:.05}.mist{fill:url(#mist)}',
  '.ui{fill:#e8e4d8}.red{fill:#c4302b}.dark{fill:#140c12}.mark{fill:none;stroke:#e8e4d8;stroke-width:3;stroke-dasharray:4 3}',
  '.thumb0{fill:#2f4b32}.thumb1{fill:#567a50}.thumb2{fill:#2c5a61}.thumb3{fill:#77745c}',
  '.pack{fill:#7a5a2e}.packd{fill:#5a4020}.brass{fill:#b8913c}.tape{fill:#1b1b1b}.tapel{fill:#d8d2bf}.map{fill:#cfc39c}.mapl{fill:none;stroke:#8a3a2a;stroke-width:1.5}',
  // The moving parts turn and grow around these points; MOTION says how.
  '.sway{transform-box:fill-box;transform-origin:50% 100%}.hang{transform-box:fill-box;transform-origin:50% 0}',
  '.pop{transform-box:fill-box;transform-origin:50% 50%}',
  // claude_2's lines in the viewfinder: pale bars, amber from half, red from 80%; a spent window's frame blinks.
  '.qdim{opacity:.7}.qf{fill:none;stroke:#e8e4d8;stroke-width:2}.qo{fill:#e8e4d8;opacity:.14}.qam{fill:#e0b040}',
  '.qa{fill:none;stroke:#c4302b;stroke-width:2.5}',
].join('') + fitRules()

// REC pulses and the tracking band rolls down the footage, over the river, the
// haze and the leaves; a new marker pops, a new clip slides in.
const MOTION: Motion = {
  frames: {
    rec: '0%,100%{opacity:1}50%{opacity:.25}',
    track: '0%{transform:translate(0,-80px)}100%{transform:translate(0,1080px)}',
    shimmer: '0%,100%{transform:translate(0,0)}50%{transform:translate(-26px,0)}',
    haze: '0%,100%{transform:translate(0,0)}50%{transform:translate(24px,0)}',
    sway: '0%,100%{transform:rotate(0deg)}50%{transform:rotate(1.2deg)}',
    pop: '0%{transform:scale(0)}70%{transform:scale(1.2)}100%{transform:scale(1)}',
    slide: '0%{transform:translate(40px,0);opacity:0}100%{transform:translate(0,0);opacity:1}',
  },
  parts: {
    '.rec': { frames: 'rec', seconds: 1.6 },
    '.band': { frames: 'track', seconds: 11, easing: 'linear', rest: 'transform:translate(0,-80px)' },
    '.shimmer': { frames: 'shimmer', seconds: 7 },
    '.haze': { frames: 'haze', seconds: 30 },
    '.sway': { frames: 'sway', seconds: 7 },
    '.sway2': { frames: 'sway', seconds: 9, ahead: 3 },
    '.hang': { frames: 'sway', seconds: 8 },
    '.pop': { frames: 'pop', seconds: 0.5, easing: 'ease-out', isOnce: true },
    '.slide': { frames: 'slide', seconds: 0.6, easing: 'ease-out', isOnce: true },
  },
}

// ---------------------------------------------------------------- the jungle

/** A pointed leaf, its stalk at (x, y), pointing at `angle` degrees. */
function leaf(x: number, y: number, length: number, angle: number, shade: string): string {
  const w = length * 0.28

  return `<path class="${shade}" transform="translate(${r(x)} ${r(y)}) rotate(${Math.round(angle)})" d="M0 0Q${r(length * 0.45)} ${r(-w)} ${r(length)} 0Q${r(length * 0.45)} ${r(w)} 0 0Z"/>`
}

/** A clump of leaves fanning out from a point. */
function clump(x: number, y: number, size: number, count: number, seed: number, shades: readonly string[], spread = 150, up = -90): string {
  const rand = seeded(seed)
  let s = ''

  for (let i = 0; i < count; i++) {
    const angle = up - spread / 2 + rand() * spread
    const length = size * (0.6 + rand() * 0.5)
    s += leaf(x + (rand() - 0.5) * size * 0.4, y, length, angle, shades[Math.floor(rand() * shades.length)] ?? 'c3')
  }

  return s
}

function canopy(): string {
  const rand = seeded(11)
  let s = `<rect class="bg" width="${W}" height="${H}"/>`
  // Masses of foliage at the back, darker towards the top, each a texture of leaves.
  for (let i = 0; i < 26; i++) {
    const x = (i / 25) * W + (rand() - 0.5) * 60
    const y = 60 + rand() * 300
    const rx = 90 + rand() * 80
    const ry = 60 + rand() * 50
    const top = y < 200
    s += `<ellipse class="${top ? 'c0' : 'c1'}" cx="${Math.round(x)}" cy="${Math.round(y)}" rx="${Math.round(rx)}" ry="${Math.round(ry)}"/>`
    for (let k = 0; k < 9; k++) {
      const a = rand() * Math.PI * 2
      const d = Math.sqrt(rand())
      const lx = x + Math.cos(a) * rx * 0.85 * d
      const ly = y + Math.sin(a) * ry * 0.85 * d
      s += leaf(lx, ly, 26 + rand() * 22, rand() * 360, top ? (k % 3 === 0 ? 'c1' : 'c0') : k % 3 === 0 ? 'c2' : 'c1')
    }
  }
  // Shafts of light through the canopy.
  s += '<path class="shaft" d="M300 0H420L920 620H760Z"/><path class="shaft" d="M560 0H620L1060 600H980Z"/><path class="shaft" d="M1080 0H1180L1380 560H1260Z"/>'
  // Trunks with moss and vines.
  for (const [x, w, seed] of [[130, 46, 21], [395, 30, 22], [1010, 26, 23], [1530, 52, 24]] as const) {
    s += `<path class="trunk" d="M${x - w / 2} 0H${x + w / 2}L${x + w * 0.7} 640H${x - w * 0.7}Z"/><path class="trunkl" d="M${x - w / 2} 0H${x - w / 6}L${x - w * 0.25} 640H${x - w * 0.7}Z"/>`
    s += `<path class="moss" d="M${x - w * 0.6} 520Q${x} 470 ${x + w * 0.6} 530L${x + w * 0.7} 640H${x - w * 0.7}Z"/>`
    const vine = seeded(seed)
    let d = `M${x + w * 0.4} 0`
    for (let y = 80; y <= 480; y += 80) {
      d += `Q${Math.round(x + (vine() - 0.5) * w * 3)} ${y - 40} ${Math.round(x + (vine() - 0.5) * w)} ${y}`
    }
    s += `<path class="vine" d="${d}"/>`
  }
  // The far bank, a wall of bushes.
  for (let i = 0; i < 22; i++) {
    const x = (i / 21) * W
    s += `<ellipse class="${i % 3 === 0 ? 'c3' : 'c2'}" cx="${Math.round(x)}" cy="${Math.round(500 + rand() * 30)}" rx="${Math.round(60 + rand() * 40)}" ry="${Math.round(44 + rand() * 24)}"/>`
    s += clump(x, 520, 46, 6, 100 + i, ['c3', 'c4', 'c2'], 120)
  }

  return s
}

// The river runs across the shot, narrowing into the distance.
function river(): string {
  let s = `<path class="water" d="M0 566C220 548 420 556 640 540C820 528 1000 530 1200 538C1380 546 1500 548 ${W} 550V580C1440 584 1260 590 1120 596C960 600 760 612 520 640C320 660 160 680 0 700Z"/>`
  // The far bank's reflection, dark and dithered.
  s += `<path class="waterd" d="M0 566C220 548 420 556 640 540C820 528 1000 530 1200 538C1380 546 1500 548 ${W} 550V560C1400 560 1200 552 1000 548C760 546 520 566 300 574C180 578 80 584 0 588Z"/>`
  s += `<path fill="url(#dz)" d="M0 566C220 548 420 556 640 540C820 528 1000 530 1200 538C1380 546 1500 548 ${W} 550V580C1440 584 1260 590 1120 596C960 600 760 612 520 640C320 660 160 680 0 700Z" style="opacity:.6"/>`
  s += '<path class="waterd" d="M0 640C200 626 380 616 560 604C760 590 940 586 1100 580L1120 596C960 600 760 612 520 640C320 660 160 680 0 700Z"/>'
  s += '<g class="shimmer"><path class="glint" d="M80 600H150M260 584H360M470 574H520M640 566H730M820 560H880M180 650H230M400 628H480M700 600H770M900 584H960M1040 566H1090M1180 560H1230M330 610H380M560 592H600"/></g>'
  s += '<path class="waterl" d="M60 590C200 580 300 578 420 572L430 576C300 584 200 588 70 596Z"/><path class="waterl" d="M760 562C860 556 940 554 1010 556L1012 559C940 558 860 560 764 566Z"/>'

  return s
}

function clearing(): string {
  let s = `<path class="mud" d="M0 700C160 680 320 660 520 640C760 612 960 600 1120 596C1300 590 1460 596 ${W} 600V${H}H0Z"/>`
  s += '<path class="mudl" d="M420 720C620 690 820 676 1040 668C980 720 800 760 560 790C460 800 400 770 420 720Z"/>'
  s += '<path class="mudd" d="M0 860C200 830 360 840 520 880C420 930 200 960 0 960Z"/>'
  s += '<path class="track" d="M640 1000C700 900 880 800 1180 760M760 1000C820 910 980 820 1240 772"/>'
  s += '<ellipse class="puddle" cx="880" cy="860" rx="70" ry="12"/><ellipse class="puddle" cx="1060" cy="930" rx="46" ry="9"/>'
  // Grit and fallen leaves on the mud.
  const rand = seeded(57)
  let grit = ''
  let light = ''
  for (let i = 0; i < 160; i++) {
    const x = Math.round(rand() * W)
    const y = Math.round(660 + rand() * 340)
    if (y < 600 + (x / W) * 40 + 70) {
      continue
    }
    const size = y > 860 ? 3 : 2
    if (i % 3 === 0) {
      light += `M${x} ${y}h${size}v${size}h-${size}z`
    } else {
      grit += `M${x} ${y}h${size}v${size}h-${size}z`
    }
  }
  s += `<path class="mudd" d="${grit}"/><path class="mudl" d="${light}"/>`
  for (let i = 0; i < 22; i++) {
    const x = rand() * W
    const y = 700 + rand() * 280
    s += leaf(x, y, 10 + rand() * 10, rand() * 360, ['c3', 'c4', 'mudd', 'can'][i % 4] ?? 'c3')
  }
  // Ferns along the bank and the edges of the clearing.
  for (const [x, y, size, seed] of [[60, 700, 70, 31], [250, 676, 60, 32], [560, 646, 50, 33], [1140, 606, 54, 34], [1480, 612, 64, 35], [1590, 640, 70, 36]] as const) {
    s += clump(x, y, size, 9, seed, ['c3', 'c4', 'c5'], 160)
  }

  return s
}

// What the expedition left in the clearing: a crate, a jerry can, and a fallen
// tree across the mud, mossy and dark.
function campProps(): string {
  let s = '<ellipse class="fg" cx="1330" cy="748" rx="190" ry="18" style="opacity:.55"/>'
  // The crate: front, side and lid, planks and a stencilled mark.
  s += '<path class="crate" d="M1290 616H1372V700H1290Z"/><path class="crated" d="M1372 616L1394 604V688L1372 700Z"/><path class="cratel" d="M1290 616L1312 604H1394L1372 616Z"/>'
  s += '<path class="seam" d="M1290 644H1372M1290 672H1372M1372 644L1394 632M1372 672L1394 660M1296 610H1378"/>'
  s += '<path class="seam" style="stroke-width:3" d="M1290 616L1372 700M1372 616L1290 700"/>'
  s += `<path class="stencil" d="${pixelText('EXP', 1314, 652, 1.6)}"/>`
  s += '<rect x="1290" y="660" width="104" height="40" fill="url(#dz)"/>'
  // The jerry can beside it.
  s += '<path class="can" d="M1404 650H1436V700H1404Z"/><path class="canl" d="M1404 650H1436V656H1404Z"/><path class="trim" d="M1410 640H1430V650H1424V646H1416V650H1410Z"/>'
  s += '<path class="seam" style="stroke:#5a2a18" d="M1404 666L1436 690M1436 666L1404 690"/>'
  // The fallen tree, its cut end towards the camera.
  s += '<path class="log" d="M1150 732Q1146 712 1166 708L1440 700Q1462 702 1462 722Q1462 742 1440 744L1166 752Q1148 750 1150 732Z"/>'
  s += '<path class="logl" d="M1166 708L1440 700Q1456 701 1460 712L1166 718Q1152 718 1166 708Z"/>'
  s += '<path class="moss" d="M1180 710Q1220 700 1262 708Q1300 700 1330 708L1330 716Q1290 712 1260 718Q1220 712 1180 718Z"/>'
  s += '<ellipse class="logend" cx="1446" cy="722" rx="16" ry="22"/><ellipse class="ring" cx="1446" cy="722" rx="10" ry="14"/><ellipse class="ring" cx="1446" cy="722" rx="4" ry="6"/>'
  s += '<rect x="1150" y="728" width="312" height="26" fill="url(#dz)"/>'
  s += clump(1180, 712, 40, 6, 71, ['c3', 'c4', 'c5'], 120) + clump(1470, 704, 46, 7, 72, ['c3', 'c4', 'c5'], 130)

  return s
}

function foreground(): string {
  let s = ''
  // Big dark leaves framing the shot.
  s += `<g class="sway">${clump(90, 1010, 260, 11, 41, ['fg', 'fgl'], 110, -60)}</g>`
  s += `<g class="sway sway2">${clump(1560, 1010, 240, 10, 42, ['fg', 'fgl'], 110, -120)}</g>`
  s += `<g class="hang">${clump(140, -20, 200, 8, 43, ['fg', 'fgl'], 90, 70)}</g>`
  s += `<g class="hang">${clump(1480, -20, 190, 8, 44, ['fg', 'fgl'], 90, 110)}</g>`

  return s
}

// ---------------------------------------------------------------- the viewfinder

const MARKERS: readonly (readonly [number, number])[] = [
  [360, 640], [1300, 560], [520, 780], [1230, 700], [760, 560], [1470, 620], [450, 700],
  [1380, 790], [900, 700], [580, 610], [1540, 740], [1060, 620], [340, 760], [1180, 820],
]

function marker(x: number, y: number): string {
  return `<path class="dark" d="${bitmap(MAGNIFIER, x - 10, y - 10, 2)}" transform="translate(2 2)"/><path class="ui" d="${bitmap(MAGNIFIER, x - 10, y - 10, 2)}"/>`
}

function hidden(index: number): string {
  switch (index) {
    case 0: // a backpack against a fern
      return '<path class="pack" d="M430 724Q428 694 446 690H466Q482 694 480 724Z"/><rect class="packd" x="436" y="704" width="38" height="12" rx="2"/><path class="packd" d="M446 690Q456 680 466 690" style="fill:none;stroke:#5a4020;stroke-width:3"/>'
    case 1: // a compass on a stone
      return '<ellipse class="mudd" cx="1258" cy="806" rx="24" ry="9"/><circle class="brass" cx="1258" cy="798" r="9"/><circle class="tapel" cx="1258" cy="798" r="6.5"/><path class="red" d="M1258 792L1260 798H1256Z"/>'
    case 2: // a videocassette in the mud
      return '<g transform="rotate(-8 560 878)"><rect class="tape" x="536" y="866" width="48" height="26" rx="2"/><rect class="tapel" x="544" y="870" width="32" height="9"/><circle class="tapel" cx="550" cy="885" r="3.5"/><circle class="tapel" cx="570" cy="885" r="3.5"/></g>'
    case 3: // binoculars left on the crate
      return '<rect class="tape" x="1324" y="594" width="12" height="14" rx="3"/><rect class="tape" x="1340" y="594" width="12" height="14" rx="3"/><rect class="rim" x="1334" y="597" width="8" height="4"/>'
    default: // a map pinned to a trunk
      return '<path class="map" d="M1508 420L1554 416L1556 452L1510 456Z"/><path class="mapl" d="M1514 430Q1530 424 1548 436M1520 446L1532 438"/><circle class="red" cx="1532" cy="419" r="2.5"/>'
  }
}

function corners(): { left: string; right: string } {
  return {
    left: '<path class="mark" d="M60 140V70H130"/><path class="mark" d="M60 860V930H130"/>',
    right: '<path class="mark" d="M1540 140V70H1470"/><path class="mark" d="M1540 860V930H1470"/>',
  }
}

function recBattery(): string {
  return (
    '<circle class="red rec" cx="1394" cy="104" r="7"/>' +
    `<path class="ui" d="${pixelText('REC', 1408, 97, 2.2)}"/>` +
    `<path class="ui" d="${bitmap(BATTERY, 1486, 96, 2.4)}"/>`
  )
}

function zoomBar(): string {
  return (
    `<path class="ui" d="${pixelText('W', 716, 62, 2)}M734 69h120v2h-120zM820 64h3v12h-3z${pixelText('T', 862, 62, 2)}"/>`
  )
}

// claude_2's limits as lines of the viewfinder, top left, where a camcorder
// shows its counters: the same pale pixel letters as REC and the evidence.
const OSD_GAUGE: GaugeLook = {
  x: 334,
  y: 94,
  right: 598,
  barX: 374,
  barW: 140,
  barH: 18,
  titleSize: 2,
  nameSize: 2,
  smallSize: 1.4,
  readAtDy: 2,
  firstRowDy: 26,
  rowGap: 42,
  nameDy: 2,
  resetDy: 24,
  write: pixelWrite,
  measure: pixelMeasure,
  classes: {
    title: 'ui',
    readAt: 'ui qdim',
    name: 'ui',
    reset: 'ui qdim',
    frame: 'qf',
    alarm: 'qa qblink',
    off: 'qo',
    bars: ['ui', 'qam', 'red'],
    shares: ['ui', 'qam', 'red'],
  },
}

function quotaOsd(gauge: Claude2Gauge): string {
  return claude2Gauge(gauge, OSD_GAUGE)
}

function evidenceCounter(found: number): string {
  const count = String(found).padStart(2, '0')

  return (
    `<path class="red" d="${pixelText(count, 334, 846, 2.4)}"/>` +
    `<path class="ui" d="${pixelText(`/${EVIDENCE}`, 334 + 2 * 6 * 2.4, 846, 2.4)}"/>` +
    '<rect class="dark" x="330" y="870" width="52" height="52" style="opacity:.6"/><rect class="mark" x="330" y="870" width="52" height="52" style="stroke-width:2;stroke-dasharray:3 2"/>' +
    `<path class="ui" d="${bitmap(MAGNIFIER, 340, 879, 3)}"/>`
  )
}

function clipCard(number: number, x: number, y: number, fresh: boolean): string {
  const rand = seeded(number * 97)
  let thumb = ''
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 6; j++) {
      thumb += `<rect class="thumb${Math.floor(rand() * 4)}" x="${x + 6 + i * 6}" y="${y + 18 + j * 6}" width="6" height="6"/>`
    }
  }
  const card =
    `<rect class="dark" x="${x}" y="${y}" width="86" height="62"/><rect class="red" x="${x + 2}" y="${y + 2}" width="82" height="11"/>` +
    `<path class="ui" d="${pixelText('CLIP', x + 6, y + 4, 1.1)}"/>` +
    thumb +
    `<path class="ui" d="${pixelText(String(number % 100).padStart(2, '0'), x + 48, y + 26, 2.6)}"/>` +
    `<rect x="${x}" y="${y}" width="86" height="62" style="fill:none;stroke:#e8e4d8;stroke-width:2"/>`

  return fresh ? `<g class="slide">${card}</g>` : card
}

function clips(turnsDone: number, fresh: boolean): string {
  let s = ''
  const first = Math.max(1, turnsDone - CLIPS_SHOWN + 1)

  for (let turn = first; turn <= turnsDone; turn++) {
    s += clipCard(turn, 1192 + (turn - first) * 92, 846, fresh && turn === turnsDone)
  }

  return s
}

/** The footage, drawn from the session's progress. */
export function jungleScene(progress: SessionProgress): string {
  const inTurn = progress.turnCalls.length > 0
  // A case holds fourteen points of interest; the counter starts again after each.
  const found = progress.calls === 0 ? 0 : ((progress.calls - 1) % EVIDENCE) + 1
  const markers = MARKERS.slice(0, found)
    .map(([x, y], i) => (inTurn && i === found - 1 ? `<g class="pop">${marker(x, y)}</g>` : marker(x, y)))
    .join('')
  const clues = Math.max(0, Math.min(HIDDEN, progress.clicks))
  const hiddenLeft: string[] = []
  const hiddenRight: string[] = []
  for (let i = 0; i < clues; i++) {
    const drawn = i === clues - 1 ? `<g class="pop">${hidden(i)}</g>` : hidden(i)
    ;(i === 0 || i === 2 ? hiddenLeft : hiddenRight).push(drawn)
  }
  const { left, right } = corners()

  const defs =
    '<defs>' +
    '<pattern id="dz" width="2" height="2" patternUnits="userSpaceOnUse"><rect width="1" height="1" fill="#000" fill-opacity=".45"/><rect x="1" y="1" width="1" height="1" fill="#000" fill-opacity=".45"/></pattern>' +
    '<pattern id="gr" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="1" height="1" fill="#000" fill-opacity=".4"/><rect x="2" y="2" width="1" height="1" fill="#000" fill-opacity=".4"/><rect x="2" width="1" height="1" fill="#fff" fill-opacity=".05"/></pattern>' +
    '<pattern id="sl" width="4" height="3" patternUnits="userSpaceOnUse"><rect width="4" height="1" fill="#000" fill-opacity=".22"/></pattern>' +
    '<linearGradient id="mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fb39b" stop-opacity="0"/><stop offset=".5" stop-color="#9fb39b" stop-opacity=".22"/><stop offset="1" stop-color="#9fb39b" stop-opacity="0"/></linearGradient>' +
    '<radialGradient id="vg" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#140c12" stop-opacity="0"/><stop offset="1" stop-color="#140c12" stop-opacity=".85"/></radialGradient>' +
    '<linearGradient id="bd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8e4d8" stop-opacity="0"/><stop offset=".5" stop-color="#e8e4d8" stop-opacity=".06"/><stop offset="1" stop-color="#e8e4d8" stop-opacity="0"/></linearGradient>' +
    '</defs>'

  const footage =
    canopy() + river() + clearing() +
    `<g class="haze"><rect class="mist" x="-40" y="430" width="${W + 80}" height="170"/></g>` +
    `<g class="LB">${hiddenLeft.join('')}</g>` +
    `<g class="RB">${campProps()}${hiddenRight.join('')}</g>` +
    foreground() +
    `<rect width="${W}" height="${H}" fill="url(#dz)" style="opacity:.25"/>` +
    // Heavier dithering towards the top and the bottom, as in the game's footage.
    `<rect width="${W}" height="200" fill="url(#dz)" style="opacity:.6"/><rect width="${W}" height="90" fill="url(#dz)"/>` +
    `<rect y="900" width="${W}" height="100" fill="url(#dz)" style="opacity:.55"/>` +
    `<rect width="${W}" height="${H}" style="fill:#1e4a46;opacity:.08"/>` +
    `<rect width="${W}" height="${H}" fill="url(#gr)"/>` +
    `<rect width="${W}" height="${H}" fill="url(#sl)"/>` +
    `<rect width="${W}" height="${H}" fill="url(#vg)"/>` +
    `<rect class="band" y="0" width="${W}" height="60" fill="url(#bd)"/>`

  const viewfinder =
    `<g class="T">${zoomBar()}</g>` +
    markers +
    `<g class="LT">${left}${progress.claude2 === undefined || progress.claude2 === null ? '' : quotaOsd(progress.claude2)}</g>` +
    `<g class="LB">${evidenceCounter(found)}</g>` +
    `<g class="RT">${recBattery()}${right}</g>` +
    `<g class="RB">${clips(progress.turnsDone, !inTurn && progress.turnsDone > 0)}</g>`

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">` +
    `<style>${CSS}${motionRules(MOTION, progress.clock)}</style>` +
    defs + footage + viewfinder +
    '</svg>'
  )
}
