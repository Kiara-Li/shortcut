import learning from './videos/learning.mp4'
import remapping from './videos/remapping.mp4'
import history from './videos/history.mp4'
import collection from './videos/collection.mp4'
import hiddenChallenge from './videos/hidden-challenge.mp4'
import setup from './videos/setup.mp4'

export type KeyCue = { start: number; end: number; keys: string[]; caption: string; app?: 'figma' | 'illustrator' }

export type Demo = { src: string; title: string; cues?: KeyCue[] }

// Illustrated presses aligned to the visible notices in the recordings (same cuts as the earlier YouTube uploads).
// These are inferred windows, not a log of physical key-down/key-up events.
export const DEMOS: Record<string, Demo> = {
  Learning: {
    src: learning, title: 'Crosskey Learning demo',
    cues: [
      { start: 1.3, end: 2.5, keys: ['R'], app: 'figma', caption: 'Rectangle' },
      { start: 3.1, end: 4.4, keys: ['M'], app: 'illustrator', caption: 'Rectangle' },
      { start: 6.6, end: 7.8, keys: ['O'], app: 'figma', caption: 'Ellipse' },
      { start: 8.3, end: 9.6, keys: ['L'], app: 'illustrator', caption: 'Ellipse' },
      { start: 16.0, end: 17.1, keys: ['K'], app: 'figma', caption: 'Scale' },
      { start: 17.5, end: 18.9, keys: ['S'], app: 'illustrator', caption: 'Scale' },
    ],
  },
  Remapping: {
    src: remapping, title: 'Crosskey Remapping demo',
    cues: [
      { start: 0.5, end: 1.7, keys: ['L'], app: 'figma', caption: 'Line · Crosskey translates L to \\' },
      { start: 5.2, end: 6.5, keys: ['O'], app: 'figma', caption: 'Ellipse · Crosskey translates O to L' },
    ],
  },
  History: { src: history, title: 'Crosskey History demo' },
  Collection: { src: collection, title: 'Crosskey Collection demo' },
  'Hidden challenge': { src: hiddenChallenge, title: 'Crosskey hidden challenge: Transform Again' },
  Settings: { src: setup, title: 'Crosskey setup and Accessibility permission' },
}

export function cueAtTime(cues: KeyCue[], time: number): KeyCue | null {
  return cues.find(cue => time >= cue.start && time < cue.end) ?? null
}
