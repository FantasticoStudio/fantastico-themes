// Scratcher Simulator, by Fantastico Studio: a scratch-card roguelike set in
// the back room of an Italian bar. You can't pay your tab, so the barista points
// you to the machine. Fictional tickets, fictional money: no real-money play.

import type { ThemeColors, ThemeMessageRule, ThemeSetArgs, ThemeSound, ThemeStyle } from 'claude-code'

import { makeColors } from './make-colors.js'
import type { Theme } from './scene-kit'
import { CHARMS, barScene } from './scratcher-scene'

export { CHARMS, CELLS, TICKETS, barScene } from './scratcher-scene'

export const SCRATCHER = 'scratcher'

// ---------------------------------------------------------------- colors

const palette = makeColors({
  label: 'Scratcher Simulator',
  roles: { accent: '#d9661a', danger: '#c8302b', success: '#3f8a4a', warning: '#c98a1a', pro: '#c8487a' },
  light: {
    gray: {
      anchors: {
        'surface-0': '#efe4d4',
        'surface-1': '#f4ebde',
        'surface-2': '#f9f3e9',
        'text-primary': '#2a1d16',
        'text-secondary': '#4d3a2e',
        'text-muted': '#6e5a4a',
      },
    },
  },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#1a1210',
        'surface-1': '#221815',
        'surface-2': '#2a1f1b',
        'surface-3': '#322520',
        'text-primary': '#f3eae0',
        'text-secondary': '#d2c3b4',
        'text-muted': '#a8978a',
      },
    },
  },
})

// Claude's replies in the game's black description box; the person's messages
// on the machine's receipt paper. The same in both modes, as in the game.
const colors: ThemeColors = {
  ...palette.theme,
  inputs: {
    ...palette.theme.inputs,
    light: {
      ...palette.theme.inputs?.light,
      'bg-assistant-message': '#100d12',
      'text-assistant-message': '#f3efe6',
      'bg-user-message': '#f6f3ea',
      'text-user-message': '#1c1a17',
    },
    dark: {
      ...palette.theme.inputs?.dark,
      'bg-assistant-message': '#100d12',
      'text-assistant-message': '#f3efe6',
      'bg-user-message': '#e9e5da',
      'text-user-message': '#1c1a17',
    },
  },
}

// ---------------------------------------------------------------- style

// The description box: black, a thin grey edge and an orange rule on top.
const box: ThemeMessageRule = {
  backgroundColor: 'bg-assistant-message',
  color: 'text-assistant-message',
  paddingX: 18,
  paddingTop: 20,
  paddingBottom: 16,
  fill: {
    vector: {
      viewBox: 64,
      slice: [12, 8, 8, 8],
      paths: [
        { d: 'M0 0H64V64H0Z', color: 'bg-assistant-message' },
        { d: 'M1 1H63V63H1Z', strokeWidth: 1, color: '#4a4550' },
        { d: 'M6 5H58V7H6Z', color: '#ff9a1a' },
      ],
    },
  },
}

// The receipt: thermal paper, a dotted edge, the printer's type.
const receipt: ThemeMessageRule = {
  backgroundColor: 'bg-user-message',
  color: 'text-user-message',
  fontFamily: ['mono'],
  fontSize: 14,
  lineHeight: 21,
  radius: 0,
  paddingX: 14,
  paddingY: 10,
  borderColor: '#b9b2a2',
  borderWidth: 1,
  shadow: { x: 0, y: 2, blur: 5, color: '#0004' },
}

const style: ThemeStyle = {
  Text: { fontFamily: ['sans'], fontSize: 15, lineHeight: 24 },
  Heading: { fontFamily: ['sans'], fontWeight: 'bold', letterSpacing: 1.5 },
  UserMessage: [
    { ...receipt, rotate: -0.3 },
    { ...receipt, rotate: 0.3 },
  ],
  AssistantMessage: box,
  ToolUse: {
    color: '#ff9a1a',
    backgroundColor: '#100d12',
    fontFamily: ['mono'],
    borderColor: '#ff9a1a',
    borderWidth: 2,
    radius: 0,
    paddingX: 10,
    paddingY: 3,
  },
}

// ---------------------------------------------------------------- sound

// The back room: the bar's murmur through the curtain, a cup now and then, the
// espresso machine far off. Cues: a coin scratching for each tool call, the
// receipt and a little win at the end of a turn.
const sound: ThemeSound = {
  ambience: {
    layers: [
      { wave: 'brown', drone: true, gain: 0.1, filter: { type: 'lowpass', hz: 450 }, tremolo: { hz: 0.3, depth: 0.3 } },
      { wave: 'bell', notes: ['A6', 'C7', 'E7'], scatter: 0.05, gain: 0.03, release: 0.25 },
      { wave: 'white', scatter: 0.02, gain: 0.03, attack: 0.3, release: 1.5, filter: { type: 'bandpass', hz: 3000 } },
    ],
    reverb: 0.25,
  },
  cues: {
    send: { layers: [{ wave: 'bell', notes: ['E6'], gain: 0.1, release: 0.3 }, { wave: 'crackle', gain: 0.08, release: 0.06, filter: { type: 'highpass', hz: 2500 } }] },
    tool: { layers: [{ wave: 'white', gain: 0.07, attack: 0.01, release: 0.12, filter: { type: 'bandpass', hz: 2600, to: 4200 } }] },
    done: {
      layers: [
        { wave: 'square', notes: ['C5', 'E5', 'G5', 'C6'], step: 0.06, gain: 0.05, release: 0.1 },
        { wave: 'crackle', gain: 0.06, release: 0.5, filter: { type: 'bandpass', hz: 1800 } },
      ],
    },
    compact: { layers: [{ wave: 'pink', gain: 0.08, attack: 0.05, release: 0.4, filter: { type: 'highpass', hz: 1500 } }] },
    ask: { layers: [{ wave: 'bell', notes: ['G5', 'G5'], step: 0.18, gain: 0.1, release: 0.3 }] },
    error: { layers: [{ wave: 'square', notes: ['D3', 'C3'], step: 0.2, gain: 0.06, release: 0.25 }] },
    click: { layers: [{ wave: 'bell', notes: ['C6', 'D6', 'E6', 'G6', 'A6'], gain: 0.08, release: 0.2 }] },
  },
}

/** The whole look; `full` false leaves out style and sound. */
export function scratcherLook(full: boolean): ThemeSetArgs {
  const base: ThemeSetArgs = { colors, backdrop: { scene: SCRATCHER } }

  return full ? { ...base, style, sound } : base
}

/** Scratcher Simulator, as the mod lists it. */
export const scratcher: Theme = {
  id: SCRATCHER,
  title: 'Scratcher Simulator',
  look: scratcherLook,
  scene: barScene,
  alt: "An Italian bar: bottles on the shelf, a scratch card pinned to the wall, and the green scratch-card machine through the bead curtain, and claude_2's usage on an LED board where its runs left a reading",
  still: { turnCalls: [...'ABCDE'], prints: [], calls: 36, turnsDone: 5, clicks: 3, turnCount: 5, busy: false },
  clickLimit: CHARMS.length,
  clickDone: 'Five lucky charms. Now scratch with the coin.',
  problems: palette.problems,
  blurb: 'the back room: a cell scratched for every tool call, a receipt line for every finished turn, a lucky charm for every click',
}
