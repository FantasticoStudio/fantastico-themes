// Odd Rock Out, by Fantastico Studio.
// A low-poly cottage garden. You are locked out and the spare key is in a fake
// pebble among five thousand real ones: pick one up, shake it, listen.
// By day a golden afternoon; by night stars, the porch light and fireflies.

import type { ThemeColors, ThemeMessageRule, ThemeSetArgs, ThemeSound, ThemeStyle } from 'claude-code'

import { makeColors } from './make-colors.js'
import { GNOMES, gardenScene } from './odd-rock-out-scene'
import type { Theme } from './scene-kit'

export { FINDS, FINDS_SHOWN, GNOMES, PILE_SIZE, findOf, gardenScene } from './odd-rock-out-scene'

export const ODD_ROCK_OUT = 'odd-rock-out'

// ---------------------------------------------------------------- colors

const palette = makeColors({
  label: 'Odd Rock Out',
  roles: { accent: '#2f6fa8', danger: '#c0442b', success: '#4e8a35', warning: '#d9a22b', pro: '#7a5aa6' },
  light: {
    gray: {
      anchors: {
        'surface-0': '#e5ebdd',
        'surface-1': '#edf1e6',
        'surface-2': '#f5f8f0',
        'text-primary': '#1f2a1c',
        'text-secondary': '#3f4d39',
        'text-muted': '#5b6853',
      },
    },
  },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0e1526',
        'surface-1': '#141c2f',
        'surface-2': '#1a2338',
        'surface-3': '#202a41',
        'text-primary': '#e8edf5',
        'text-secondary': '#bfc8d8',
        'text-muted': '#93a0b6',
      },
    },
  },
})

// Claude's replies on the cottage's white wall by day and on the night sky's
// blue by night; the person's messages on the kraft label of Pip's parcels.
const colors: ThemeColors = {
  ...palette.theme,
  inputs: {
    ...palette.theme.inputs,
    light: {
      ...palette.theme.inputs?.light,
      'bg-assistant-message': '#fbf8f0',
      'text-assistant-message': '#1f2a1c',
      'bg-user-message': '#dcc196',
      'text-user-message': '#33240f',
    },
    dark: {
      ...palette.theme.inputs?.dark,
      'bg-assistant-message': '#17213a',
      'text-assistant-message': '#e8edf5',
      'bg-user-message': '#c8ac80',
      'text-user-message': '#2a1d0c',
    },
  },
}

// ---------------------------------------------------------------- style

// A parcel label: kraft paper, the left end cut like a tag. Compact, as a long
// prompt should stay easy to read.
const label: ThemeMessageRule = {
  backgroundColor: 'bg-user-message',
  color: 'text-user-message',
  fontFamily: ['sans'],
  fontSize: 15,
  lineHeight: 22,
  paddingLeft: 20,
  paddingRight: 14,
  paddingY: 9,
  shadow: { x: 0, y: 2, blur: 6, color: '#0003' },
  fill: {
    vector: {
      viewBox: 64,
      slice: [12, 8, 12, 14],
      paths: [{ d: 'M12 0H64V64H12L0 52V12Z', color: 'bg-user-message' }],
    },
  },
}

const style: ThemeStyle = {
  Text: { fontFamily: ['sans'], fontSize: 15, lineHeight: 24 },
  Heading: { fontFamily: ['sans'], fontWeight: 'bold' },
  UserMessage: [
    { ...label, rotate: -0.4 },
    { ...label, rotate: 0.3 },
  ],
  AssistantMessage: {
    backgroundColor: 'bg-assistant-message',
    color: 'text-assistant-message',
    radius: 14,
    padding: 18,
    shadow: { x: 0, y: 2, blur: 10, color: '#0003' },
  },
  ToolUse: {
    color: 'text-primary',
    backgroundColor: 'surface-2',
    fontFamily: ['mono'],
    borderColor: 'text-muted',
    borderWidth: 1,
    radius: 16,
    paddingX: 12,
    paddingY: 4,
  },
}

// ---------------------------------------------------------------- sound

// A breeze, birds now and then, a pebble settling somewhere. Cues: a pebble
// tossed on the pile for each tool call, the rattle and a key at the end.
const sound: ThemeSound = {
  ambience: {
    layers: [
      { wave: 'pink', drone: true, gain: 0.08, filter: { type: 'lowpass', hz: 600, to: 1100 }, tremolo: { hz: 0.08, depth: 0.5 } },
      { wave: 'sine', notes: ['G6', 'A6', 'C7', 'E7'], scatter: 0.1, gain: 0.04, attack: 0.01, release: 0.12, glide: 4 },
      { wave: 'crackle', scatter: 0.03, gain: 0.04, release: 0.2, filter: { type: 'bandpass', hz: 2500 } },
    ],
    reverb: 0.2,
  },
  cues: {
    send: { layers: [{ wave: 'brown', gain: 0.25, release: 0.1, filter: { type: 'lowpass', hz: 500 } }] },
    tool: {
      layers: [
        { wave: 'crackle', gain: 0.2, release: 0.08, filter: { type: 'bandpass', hz: 2200 } },
        { wave: 'triangle', notes: ['D5'], gain: 0.06, release: 0.06 },
      ],
    },
    done: {
      layers: [
        { wave: 'crackle', gain: 0.2, attack: 0.01, release: 0.35, filter: { type: 'bandpass', hz: 3000 }, tremolo: { hz: 14, depth: 0.8 } },
        { wave: 'bell', notes: ['E6', 'G6', 'C7'], step: 0.08, gain: 0.1, release: 0.6 },
      ],
      reverb: 0.2,
    },
    compact: { layers: [{ wave: 'pink', gain: 0.1, attack: 0.08, release: 0.5, filter: { type: 'highpass', hz: 1800 } }] },
    ask: { layers: [{ wave: 'sine', notes: ['G5', 'C6'], step: 0.1, gain: 0.12, release: 0.3, glide: 2 }] },
    error: { layers: [{ wave: 'triangle', notes: ['D4', 'A3'], step: 0.14, gain: 0.15, release: 0.3 }] },
    click: { layers: [{ wave: 'triangle', notes: ['C5', 'D5', 'E5', 'G5', 'A5'], gain: 0.1, release: 0.08 }] },
  },
}

/** The whole look; `full` false leaves out style and sound. */
export function oddRockOutLook(full: boolean): ThemeSetArgs {
  const base: ThemeSetArgs = { colors, backdrop: { scene: ODD_ROCK_OUT } }

  return full ? { ...base, style, sound } : base
}

/** Odd Rock Out, as the mod lists it. */
export const oddRockOut: Theme = {
  id: ODD_ROCK_OUT,
  title: 'Odd Rock Out',
  look: oddRockOutLook,
  scene: gardenScene,
  alt: "The garden of Odd Rock Out: a cottage, a heap of pebbles with a rake, a pile of checked pebbles and a bench of finds, and claude_2's usage on a chalkboard where its runs left a reading",
  still: { turnCalls: [], prints: [], calls: 28, turnsDone: 4, clicks: 2, turnCount: 0, busy: false },
  clickLimit: GNOMES,
  clickDone: 'All five gnomes found.',
  problems: palette.problems,
  blurb: 'the garden: a pebble checked for every tool call, a find under a rock for every finished turn, a gnome for every click',
}
