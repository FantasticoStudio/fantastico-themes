// Black Paradox, by Fantastico Studio: a roguelite shoot 'em up in pixel art,
// with a synthwave soundtrack. You are the bounty hunter Black Paradox, flying
// a gullwing car through space against the Hellraisers and their seven
// lieutenants. Dark only, as space is.

import type { ThemeColors, ThemeMessageRule, ThemeSetArgs, ThemeSound, ThemeStyle } from 'claude-code'

import { CHIPS, spaceScene } from './black-paradox-scene'
import { makeColors } from './make-colors.js'
import type { Theme } from './scene-kit'

export { CHIPS, LIEUTENANTS, WAVE, spaceScene } from './black-paradox-scene'

export const BLACK_PARADOX = 'black-paradox'

// ---------------------------------------------------------------- colors

const palette = makeColors({
  label: 'Black Paradox',
  only: 'dark',
  roles: { accent: '#2ad4f0', danger: '#ff3d5e', success: '#a6ff3a', warning: '#ffcf3a', pro: '#ff3dcf' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#120a2a',
        'surface-1': '#1a1036',
        'surface-2': '#221542',
        'surface-3': '#2a1a4e',
        'text-primary': '#eef0ff',
        'text-secondary': '#c7c3e8',
        'text-muted': '#9a94c4',
      },
    },
  },
})

// Claude's replies on a dark panel with the menu's neon edge; the person's
// messages on the green screen of the garage's monitor.
const colors: ThemeColors = {
  ...palette.theme,
  inputs: {
    ...palette.theme.inputs,
    dark: {
      ...palette.theme.inputs?.dark,
      'bg-assistant-message': '#140b30',
      'text-assistant-message': '#eef0ff',
      'bg-user-message': '#13261a',
      'text-user-message': '#c4ff6a',
    },
  },
}

// ---------------------------------------------------------------- style

// The neon edge of the game's menu buttons: magenta, with a cyan line just off it.
const neon: ThemeMessageRule = {
  backgroundColor: 'bg-assistant-message',
  color: 'text-assistant-message',
  padding: 18,
  fill: {
    vector: {
      viewBox: 64,
      slice: 10,
      paths: [
        { d: 'M0 0H64V64H0Z', color: 'bg-assistant-message' },
        { d: 'M3 3H61V61H3Z', strokeWidth: 2, color: '#ff3dcf' },
        { d: 'M5 5.5H62.5V62.5H5Z', strokeWidth: 1, color: '#2ad4f0' },
      ],
    },
  },
}

// The garage monitor: a khaki frame around a dark green screen, lime text.
const monitor: ThemeMessageRule = {
  backgroundColor: 'bg-user-message',
  color: 'text-user-message',
  fontFamily: ['mono'],
  fontSize: 14,
  lineHeight: 21,
  radius: 6,
  paddingX: 14,
  paddingY: 9,
  borderColor: '#a3a57e',
  borderWidth: 3,
}

const style: ThemeStyle = {
  Text: { fontFamily: ['sans'], fontSize: 15, lineHeight: 24 },
  Heading: { fontFamily: ['sans'], fontWeight: 'bold', italic: true, letterSpacing: 1 },
  UserMessage: monitor,
  AssistantMessage: neon,
  ToolUse: {
    color: '#c4ff6a',
    backgroundColor: '#0d0820',
    fontFamily: ['mono'],
    borderColor: '#2ad4f0',
    borderWidth: 1,
    radius: 0,
    paddingX: 10,
    paddingY: 3,
  },
}

// ---------------------------------------------------------------- sound

// A synth pad that breathes, and a far arpeggio now and then. Cues are the
// game's: a laser for each tool call, a bounty jingle at the end of a turn.
const sound: ThemeSound = {
  ambience: {
    layers: [
      { wave: 'saw', notes: ['A2', 'E3', 'C4'], drone: true, gain: 0.06, filter: { type: 'lowpass', hz: 500, to: 1400 } },
      { wave: 'triangle', notes: ['A4', 'C5', 'E5', 'G5', 'A5'], scatter: 0.08, gain: 0.035, attack: 0.01, release: 0.4 },
      { wave: 'pink', drone: true, gain: 0.02, filter: { type: 'lowpass', hz: 900 } },
    ],
    reverb: 0.45,
  },
  cues: {
    send: { layers: [{ wave: 'square', notes: ['E4', 'A4'], step: 0.05, gain: 0.05, release: 0.08 }] },
    tool: { layers: [{ wave: 'square', notes: ['E6'], gain: 0.05, release: 0.12, glide: -12 }] },
    done: {
      layers: [
        { wave: 'square', notes: ['A4', 'C5', 'E5', 'A5'], step: 0.07, gain: 0.06, release: 0.12 },
        { wave: 'saw', notes: ['A3'], gain: 0.05, attack: 0.02, release: 0.5, filter: { type: 'lowpass', hz: 1200 } },
      ],
      reverb: 0.3,
    },
    compact: { layers: [{ wave: 'pink', gain: 0.06, attack: 0.1, release: 0.6, filter: { type: 'bandpass', hz: 600, to: 4000 } }] },
    ask: { layers: [{ wave: 'square', notes: ['C6', 'G5'], step: 0.12, gain: 0.05, release: 0.08 }] },
    error: { layers: [{ wave: 'saw', notes: ['A3', 'E3'], step: 0.15, gain: 0.06, release: 0.25, filter: { type: 'lowpass', hz: 1500 } }] },
    click: { layers: [{ wave: 'square', notes: ['A5', 'C6', 'D6', 'E6', 'G6'], gain: 0.05, release: 0.06 }] },
  },
}

/** The whole look; `full` false leaves out style and sound. */
export function blackParadoxLook(full: boolean): ThemeSetArgs {
  const base: ThemeSetArgs = { colors, backdrop: { scene: BLACK_PARADOX }, overrideColorScheme: 'dark' }

  return full ? { ...base, style, sound } : base
}

/** Black Paradox, as the mod lists it. */
export const blackParadox: Theme = {
  id: BLACK_PARADOX,
  title: 'Black Paradox',
  look: blackParadoxLook,
  scene: spaceScene,
  alt: "Pixel-art space: a gullwing flying car facing a wave of enemy ships, a pale moon, a planet below, the score and the bounties, and claude_2's usage gauge where its runs left a reading",
  still: { turnCalls: [], prints: [], calls: 42, turnsDone: 4, clicks: 4, turnCount: 0, busy: false },
  clickLimit: CHIPS.length,
  clickDone: 'Loadout complete: four chips equipped.',
  problems: palette.problems,
  blurb: 'the bounty hunt: the car fires while Claude works, a ship down for every tool call, a lieutenant caught for every finished turn, a chip equipped for every click',
}
