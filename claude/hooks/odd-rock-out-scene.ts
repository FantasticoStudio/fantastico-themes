// The garden of Odd Rock Out, drawn in the game's low-poly style: every round
// thing is a faceted ball lit from the upper left, every pebble has a light top
// facet and a dark underside. By day a golden afternoon; by night stars, the
// porch light, fireflies and a pair of eyes in the bush.

import type { Claude2Gauge, SessionProgress } from '../types'
import { letters, r, rowWidth } from './glyphs'
import { claude2Gauge, strokeMeasure, strokeWrite } from './quota-gauge'
import type { GaugeLook } from './quota-gauge'
import { H, W, fitRules, seeded } from './scene-kit'

/** Gnomes hidden in the garden, one shown per click. */
export const GNOMES = 5

/** Finds shown on the bench, newest last. */
export const FINDS_SHOWN = 6

/** What turns up under a rock at the end of each turn, in this order; the fifth is the key. */
export const FINDS = ['penny', 'snail', 'woodlouse', 'fossil', 'key'] as const
export type Find = (typeof FINDS)[number]

/** The find of the n-th finished turn, from 1. */
export function findOf(turn: number): Find {
  return FINDS[(turn - 1) % FINDS.length] ?? 'penny'
}

// ---------------------------------------------------------------- colors

// Each line is a class, its day color and its night color.
const PALETTE: readonly (readonly [string, string, string])[] = [
  ['s1', 'stop-color:#4f8fd6', 'stop-color:#050b1f'],
  ['s2', 'stop-color:#93bfe6', 'stop-color:#0d1a3d'],
  ['s3', 'stop-color:#dfeaee', 'stop-color:#24375f'],
  ['m0', 'fill:#bccbdc', 'fill:#2b3e64'],
  ['m1', 'fill:#a3b7ce', 'fill:#22355a'],
  ['m2', 'fill:#8aa1bf', 'fill:#1a2a4a'],
  ['h0', 'fill:#a9cc87', 'fill:#22412f'],
  ['h1', 'fill:#8fbe69', 'fill:#1d3a2a'],
  ['h2', 'fill:#79ae56', 'fill:#183224'],
  ['d0', 'fill:#93c467', 'fill:#26492f'],
  ['d1', 'fill:#79ad52', 'fill:#1f3f29'],
  ['d2', 'fill:#639643', 'fill:#183522'],
  ['d3', 'fill:#4f7f35', 'fill:#132c1c'],
  ['cy', 'fill:#4b7b37', 'fill:#142a1c'],
  ['vil', 'fill:#ebe0cb', 'fill:#3c4968'],
  ['vild', 'fill:#d2c5ad', 'fill:#313d5a'],
  ['vroof', 'fill:#c96a45', 'fill:#4a3550'],
  ['post', 'fill:#9b6a3f', 'fill:#47331f'],
  ['postl', 'fill:#bd8952', 'fill:#5a4129'],
  ['rail', 'fill:#b07a49', 'fill:#553c27'],
  ['raild', 'fill:#8a5c33', 'fill:#3a2918'],
  ['l1', 'stop-color:#7ab351', 'stop-color:#183324'],
  ['l2', 'stop-color:#4a8730', 'stop-color:#0f2418'],
  ['patch', 'fill:#3f7a2a;opacity:.11', 'fill:#000000;opacity:.08'],
  ['tuft', 'fill:none;stroke:#3e7a28;stroke-width:1.6;stroke-linecap:round', 'fill:none;stroke:#0d2116;stroke-width:1.6;stroke-linecap:round'],
  ['wall', 'fill:#f6efe0', 'fill:#b9b8cc'],
  ['walls', 'fill:#e2d7c2', 'fill:#9c9bb3'],
  ['eave', 'fill:#000000;opacity:.12', 'fill:#000000;opacity:.2'],
  ['plinth', 'fill:#bdb6a8', 'fill:#5d6074'],
  ['roof', 'fill:#d4663c', 'fill:#7a3f3a'],
  ['roofl', 'fill:#e27b4f', 'fill:#8a4a44'],
  ['roofd', 'fill:#a94e2b', 'fill:#5e2f2c'],
  ['tile', 'fill:none;stroke:#b5542f;stroke-width:1.4', 'fill:none;stroke:#66332f;stroke-width:1.4'],
  ['chim', 'fill:#e4d9c4', 'fill:#8d8ca3'],
  ['chimd', 'fill:#c9bda6', 'fill:#77768e'],
  ['door', 'fill:#9a6a3c', 'fill:#5e4430'],
  ['plank', 'fill:none;stroke:#7a522d;stroke-width:1.6', 'fill:none;stroke:#45301f;stroke-width:1.6'],
  ['wframe', 'fill:#ffffff', 'fill:#d6d4e2'],
  ['mull', 'fill:none;stroke:#ffffff;stroke-width:2.4', 'fill:none;stroke:#d6d4e2;stroke-width:2.4'],
  ['win', 'fill:#b8d4e8', 'fill:#f7d58a'],
  ['winl', 'fill:#dcecf6', 'fill:#fde7b0'],
  ['shut', 'fill:#2f6fa8', 'fill:#2a4d7a'],
  ['slat', 'fill:none;stroke:#245a8b;stroke-width:1.2', 'fill:none;stroke:#1f3c61;stroke-width:1.2'],
  ['sill', 'fill:#e9e1d0', 'fill:#a9a8bd'],
  ['lamp', 'fill:#2b2f33', 'fill:#1d2024'],
  ['bulb', 'fill:#d8d2c0', 'fill:#ffe9a8'],
  ['iv0', 'fill:#5f9c44', 'fill:#2b5034'],
  ['iv1', 'fill:#44802f', 'fill:#1f3d27'],
  ['pot', 'fill:#c4673f', 'fill:#5e3022'],
  ['potd', 'fill:#a35231', 'fill:#4a2519'],
  ['box', 'fill:#c27c4a', 'fill:#5a3a26'],
  ['boxd', 'fill:#9b5f33', 'fill:#432a1b'],
  ['soil', 'fill:#6b4a33', 'fill:#2a1d14'],
  ['grain', 'fill:none;stroke:#a56a3d;stroke-width:1.2', 'fill:none;stroke:#4a3020;stroke-width:1.2'],
  ['fl1', 'fill:#9b6fd1', 'fill:#5b4a8a'],
  ['fl1l', 'fill:#bc98e8', 'fill:#6d5aa0'],
  ['fl2', 'fill:#ee7fa1', 'fill:#8a4a66'],
  ['fl2d', 'fill:#d4637f', 'fill:#723c54'],
  ['fl3', 'fill:#f4cf4f', 'fill:#8a7a3c'],
  ['flw', 'fill:#ffffff', 'fill:#a3a1b3'],
  ['stem', 'fill:#4f8a3a', 'fill:#24452c'],
  ['t0', 'fill:#7dbb55', 'fill:#2c5a3c'],
  ['t1', 'fill:#66a541', 'fill:#26503a'],
  ['t2', 'fill:#528e35', 'fill:#1f4330'],
  ['t3', 'fill:#3f7228', 'fill:#183626'],
  ['trunk', 'fill:#7a5236', 'fill:#3a2a1d'],
  ['trunkd', 'fill:#5c3d27', 'fill:#2a1e15'],
  ['k0', 'fill:#ffffff', 'fill:#ffffff'],
  ['k1', 'fill:#f2f6fb', 'fill:#f2f6fb'],
  ['k2', 'fill:#e0e8f2', 'fill:#e0e8f2'],
  ['k3', 'fill:#cbd7e6', 'fill:#cbd7e6'],
  ['water', 'fill:#8ec3de', 'fill:#1c2d4c'],
  ['waterl', 'fill:#c6e3f1', 'fill:#2d4673'],
  ['duck', 'fill:#f6d23c', 'fill:#9a8a3a'],
  ['duckd', 'fill:#dcb21f', 'fill:#7a6d2c'],
  ['beak', 'fill:#f08a2a', 'fill:#8a5a2a'],
  ['ink', 'fill:#1d1d1d', 'fill:#101010'],
  ['p0', 'fill:#b4b1aa', 'fill:#4c5468'],
  ['p0l', 'fill:#d2cfc8', 'fill:#5d6679'],
  ['p0d', 'fill:#8e8b84', 'fill:#3a4152'],
  ['p1', 'fill:#c9b99f', 'fill:#5e5a62'],
  ['p1l', 'fill:#e0d4be', 'fill:#706b73'],
  ['p1d', 'fill:#a4947a', 'fill:#48444c'],
  ['p2', 'fill:#97a1ae', 'fill:#3f4a60'],
  ['p2l', 'fill:#b6bfca', 'fill:#4f5a72'],
  ['p2d', 'fill:#737d8a', 'fill:#303a4e'],
  ['p3', 'fill:#bfb3a5', 'fill:#555a6b'],
  ['p3l', 'fill:#d9cfc3', 'fill:#666b7c'],
  ['p3d', 'fill:#988c7e', 'fill:#424656'],
  ['heapd', 'fill:#706a61', 'fill:#222736'],
  ['shade', 'fill:#2e5a1c;opacity:.28', 'fill:#000000;opacity:.4'],
  ['wood', 'fill:#c58042', 'fill:#6a4626'],
  ['woodd', 'fill:#9b5f2b', 'fill:#4e331c'],
  ['iron', 'fill:#3d3f44', 'fill:#22252b'],
  ['metal', 'fill:#61656c', 'fill:#2e3138'],
  ['tine', 'fill:none;stroke:#61656c;stroke-width:3;stroke-linecap:round', 'fill:none;stroke:#2e3138;stroke-width:3;stroke-linecap:round'],
  ['stp', 'fill:#e9e3d7', 'fill:#4c5164'],
  ['stpd', 'fill:#c7bfb0', 'fill:#3a3e4f'],
  ['slate', 'fill:#3b4148', 'fill:#1f2328'],
  ['chalk', 'fill:none;stroke:#f2f0e8;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round', 'fill:none;stroke:#e3e1d8;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round'],
  ['copper', 'fill:#a8622e', 'fill:#7a4824'],
  ['copperl', 'fill:#d99a5c', 'fill:#a06d40'],
  ['shell', 'fill:#c9925a', 'fill:#8a6440'],
  ['line', 'fill:none;stroke:#6f4524;stroke-width:1.4;stroke-linecap:round', 'fill:none;stroke:#4a2f19;stroke-width:1.4;stroke-linecap:round'],
  ['slug', 'fill:#a8987a', 'fill:#6f6552'],
  ['louse', 'fill:#737985', 'fill:#4f5460'],
  ['lousel', 'fill:none;stroke:#454a53;stroke-width:1.2;stroke-linecap:round', 'fill:none;stroke:#2c3038;stroke-width:1.2;stroke-linecap:round'],
  ['stone', 'fill:#cfc9bd', 'fill:#5f6476'],
  ['fossil', 'fill:none;stroke:#6f6a5e;stroke-width:1.4;stroke-linecap:round', 'fill:none;stroke:#3b3f4d;stroke-width:1.4;stroke-linecap:round'],
  ['gold', 'fill:#e7b53c', 'fill:#f0c24a'],
  ['goldr', 'fill:none;stroke:#e7b53c;stroke-width:2.6', 'fill:none;stroke:#f0c24a;stroke-width:2.6'],
  ['spark', 'fill:#fff6c8', 'fill:#fff6c8'],
  ['ghat', 'fill:#cc3a2f', 'fill:#8e2a26'],
  ['ghatd', 'fill:#9e2420', 'fill:#6e201d'],
  ['gface', 'fill:#f2c7a5', 'fill:#b89580'],
  ['gnose', 'fill:#e79d82', 'fill:#a3786a'],
  ['gbeard', 'fill:#f6f3ec', 'fill:#c9c6c0'],
  ['gbeardd', 'fill:#dcd6ca', 'fill:#a9a6a0'],
  ['gbody', 'fill:#3c6fb5', 'fill:#2a4d7f'],
  ['gbodyd', 'fill:#2d5994', 'fill:#213d66'],
  ['gbelt', 'fill:#3b2a1c', 'fill:#22170f'],
  ['gboot', 'fill:#5a3b22', 'fill:#2e1f14'],
  ['drone', 'fill:#eef1f5', 'fill:#9aa3b5'],
  ['droned', 'fill:#59606b', 'fill:#3a414d'],
  ['rotor', 'fill:#59606b;opacity:.3', 'fill:#9aa3b5;opacity:.3'],
  ['led', 'fill:#4fd06a', 'fill:#4fd06a'],
  ['kraft', 'fill:#c9a274', 'fill:#8a6e4c'],
  ['twine', 'fill:none;stroke:#7a5a35;stroke-width:1.2', 'fill:none;stroke:#4e3a22;stroke-width:1.2'],
  ['kite', 'fill:#e04b3c', 'fill:#8e3a32'],
  ['kited', 'fill:#b8382c', 'fill:#6e2c26'],
  ['kitey', 'fill:#f2c94c', 'fill:#8a7a3c'],
  ['stick', 'fill:none;stroke:#6b4a2e;stroke-width:1.2', 'fill:none;stroke:#3a2818;stroke-width:1.2'],
  ['star', 'fill:#e9eefc', 'fill:#e9eefc'],
  ['ff', 'fill:#e9ff9e', 'fill:#e9ff9e'],
  ['eye', 'fill:#f4e27a', 'fill:#f4e27a'],
]

const CSS = [
  PALETTE.map(([name, day]) => `.${name}{${day}}`).join(''),
  '.sky{fill:url(#sky)}.lawn{fill:url(#lawn)}',
  '.sg1{stop-color:#fff1c4;stop-opacity:.6}.sg2{stop-color:#fff1c4;stop-opacity:0}',
  '.mw1{stop-color:#c9d6f5;stop-opacity:.16}.mw2{stop-color:#c9d6f5;stop-opacity:0}',
  '.pg1{stop-color:#ffd98a;stop-opacity:.6}.pg2{stop-color:#ffd98a;stop-opacity:.16}.pg3{stop-color:#ffd98a;stop-opacity:0}',
  '.hl{fill:#ffffff;opacity:.09}.hd{fill:#000000;opacity:.07}.hz1{stop-color:#dfeaee;stop-opacity:0}.hz2{stop-color:#dfeaee;stop-opacity:.5}',
  '.night{display:none}',
  '@media (prefers-color-scheme:dark){',
  PALETTE.filter(([, day, night]) => day !== night).map(([name, , night]) => `.${name}{${night}}`).join(''),
  '.hz1{stop-color:#24375f}.hz2{stop-color:#24375f;stop-opacity:.55}.hl{opacity:.04}',
  '.day{display:none}.night{display:inline}',
  '}',
  // Motion goes in steps on a shared quarter-second grid, so the scene is not
  // redrawn at every frame (black-paradox-scene.ts says why): keep lengths and
  // delays multiples of .25s. Wide, slow parts step once or twice a second.
  '@keyframes drift{0%,100%{transform:translate(0,0)}50%{transform:translate(14px,0)}}',
  '.cloud{animation:drift 40s steps(20) infinite}.c2{animation-duration:52s;animation-timing-function:steps(26);animation-delay:-20s}.c3{animation-duration:46s;animation-timing-function:steps(23);animation-delay:-33s}',
  '@keyframes tw{0%,100%{opacity:1}50%{opacity:.45}}.tw{animation:tw 5s steps(5) infinite}.tw2{animation-duration:7s;animation-timing-function:steps(7);animation-delay:-3s}',
  '@keyframes bob{0%,100%{transform:translate(0,0)}50%{transform:translate(0,-8px)}}.bob{animation:bob 4s steps(8) infinite}',
  '@keyframes paddle{0%,100%{transform:translate(0,0)}50%{transform:translate(0,-2px)}}.paddle{animation:paddle 3s steps(3) infinite}',
  '@keyframes sway{0%,100%{transform:rotate(0deg)}50%{transform:rotate(.7deg)}}',
  '.sway{transform-box:fill-box;transform-origin:50% 100%;animation:sway 8s steps(8) infinite}.sway2{animation-duration:10s;animation-timing-function:steps(10);animation-delay:-4s}',
  '@keyframes flutter{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg)}}',
  '.flutter{transform-box:fill-box;transform-origin:50% 0;animation:flutter 4s steps(8) infinite}',
  '@keyframes glint{0%,100%{transform:scale(.7);opacity:.55}50%{transform:scale(1.1);opacity:1}}',
  '.glint{transform-box:fill-box;transform-origin:50% 50%;animation:glint 3s steps(6) infinite}',
  '@keyframes float{0%,100%{transform:translate(0,0);opacity:.35}50%{transform:translate(10px,-14px);opacity:1}}',
  '.ff{animation:float 6s steps(12) infinite}.f2{animation-duration:8s;animation-timing-function:steps(16);animation-delay:-3s}.f3{animation-duration:7s;animation-timing-function:steps(14);animation-delay:-5s}',
  '@keyframes drop{0%{transform:translate(0,-60px);opacity:0}70%{opacity:1}100%{transform:translate(0,0);opacity:1}}',
  '.drop{animation:drop .8s cubic-bezier(.3,.7,.4,1) 1 both}',
  '@keyframes pop{0%{transform:scale(0)}70%{transform:scale(1.15)}100%{transform:scale(1)}}',
  '.pop{transform-box:fill-box;transform-origin:50% 100%;animation:pop .6s ease-out 1 both}',
  // claude_2's chalkboard: white chalk, yellow from half, red from 80%; a spent window's frame blinks.
  '.qdim{opacity:.72}.qf{fill:none;stroke:#f2f0e8;stroke-width:1.3;opacity:.9}.qo{fill:#f2f0e8;opacity:.12}',
  '.qc0{fill:#f2f0e8;opacity:.9}.qc1{fill:#f2d66b}.qc2{fill:#f28a7a}',
  '.qy{fill:none;stroke:#f2d66b;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}',
  '.qr{fill:none;stroke:#f28a7a;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}',
  '.qa{fill:none;stroke:#f28a7a;stroke-width:2}@keyframes qb{0%{opacity:1}50%{opacity:.25}}.qblink{animation:qb 1s step-end infinite}',
].join('') + fitRules()

// ---------------------------------------------------------------- shapes

type Point = readonly [number, number]
export type Shades = readonly [string, string, string, string]

const TREE: Shades = ['t0', 't1', 't2', 't3']
const FAR: Shades = ['d0', 'd1', 'd2', 'd3']
const CLOUD: Shades = ['k0', 'k1', 'k2', 'k3']

const at = ([x, y]: Point): string => `${Math.round(x)} ${Math.round(y)}`

/**
 * A low-poly ball: an outer ring of facets and an inner ring nearer the light,
 * each facet shaded by how much it faces the upper left. `bias` darkens (below 0)
 * or lightens a ball, for one behind another.
 */
export function facetBall(cx: number, cy: number, rx: number, ry: number, seed: number, shades: Shades, bias = 0, detail = true): string {
  const rand = seeded(seed)
  const n = detail ? 12 : 8
  const outer: Point[] = []

  for (let i = 0; i < n; i++) {
    const angle = (i / n) * Math.PI * 2 + (rand() - 0.5) * 0.25
    const reach = 0.9 + rand() * 0.14
    outer.push([cx + Math.cos(angle) * rx * reach, cy + Math.sin(angle) * ry * reach])
  }
  const facet = (a: Point, b: Point, c: Point, lift: number): string => {
    const mx = (a[0] + b[0] + c[0]) / 3
    const my = (a[1] + b[1] + c[1]) / 3
    const light = ((mx - cx) / rx) * -0.6 + ((my - cy) / ry) * -0.8 + lift + bias + (rand() - 0.5) * 0.2
    const shade = light > 0.55 ? shades[0] : light > 0.15 ? shades[1] : light > -0.3 ? shades[2] : shades[3]

    return `<path class="${shade}" d="M${at(a)}L${at(b)}L${at(c)}Z"/>`
  }
  let s = `<path class="${shades[2]}" d="M${outer.map(at).join('L')}Z"/>`

  if (!detail) {
    const hub: Point = [cx - rx * 0.15, cy - ry * 0.2]
    outer.forEach((point, i) => {
      s += facet(hub, point, outer[(i + 1) % n] ?? point, 0.25)
    })

    return s
  }
  const ix = cx - rx * 0.14
  const iy = cy - ry * 0.18
  const inner: Point[] = []

  for (let j = 0; j < 6; j++) {
    const angle = (j / 6) * Math.PI * 2 + Math.PI / 6
    inner.push([ix + Math.cos(angle) * rx * 0.52, iy + Math.sin(angle) * ry * 0.5])
  }
  for (let j = 0; j < 6; j++) {
    const o0 = outer[2 * j] ?? [cx, cy]
    const o1 = outer[2 * j + 1] ?? [cx, cy]
    const o2 = outer[(2 * j + 2) % n] ?? [cx, cy]
    const i0 = inner[j] ?? [cx, cy]
    const i1 = inner[(j + 1) % 6] ?? [cx, cy]
    s += facet(i0, o0, o1, 0) + facet(i0, o1, o2, 0) + facet(i0, o2, i1, 0.3)
  }
  const hub: Point = [ix - rx * 0.04, iy - ry * 0.05]
  for (let j = 0; j < 6; j++) {
    s += facet(hub, inner[j] ?? hub, inner[(j + 1) % 6] ?? hub, 0.55)
  }

  return s
}

// Three pebble shapes, each a body, a light top facet and a dark underside, in a 20 by 20 box.
const PEBBLES = [
  ['M-10 0L-7-7L-1-10L6-8L10-1L8 6L1 10L-6 8Z', 'M-7-7L-1-10L6-8L2-2L-4-1Z', 'M10-1L8 6L1 10L-6 8L-2 4L4 2Z'],
  ['M-10-1L-6-8L2-10L8-6L10 1L6 8L-2 10L-8 6Z', 'M-6-8L2-10L8-6L3-1L-3-2Z', 'M10 1L6 8L-2 10L-8 6L-3 3L4 3Z'],
  ['M-9-3L-4-9L4-9L9-4L10 3L5 9L-3 10L-9 5Z', 'M-4-9L4-9L9-4L2-1L-5-3Z', 'M10 3L5 9L-3 10L-9 5L-3 3L4 2Z'],
] as const

function pebble(x: number, y: number, size: number, angle: number, rand: () => number): string {
  const tone = Math.floor(rand() * 4)
  const [body, top, under] = PEBBLES[Math.floor(rand() * PEBBLES.length)] ?? PEBBLES[0]

  return (
    `<g transform="translate(${r(x)} ${r(y)}) rotate(${Math.round(angle)}) scale(${r(size)} ${r(size * 0.62)})">` +
    `<path class="p${tone}" d="${body}"/><path class="p${tone}l" d="${top}"/><path class="p${tone}d" d="${under}"/></g>`
  )
}

function tree(x: number, ground: number, height: number, radius: number, seed: number, swayClass: string): string {
  const top = ground - height
  const w = Math.max(6, radius * 0.09)
  const trunk =
    `<path class="trunk" d="M${r(x - w)} ${ground}L${r(x - w * 0.6)} ${r(top + radius * 0.55)}L${r(x - w * 2.6)} ${r(top + radius * 0.2)}` +
    `L${r(x - w * 2)} ${r(top + radius * 0.12)}L${r(x - w * 0.2)} ${r(top + radius * 0.4)}L${r(x + w * 0.3)} ${r(top)}` +
    `L${r(x + w * 0.8)} ${r(top + radius * 0.35)}L${r(x + w * 2.4)} ${r(top + radius * 0.15)}L${r(x + w * 2.8)} ${r(top + radius * 0.24)}` +
    `L${r(x + w * 0.7)} ${r(top + radius * 0.58)}L${r(x + w)} ${ground}Z"/>` +
    `<path class="trunkd" d="M${r(x + w * 0.15)} ${ground}L${r(x + w * 0.3)} ${r(top + radius * 0.6)}L${r(x + w * 0.7)} ${r(top + radius * 0.58)}L${r(x + w)} ${ground}Z"/>`
  const crown =
    facetBall(x - radius * 0.55, top + radius * 0.32, radius * 0.66, radius * 0.6, seed + 1, TREE, -0.25) +
    facetBall(x + radius * 0.52, top + radius * 0.28, radius * 0.62, radius * 0.58, seed + 2, TREE, -0.2) +
    facetBall(x, top, radius, radius * 0.92, seed, TREE)

  return `${trunk}<g class="sway ${swayClass}">${crown}</g>`
}

function bush(x: number, y: number, rx: number, seed: number): string {
  return facetBall(x, y, rx, rx * 0.78, seed, TREE, -0.05)
}

function slab(x: number, y: number, w: number): string {
  const h = w * 0.34
  const ring = (dx: number, dy: number): string =>
    [[-1, 0], [-0.7, -0.75], [0, -1], [0.7, -0.75], [1, 0], [0.7, 0.75], [0, 1], [-0.7, 0.75]]
      .map(([a, b]) => at([x + (a ?? 0) * w + dx, y + (b ?? 0) * h + dy]))
      .join('L')

  return `<path class="stpd" d="M${ring(0, 4)}Z"/><path class="stp" d="M${ring(0, 0)}Z"/>`
}

// ---------------------------------------------------------------- landscape

function sky(): string {
  const clouds = [
    [250, 140, 1.1, ''],
    [790, 92, 0.8, 'c2'],
    [1330, 168, 1, 'c3'],
  ] as const
  let day = '<circle cx="1180" cy="420" r="380" fill="url(#sg)"/>'

  clouds.forEach(([x, y, k, variant], i) => {
    day +=
      `<g class="cloud ${variant}">` +
      facetBall(x - 42 * k, y + 6 * k, 38 * k, 20 * k, 300 + i, CLOUD, 0.1, false) +
      facetBall(x + 44 * k, y + 4 * k, 40 * k, 21 * k, 310 + i, CLOUD, 0.1, false) +
      facetBall(x, y - 6 * k, 56 * k, 30 * k, 320 + i, CLOUD, 0.2, false) +
      '</g>'
  })
  const rand = seeded(1952)
  let night = '<rect x="-200" y="120" width="2000" height="150" fill="url(#mw)" transform="rotate(-10 800 200)"/>'

  for (let i = 0; i < 70; i++) {
    const twinkle = i % 7 === 0 ? ' tw' : i % 11 === 0 ? ' tw tw2' : ''
    night += `<circle class="star${twinkle}" cx="${Math.round(rand() * W)}" cy="${Math.round(rand() * 470)}" r="${r(0.6 + rand() * 1.3)}"/>`
  }

  return `<rect class="sky" width="${W}" height="${H}"/><g class="day">${day}</g><g class="night">${night}</g>`
}

function mountains(): string {
  let s = ''

  for (const [x, peak, half] of [[150, 432, 260], [620, 412, 300], [990, 452, 240], [1380, 402, 320]] as const) {
    const base = 566
    s +=
      `<path class="m1" d="M${x - half} ${base}L${x} ${peak}L${x + half} ${base}Z"/>` +
      `<path class="m0" d="M${x} ${peak}L${Math.round(x - half * 0.36)} ${Math.round(peak + (base - peak) * 0.45)}L${Math.round(x - half * 0.05)} ${base}Z"/>` +
      `<path class="m2" d="M${x} ${peak}L${Math.round(x + half * 0.42)} ${Math.round(peak + (base - peak) * 0.38)}L${Math.round(x + half * 0.12)} ${base}Z"/>`
  }

  return `${s}<rect y="430" width="${W}" height="140" fill="url(#hz)"/>`
}

// Rolling hills with far trees, cypresses and the village with its bell tower.
function hills(): string {
  let s = `<path class="h0" d="M0 572C200 540 420 556 640 546C860 536 1060 562 1260 548C1420 538 1520 552 ${W} 546V${H}H0Z"/>`
  s += '<path class="hl" d="M0 572C200 540 420 556 640 546L560 590L120 600Z"/><path class="hd" d="M1260 548C1420 538 1520 552 1600 546L1600 600L1300 590Z"/>'

  const village =
    '<rect class="vil" x="902" y="508" width="12" height="44"/><path class="vroof" d="M900 508L908 494L916 508Z"/><rect class="vild" x="909" y="508" width="5" height="44"/>' +
    '<rect class="vil" x="868" y="532" width="28" height="20"/><path class="vroof" d="M865 532L882 522L899 532Z"/>' +
    '<rect class="vil" x="920" y="536" width="32" height="18"/><path class="vroof" d="M917 536L936 526L955 536Z"/>' +
    '<rect class="vil" x="842" y="540" width="22" height="14"/><path class="vroof" d="M839 540L853 532L867 540Z"/>'
  s += village

  for (const [x, y] of [[90, 566], [700, 548], [1040, 556], [1120, 550], [1580, 548]] as const) {
    s += `<path class="cy" d="M${x} ${y - 34}Q${x + 7} ${y - 12} ${x} ${y}Q${x - 7} ${y - 12} ${x} ${y - 34}Z"/>`
  }
  s += `<path class="h1" d="M0 592C240 566 460 584 720 574C960 566 1180 590 1400 578C1500 572 1560 578 ${W} 574V${H}H0Z"/>`
  for (const [x, y, k, seed] of [[60, 584, 14, 501], [760, 572, 12, 502], [980, 570, 15, 503], [1210, 584, 13, 504], [1330, 580, 11, 505]] as const) {
    s += `<rect class="trunk" x="${x - 1.5}" y="${y - 2}" width="3" height="10"/>` + facetBall(x, y - k, k, k * 0.92, seed, FAR, 0, false)
  }
  s += `<path class="h2" d="M0 614C300 588 520 604 800 594C1080 584 1300 608 ${W} 596V${H}H0Z"/>`
  s += '<path class="hl" d="M300 588C420 590 520 604 800 594L700 630L320 632Z"/>'

  return s
}

function fence(): string {
  let s = `<rect class="rail" y="620" width="${W}" height="5"/><rect class="raild" y="624" width="${W}" height="1.6"/>`
  s += `<rect class="rail" y="636" width="${W}" height="5"/><rect class="raild" y="640" width="${W}" height="1.6"/>`

  for (let x = 6; x < W; x += 64) {
    s += `<rect class="post" x="${x}" y="612" width="8" height="42"/><path class="postl" d="M${x} 612L${x + 4} 606L${x + 8} 612Z"/>`
  }

  return s
}

// The lawn: darker patches, tufts of grass and the five thousand pebbles.
function lawn(): string {
  const rand = seeded(5000)
  let s = `<path class="lawn" d="M0 648C400 636 1200 636 ${W} 648V${H}H0Z"/>`

  for (let i = 0; i < 9; i++) {
    const x = rand() * W
    const y = 690 + rand() * 290
    const w = 80 + rand() * 120
    s += `<ellipse class="patch" cx="${Math.round(x)}" cy="${Math.round(y)}" rx="${Math.round(w)}" ry="${Math.round(w * 0.18)}"/>`
  }
  let tufts = ''
  for (let i = 0; i < 46; i++) {
    const x = Math.round(rand() * W)
    const y = Math.round(700 + rand() * 290)
    const k = 0.6 + ((y - 700) / 290) * 0.9
    tufts += `M${x - Math.round(5 * k)} ${y}L${x - Math.round(2 * k)} ${y - Math.round(9 * k)}M${x} ${y}L${x} ${y - Math.round(12 * k)}M${x + Math.round(5 * k)} ${y}L${x + Math.round(3 * k)} ${y - Math.round(8 * k)}`
  }
  s += `<path class="tuft" d="${tufts}"/>`
  for (let i = 0; i < 64; i++) {
    const y = 668 + rand() * 330
    const x = rand() * W
    const size = 1.6 + ((y - 668) / 330) * 5.5
    s += `<ellipse class="p${Math.floor(rand() * 4)}" cx="${Math.round(x)}" cy="${Math.round(y)}" rx="${r(size)}" ry="${r(size * 0.55)}"/>`
  }

  return s
}

// ---------------------------------------------------------------- the cottage

function windowAt(x: number): string {
  let s = `<rect class="shut" x="${x - 15}" y="562" width="13" height="46"/><rect class="shut" x="${x + 46}" y="562" width="13" height="46"/>`
  s += `<path class="slat" d="M${x - 13} 568H${x - 4}M${x - 13} 574H${x - 4}M${x - 13} 580H${x - 4}M${x - 13} 586H${x - 4}M${x - 13} 592H${x - 4}M${x - 13} 598H${x - 4}`
  s += `M${x + 48} 568H${x + 57}M${x + 48} 574H${x + 57}M${x + 48} 580H${x + 57}M${x + 48} 586H${x + 57}M${x + 48} 592H${x + 57}M${x + 48} 598H${x + 57}"/>`
  s += `<rect class="wframe" x="${x - 2}" y="562" width="48" height="46"/><rect class="win" x="${x + 2}" y="566" width="40" height="38"/>`
  s += `<path class="winl" d="M${x + 4} 568H${x + 18}L${x + 4} 584Z"/><path class="mull" d="M${x + 22} 566V604M${x + 2} 585H${x + 42}"/>`
  s += `<rect class="sill" x="${x - 6}" y="607" width="56" height="5"/><rect class="box" x="${x - 3}" y="612" width="50" height="9"/>`
  const colors = ['fl2', 'fl3', 'fl1', 'flw', 'fl2', 'fl1', 'fl3']
  colors.forEach((color, i) => {
    s += `<circle class="iv1" cx="${x + 1 + i * 7}" cy="612" r="3.6"/><circle class="${color}" cx="${x + 2 + i * 7}" cy="609" r="2.8"/>`
  })
  s += `<path class="iv0" d="M${x + 4} 620Q${x + 2} 630 ${x + 6} 634Q${x + 7} 626 ${x + 4} 620ZM${x + 38} 620Q${x + 41} 629 ${x + 37} 632Q${x + 35} 626 ${x + 38} 620Z"/>`

  return s
}

function cottage(): string {
  let s = ''
  // Chimney, walls, eave shadow and plinth.
  s += '<rect class="chim" x="538" y="420" width="22" height="44"/><rect class="chimd" x="552" y="420" width="8" height="44"/><rect class="chimd" x="534" y="414" width="30" height="7"/>'
  s += '<rect class="wall" x="340" y="524" width="262" height="124"/><rect class="walls" x="590" y="524" width="12" height="124"/>'
  s += '<rect class="eave" x="340" y="528" width="262" height="12"/>'
  s += '<rect class="plinth" x="338" y="646" width="266" height="14"/><rect class="eave" x="338" y="646" width="266" height="2"/>'
  // The roof: tiles in rows, a ridge and a fascia.
  s += '<path class="roof" d="M318 528H624L592 446H350Z"/><path class="roofl" d="M350 446H470L440 528H318Z"/>'
  let tiles = ''
  for (let row = 0, y = 456; y < 526; row++, y += 10) {
    const t = (y - 446) / 82
    const left = Math.round(350 - 32 * t)
    const right = Math.round(592 + 32 * t)
    tiles += `M${left} ${y}H${right}`
    for (let x = left + (row % 2 === 0 ? 8 : 16); x < right; x += 16) {
      tiles += `M${x} ${y - 10}V${y}`
    }
  }
  s += `<path class="tile" d="${tiles}"/>`
  s += '<rect class="roofd" x="346" y="440" width="250" height="8" rx="2"/><path class="roofd" d="M316 526H626L624 536H318Z"/>'
  // Porch with its little roof, lamp and door.
  s += '<path class="roof" d="M440 562H520L512 544H448Z"/><path class="roofd" d="M440 560H520V566H440Z"/>'
  s += '<rect class="woodd" x="446" y="566" width="5" height="82"/><rect class="woodd" x="509" y="566" width="5" height="82"/>'
  s += '<rect class="wframe" x="456" y="574" width="48" height="74"/><rect class="door" x="460" y="578" width="40" height="70"/>'
  s += '<path class="plank" d="M470 580V646M480 580V646M490 580V646M462 600H498M462 628H498"/><circle class="metal" cx="494" cy="614" r="2.2"/>'
  s += '<rect class="lamp" x="520" y="572" width="8" height="13" rx="1"/><rect class="bulb" x="522" y="575" width="4" height="7"/><path class="lamp" d="M519 572H529L524 567Z"/>'
  // Pots beside the door.
  for (const x of [432, 528]) {
    s += `<path class="pot" d="M${x - 9} 636H${x + 9}L${x + 6} 650H${x - 6}Z"/><rect class="potd" x="${x - 10}" y="634" width="20" height="4"/>`
    s += facetBall(x, 626, 11, 10, x, TREE, 0, false)
  }
  s += windowAt(364) + windowAt(538)
  s += '<rect class="stpd" x="446" y="652" width="68" height="8"/><rect class="stp" x="448" y="648" width="64" height="6"/>'
  // Ivy up the right corner, two greens.
  const rand = seeded(9)
  for (let i = 0; i < 22; i++) {
    const y = 530 + i * 5.6
    const x = 597 + (rand() - 0.5) * 20
    s += `<path class="iv${i % 2}" d="M${r(x)} ${r(y - 5)}L${r(x + 5)} ${r(y)}L${r(x)} ${r(y + 4)}L${r(x - 5)} ${r(y)}Z"/>`
  }

  return s
}

// A raised bed of lupins, tulips and daisies, in front of the cottage.
function flowerBed(): string {
  let s = '<rect class="boxd" x="330" y="678" width="132" height="18"/><rect class="box" x="330" y="668" width="132" height="12"/>'
  s += '<path class="grain" d="M330 674H462M330 686H462M372 668V696M418 668V696"/><rect class="soil" x="334" y="664" width="124" height="6"/>'
  for (let i = 0; i < 11; i++) {
    const x = 340 + i * 11.4
    s += `<rect class="stem" x="${r(x - 0.8)}" y="638" width="1.6" height="28"/>`
    if (i % 3 === 0) {
      for (let k = 0; k < 6; k++) {
        s += `<circle class="${k % 2 === 0 ? 'fl1' : 'fl1l'}" cx="${r(x)}" cy="${r(640 + k * 4)}" r="${r(1.6 + k * 0.4)}"/>`
      }
    } else if (i % 3 === 1) {
      s += `<path class="fl2" d="M${r(x - 4.5)} 648Q${r(x - 5.5)} 639 ${r(x - 2)} 637L${r(x)} 641L${r(x + 2)} 637Q${r(x + 5.5)} 639 ${r(x + 4.5)} 648Z"/>`
      s += `<path class="fl2d" d="M${r(x)} 641L${r(x + 2)} 637Q${r(x + 5.5)} 639 ${r(x + 4.5)} 648H${r(x)}Z"/>`
    } else {
      s += `<circle class="flw" cx="${r(x)}" cy="652" r="4.2"/><circle class="fl3" cx="${r(x)}" cy="652" r="1.8"/>`
    }
  }

  return s
}

// The pond at the end of the stepping stones, and its rubber duck.
function pond(): string {
  const rand = seeded(64)
  let s = '<ellipse class="water" cx="450" cy="846" rx="94" ry="22"/><ellipse class="waterl" cx="436" cy="842" rx="56" ry="8"/>'

  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2
    s += pebble(450 + Math.cos(angle) * 98, 848 + Math.sin(angle) * 25, 0.55, rand() * 60 - 30, rand)
  }
  s +=
    '<g class="paddle"><ellipse class="duckd" cx="476" cy="842" rx="13" ry="3"/>' +
    '<path class="duck" d="M463 840Q462 830 470 830Q476 830 480 833Q484 828 489 832Q490 840 484 843H468Q464 843 463 840Z"/>' +
    '<circle class="duck" cx="483" cy="826" r="5.5"/><path class="beak" d="M487 826L494 827L487 829Z"/>' +
    '<circle class="ink" cx="485" cy="824.5" r="1"/><path class="duckd" d="M467 835Q472 831 478 835Q472 838 467 835Z"/></g>'

  return s
}

// ---------------------------------------------------------------- the search

// The heap where the search starts, with its rake and a glint of something.
function heap(): string {
  const rand = seeded(77)
  const cx = 1492
  const base = 884
  const height = 160
  const half = 150
  let s = `<ellipse class="shade" cx="${cx}" cy="${base + 10}" rx="${half + 24}" ry="22"/>`
  // The gaps between pebbles: a dark dome just inside their outline.
  s += `<path class="heapd" d="M${cx - half + 4} ${base + 4}A${half - 4} ${height - 14} 0 0 1 ${cx + half - 4} ${base + 4}Z"/>`

  for (let y = base - height + 12; y <= base; y += 13) {
    const width = half * Math.sqrt(Math.max(0, 1 - ((base - y) / height) ** 2))
    const count = Math.max(1, Math.floor((2 * width) / 22))
    for (let i = 0; i < count; i++) {
      const x = cx - width + ((i + 0.5) * 2 * width) / count + (rand() - 0.5) * 10
      s += pebble(x, y + (rand() - 0.5) * 6, 0.9 + rand() * 0.45, (rand() - 0.5) * 140, rand)
    }
  }
  // The rake, leaning on the heap.
  s += '<path class="wood" d="M1536 700L1542 698L1586 904L1580 906Z"/><path class="woodd" d="M1540 699L1542 698L1586 904L1584 905Z"/>'
  s += '<rect class="metal" x="1550" y="900" width="70" height="7" rx="2"/><rect class="iron" x="1576" y="894" width="12" height="8" rx="1"/>'
  s += '<path class="tine" d="M1555 907V921M1565 907V921M1575 907V921M1585 907V921M1595 907V921M1605 907V921M1615 907V921"/>'
  // Something shines in there.
  s += '<path class="spark glint" d="M1454 774L1458 786L1470 790L1458 794L1454 806L1450 794L1438 790L1450 786Z"/>'

  return s
}

// The pile of pebbles already checked, in rows from the ground up: the session's
// record. It sits right of the conversation and above the message box.
const PILE_X = 1265
const PILE_BASE = 905
const PILE_ROWS = 9

/** How many pebbles the checked pile can show. */
export const PILE_SIZE = (PILE_ROWS * (PILE_ROWS + 1)) / 2

function checkedPile(count: number, fresh: boolean): string {
  const rand = seeded(31)
  let s = count > 0 ? `<ellipse class="shade" cx="${PILE_X}" cy="${PILE_BASE + 6}" rx="${Math.min(70, 18 + count * 2)}" ry="9"/>` : ''
  let placed = 0

  for (let row = 0; row < PILE_ROWS && placed < count; row++) {
    const slots = PILE_ROWS - row
    for (let i = 0; i < slots && placed < count; i++) {
      const x = PILE_X - ((slots - 1) * 12) / 2 + i * 12 + (rand() - 0.5) * 4
      const y = PILE_BASE - row * 8.5 + (rand() - 0.5) * 2
      const stone = pebble(x, y, 0.75, (rand() - 0.5) * 50, rand)
      placed++
      s += fresh && placed === count ? `<g class="drop">${stone}</g>` : stone
    }
  }

  return s
}

function findIcon(find: Find): string {
  switch (find) {
    case 'penny':
      return '<ellipse class="copper" cx="0" cy="-4" rx="8" ry="4.5"/><ellipse class="copperl" cx="0" cy="-5" rx="5.5" ry="2.8"/><ellipse class="copper" cx="-1" cy="-5.5" rx="2.4" ry="1.2"/>'
    case 'snail':
      return (
        '<path class="slug" d="M-13 0Q-14-4-9-5H8Q13-4 12 0Z"/><path class="line" d="M-10-4L-13-11M-8-4L-9-11"/>' +
        '<circle class="shell" cx="2" cy="-10" r="7.5"/><path class="line" d="M2-10a2 2 0 1 1 2 2a4 4 0 1 1 -4 -4a5.5 5.5 0 1 1 5.5 5.5"/>'
      )
    case 'woodlouse':
      return (
        '<ellipse class="louse" cx="0" cy="-5" rx="10" ry="5.5"/>' +
        '<path class="lousel" d="M-5-10V0M-1-10.5V0.5M3-10.5V0.5M7-9V-1M-10-7L-14-11M-10-5L-15-7"/>'
      )
    case 'fossil':
      return '<ellipse class="stone" cx="0" cy="-6" rx="12" ry="7.5"/><path class="fossil" d="M0-6a1.5 1.5 0 1 1 1.5 1.5a3 3 0 1 1 -3 -3a4.5 4.5 0 1 1 4.5 4.5M-7-7L-9-9M-5-11L-6-13M1-13L1-15"/>'
    case 'key':
      return (
        '<circle class="goldr" cx="-7" cy="-7" r="4.5"/><rect class="gold" x="-3" y="-8.5" width="15" height="3" rx="1"/>' +
        '<rect class="gold" x="7" y="-6" width="2.2" height="4"/><rect class="gold" x="10" y="-6" width="2.2" height="5"/>' +
        '<path class="spark glint" d="M10-22L12-17L17-15L12-13L10-8L8-13L3-15L8-17Z"/>'
      )
  }
}

// Grandpa's bench, where the finds go, and a slate that counts the pebbles in chalk.
function bench(turnsDone: number, calls: number, fresh: boolean): string {
  let s =
    '<rect class="iron" x="1170" y="630" width="7" height="72"/><rect class="iron" x="1373" y="630" width="7" height="72"/>' +
    '<rect class="wood" x="1166" y="634" width="218" height="7" rx="2"/><rect class="wood" x="1166" y="644" width="218" height="7" rx="2"/><rect class="wood" x="1166" y="654" width="218" height="6" rx="2"/>' +
    '<rect class="woodd" x="1166" y="639" width="218" height="2"/><rect class="woodd" x="1166" y="649" width="218" height="2"/>' +
    '<rect class="wood" x="1160" y="664" width="230" height="6" rx="2"/><rect class="wood" x="1160" y="671" width="230" height="6" rx="2"/><rect class="woodd" x="1160" y="676" width="230" height="2"/>' +
    '<path class="iron" d="M1162 660H1186V664H1162ZM1364 660H1388V664H1364Z"/>' +
    '<rect class="iron" x="1176" y="676" width="6" height="26"/><rect class="iron" x="1368" y="676" width="6" height="26"/>'
  const first = Math.max(1, turnsDone - FINDS_SHOWN + 1)

  for (let turn = first; turn <= turnsDone; turn++) {
    const icon = findIcon(findOf(turn))
    const drawn = fresh && turn === turnsDone ? `<g class="pop">${icon}</g>` : icon
    s += `<g transform="translate(${1192 + (turn - first) * 35} 664) scale(1.35)">${drawn}</g>`
  }

  const count = String(Math.min(calls, 99999))
  const size = Math.min(16, (48 * 14) / (13 * count.length - 3))
  s +=
    '<g transform="rotate(-5 1420 690)"><rect class="woodd" x="1392" y="660" width="60" height="44" rx="3"/>' +
    '<rect class="slate" x="1396" y="664" width="52" height="36" rx="2"/>' +
    `<g class="chalk">${letters(count, 1422 - rowWidth(count.length, size, 0.3) / 2, 682 - size / 2, size, false, 0.3)}</g></g>`

  return s
}

// claude_2's limits, chalked on a board staked in front of the fence, above
// Grandpa's bench and clear of the pebble piles.
const BOARD = { x: 1160, y: 498, w: 230, h: 122 }

const BOARD_GAUGE: GaugeLook = {
  x: BOARD.x + 16,
  y: BOARD.y + 14,
  right: BOARD.x + BOARD.w - 16,
  barX: BOARD.x + 46,
  barW: 112,
  barH: 13,
  titleSize: 10,
  nameSize: 9,
  smallSize: 6.5,
  readAtDy: 3,
  firstRowDy: 20,
  rowGap: 33,
  nameDy: 2,
  resetDy: 17,
  write: strokeWrite(0.3),
  measure: strokeMeasure(0.3),
  classes: {
    title: 'chalk',
    readAt: 'chalk qdim',
    name: 'chalk',
    reset: 'chalk qdim',
    frame: 'qf',
    alarm: 'qa qblink',
    off: 'qo',
    bars: ['qc0', 'qc1', 'qc2'],
    shares: ['chalk', 'qy', 'qr'],
  },
}

/** The chalkboard, on two stakes the bench stands in front of. */
function quotaBoard(gauge: Claude2Gauge): string {
  const { x, y, w, h } = BOARD

  return (
    `<rect class="woodd" x="${x + 20}" y="${y + h - 20}" width="7" height="${700 - (y + h - 20)}"/>` +
    `<rect class="woodd" x="${x + w - 27}" y="${y + h - 20}" width="7" height="${700 - (y + h - 20)}"/>` +
    `<rect class="woodd" x="${x}" y="${y}" width="${w}" height="${h}" rx="3"/>` +
    `<rect class="slate" x="${x + 6}" y="${y + 6}" width="${w - 12}" height="${h - 12}" rx="2"/>` +
    claude2Gauge(gauge, BOARD_GAUGE)
  )
}

function gnome(x: number, y: number): string {
  return (
    `<g transform="translate(${x} ${y})">` +
    '<ellipse class="gboot" cx="-4" cy="-1" rx="4.5" ry="2.2"/><ellipse class="gboot" cx="4" cy="-1" rx="4.5" ry="2.2"/>' +
    '<path class="gbody" d="M-9-2Q-9-14-6-19H6Q9-14 9-2Z"/><path class="gbodyd" d="M2-19H6Q9-14 9-2H3Z"/>' +
    '<rect class="gbelt" x="-8.6" y="-9" width="17.2" height="2.4"/>' +
    '<ellipse class="gbody" cx="-8.5" cy="-12" rx="2.6" ry="4.5" transform="rotate(20 -8.5 -12)"/><circle class="gface" cx="-9.6" cy="-7.6" r="2"/>' +
    '<circle class="gface" cx="0" cy="-22" r="5.2"/>' +
    '<path class="gbeard" d="M-5.5-22Q-6-10 0-6Q6-10 5.5-22Q2-18 0-19Q-2-18-5.5-22Z"/><path class="gbeardd" d="M0-19Q2-18 5.5-22Q6-10 0-6Z"/>' +
    '<circle class="gnose" cx="0" cy="-21" r="1.8"/>' +
    '<path class="ghat" d="M-7-24L1-45L7-24Q0-26-7-24Z"/><path class="ghatd" d="M1-45L7-24Q4-25 2-25Z"/>' +
    '</g>'
  )
}

const GNOME_SPOTS: readonly (readonly [number, number])[] = [
  [432, 716], [1150, 702], [600, 664], [1395, 716], [1470, 668],
]

function drone(): string {
  return (
    '<g class="bob"><path class="iron" d="M1262 193H1318V196H1262Z"/>' +
    '<ellipse class="rotor" cx="1258" cy="189" rx="17" ry="3.2"/><ellipse class="rotor" cx="1322" cy="189" rx="17" ry="3.2"/>' +
    '<rect class="droned" x="1256" y="186" width="4" height="7"/><rect class="droned" x="1320" y="186" width="4" height="7"/>' +
    '<path class="drone" d="M1276 194Q1276 186 1290 186Q1304 186 1304 194V199Q1304 203 1290 203Q1276 203 1276 199Z"/>' +
    '<path class="droned" d="M1276 197H1304V199Q1304 203 1290 203Q1276 203 1276 199Z"/><circle class="led" cx="1290" cy="191" r="1.8"/>' +
    '<path class="twine" d="M1286 203L1282 218M1294 203L1298 218"/><rect class="kraft" x="1277" y="217" width="26" height="21" rx="1"/>' +
    '<path class="twine" d="M1290 217V238M1277 227H1303"/></g>'
  )
}

function kite(): string {
  return (
    '<g class="flutter"><path class="kite" d="M1432 350L1455 382L1432 418L1409 382Z"/><path class="kited" d="M1432 350L1455 382H1432Z"/><path class="kitey" d="M1432 382H1409L1432 418Z"/>' +
    '<path class="stick" d="M1432 350V418M1409 382H1455"/><path class="tail" style="fill:none;stroke:#6b5a45;stroke-width:1.2" d="M1432 418Q1424 434 1436 448Q1446 462 1434 476"/>' +
    '<path class="kite" d="M1426 438L1432 434L1430 442ZM1438 456L1444 452L1442 460Z"/></g>'
  )
}

const FIREFLIES: readonly (readonly [number, number, string])[] = [
  [360, 612, ''], [418, 702, 'f2'], [612, 640, 'f3'], [560, 790, ''], [1204, 618, 'f2'],
  [1262, 742, 'f3'], [1384, 640, ''], [1540, 702, 'f2'], [1452, 560, 'f3'], [330, 760, ''],
]

/** The garden, drawn from the session's progress. */
export function gardenScene(progress: SessionProgress): string {
  const inTurn = progress.turnCalls.length > 0
  const shown = Math.max(0, Math.min(GNOMES, progress.clicks))
  const gnomes = GNOME_SPOTS.slice(0, shown).map(([x, y], i) => (i === shown - 1 ? `<g class="pop">${gnome(x, y)}</g>` : gnome(x, y)))
  const onLeft = (i: number): boolean => (GNOME_SPOTS[i]?.[0] ?? 0) < W / 2
  const fireflies = (left: boolean): string =>
    FIREFLIES.filter(([x]) => left === x < W / 2)
      .map(([x, y, variant]) => `<circle class="ff ${variant}" cx="${x}" cy="${y}" r="2.4"/>`)
      .join('')

  const defs =
    '<defs>' +
    '<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="s1"/><stop offset=".42" class="s2"/><stop offset=".62" class="s3"/></linearGradient>' +
    '<linearGradient id="lawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="l1"/><stop offset="1" class="l2"/></linearGradient>' +
    '<radialGradient id="sg"><stop offset="0" class="sg1"/><stop offset="1" class="sg2"/></radialGradient>' +
    '<linearGradient id="hz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="hz1"/><stop offset="1" class="hz2"/></linearGradient>' +
    '<radialGradient id="pg"><stop offset="0" class="pg1"/><stop offset=".4" class="pg2"/><stop offset="1" class="pg3"/></radialGradient>' +
    '<linearGradient id="mw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="mw2"/><stop offset=".5" class="mw1"/><stop offset="1" class="mw2"/></linearGradient>' +
    '</defs>'

  const base = sky() + mountains() + hills() + fence() + lawn() + bush(735, 662, 24, 61) + bush(1060, 660, 22, 62)

  const leftBottom =
    '<g class="LB">' +
    tree(272, 656, 196, 78, 41, '') +
    '<circle class="night" cx="524" cy="584" r="150" fill="url(#pg)"/>' +
    cottage() +
    bush(312, 652, 26, 12) +
    flowerBed() +
    slab(486, 704, 24) + slab(500, 742, 28) + slab(514, 786, 32) +
    pond() +
    gnomes.filter((_, i) => onLeft(i)).join('') +
    `<g class="night">${fireflies(true)}</g>` +
    '</g>'

  const rightTop = `<g class="RT">${drone()}</g>`

  const rightBottom =
    '<g class="RB">' +
    tree(1505, 668, 252, 108, 87, 'sway2') +
    kite() +
    bush(1428, 650, 30, 13) +
    '<g class="night"><circle class="eye" cx="1420" cy="646" r="2"/><circle class="eye" cx="1430" cy="646" r="2"/></g>' +
    (progress.claude2 === undefined || progress.claude2 === null ? '' : quotaBoard(progress.claude2)) +
    bench(progress.turnsDone, progress.calls, !inTurn && progress.turnsDone > 0) +
    heap() +
    checkedPile(Math.min(progress.calls, PILE_SIZE), inTurn && progress.calls <= PILE_SIZE) +
    gnomes.filter((_, i) => !onLeft(i)).join('') +
    `<g class="night">${fireflies(false)}</g>` +
    '</g>'

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">` +
    `<style>${CSS}</style>` +
    defs + base + leftBottom + rightTop + rightBottom +
    '</svg>'
  )
}
