// Green Inferno, by Fantastico Studio: a horror deduction game about a doomed
// expedition, told through an 80s videotape. The theme keeps the footage's
// look (dithered jungle, the camcorder's viewfinder, the red and black
// interface) and leaves out everything graphic. Dark only, as the game is.

import type { ThemeColors, ThemeMessageRule, ThemeSetArgs, ThemeSound, ThemeStyle } from 'claude-code'

import { HIDDEN, jungleScene } from './green-inferno-scene'
import { makeColors } from './make-colors.js'
import type { Theme } from './scene-kit'

export { CLIPS_SHOWN, EVIDENCE, HIDDEN, jungleScene } from './green-inferno-scene'

export const GREEN_INFERNO = 'green-inferno'

// ---------------------------------------------------------------- colors

const palette = makeColors({
  label: 'Green Inferno',
  only: 'dark',
  roles: { accent: '#4f9d96', danger: '#d0402f', success: '#6fa85a', warning: '#d6a43a', pro: '#8a6cb0' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#140c12',
        'surface-1': '#1b1218',
        'surface-2': '#22171e',
        'surface-3': '#2a1d25',
        'text-primary': '#ece8dc',
        'text-secondary': '#c9c2b2',
        'text-muted': '#9d9584',
      },
    },
  },
})

// Claude's replies in the game's dialog box; the person's messages on the
// investigator's pale notes.
const colors: ThemeColors = {
  ...palette.theme,
  inputs: {
    ...palette.theme.inputs,
    dark: {
      ...palette.theme.inputs?.dark,
      'bg-assistant-message': '#110a0e',
      'text-assistant-message': '#ece8dc',
      'bg-user-message': '#e4dfd0',
      'text-user-message': '#1a1216',
    },
  },
}

// ---------------------------------------------------------------- style

// The dialog box: near black, a pale double edge and the red bar on top.
const dialog: ThemeMessageRule = {
  backgroundColor: 'bg-assistant-message',
  color: 'text-assistant-message',
  paddingX: 18,
  paddingTop: 26,
  paddingBottom: 16,
  fill: {
    vector: {
      viewBox: 64,
      slice: [16, 8, 8, 8],
      paths: [
        { d: 'M0 0H64V64H0Z', color: 'bg-assistant-message' },
        { d: 'M2 2H62V62H2Z', strokeWidth: 2, color: '#d9d4c6' },
        { d: 'M5 5H59V11H5Z', color: '#b82e2b' },
      ],
    },
  },
}

// The investigator's notes: pale paper, square, a hard pixel shadow.
const note: ThemeMessageRule = {
  backgroundColor: 'bg-user-message',
  color: 'text-user-message',
  fontFamily: ['mono'],
  fontSize: 14,
  lineHeight: 21,
  radius: 0,
  paddingX: 12,
  paddingY: 8,
  borderColor: '#7a7466',
  borderWidth: 1,
  shadow: { x: 3, y: 3, blur: 0, color: '#000a' },
}

const style: ThemeStyle = {
  Text: { fontFamily: ['mono'], fontSize: 14, lineHeight: 22 },
  Heading: { fontFamily: ['mono'], fontWeight: 'bold', letterSpacing: 1 },
  UserMessage: note,
  AssistantMessage: dialog,
  ToolUse: {
    color: 'text-assistant-message',
    backgroundColor: '#1b1218',
    fontFamily: ['mono'],
    borderColor: '#9d9584',
    borderWidth: 1,
    radius: 0,
    paddingX: 10,
    paddingY: 3,
  },
}

// ---------------------------------------------------------------- sound

// The jungle through a camcorder's microphone: a low rumble, tape hiss, insects
// and a far bird now and then. Cues are the camcorder's and the game's blips.
const sound: ThemeSound = {
  ambience: {
    layers: [
      { wave: 'brown', drone: true, gain: 0.1, filter: { type: 'lowpass', hz: 300 } },
      { wave: 'white', drone: true, gain: 0.025, filter: { type: 'highpass', hz: 6000 } },
      { wave: 'crackle', scatter: 0.4, gain: 0.03, release: 0.05, filter: { type: 'bandpass', hz: 4500 } },
      { wave: 'sine', notes: ['E6', 'B5', 'G6'], scatter: 0.05, gain: 0.035, attack: 0.02, release: 0.25, glide: -5 },
    ],
    reverb: 0.3,
  },
  cues: {
    send: {
      layers: [
        { wave: 'brown', gain: 0.22, release: 0.08, filter: { type: 'lowpass', hz: 400 } },
        { wave: 'square', notes: ['C3'], gain: 0.05, release: 0.05 },
      ],
    },
    tool: { layers: [{ wave: 'square', notes: ['A5'], gain: 0.05, release: 0.04 }] },
    done: {
      layers: [
        { wave: 'square', notes: ['E5', 'A5'], step: 0.07, gain: 0.06, release: 0.08 },
        { wave: 'pink', gain: 0.05, attack: 0.02, release: 0.3, filter: { type: 'bandpass', hz: 1200 } },
      ],
    },
    compact: { layers: [{ wave: 'pink', gain: 0.06, attack: 0.05, release: 0.6, filter: { type: 'bandpass', hz: 800, to: 3000 } }] },
    ask: { layers: [{ wave: 'square', notes: ['C6', 'C6'], step: 0.15, gain: 0.05, release: 0.05 }] },
    error: { layers: [{ wave: 'square', notes: ['C4', 'F#3'], step: 0.15, gain: 0.07, release: 0.2 }] },
    click: { layers: [{ wave: 'square', notes: ['C5', 'D5', 'E5', 'G5', 'A5'], gain: 0.05, release: 0.05 }] },
  },
}

/** The whole look; `full` false leaves out style and sound. */
export function greenInfernoLook(full: boolean): ThemeSetArgs {
  const base: ThemeSetArgs = { colors, backdrop: { scene: GREEN_INFERNO }, overrideColorScheme: 'dark' }

  return full ? { ...base, style, sound } : base
}

/** Green Inferno, as the mod lists it. */
export const greenInferno: Theme = {
  id: GREEN_INFERNO,
  title: 'Green Inferno',
  look: greenInfernoLook,
  scene: jungleScene,
  alt: "Camcorder footage of a jungle clearing: a river, a crate and a jerry can left behind, the viewfinder and an evidence counter, and claude_2's usage in the viewfinder where its runs left a reading",
  still: { turnCalls: [], prints: [], calls: 30, turnsDone: 3, clicks: 1, turnCount: 3, busy: false },
  clickLimit: HIDDEN,
  clickDone: 'Every hidden clue found.',
  problems: palette.problems,
  blurb: 'the expedition footage: a point of interest for every tool call, a clip for every finished turn, a hidden clue for every click',
}
