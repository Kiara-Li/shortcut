export type KeyCue = { start: number; end: number; keys: string[]; caption: string; app?: 'figma' | 'illustrator' }
export type Demo = { id: string; title: string; cues?: KeyCue[] }

// Illustrated presses aligned to the visible notices in the supplied recordings.
// These are inferred windows, not a log of physical key-down/key-up events.
export const DEMOS: Record<string, Demo> = {
  Learning: {
    id: 'h8zz9n1wVGc', title: 'Crosskey Learning demo',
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
    id: 'a0XyLpFD7iw', title: 'Crosskey Remapping demo',
    cues: [
      { start: 0.5, end: 1.7, keys: ['L'], app: 'figma', caption: 'Line · Crosskey translates L to \\' },
      { start: 5.2, end: 6.5, keys: ['O'], app: 'figma', caption: 'Ellipse · Crosskey translates O to L' },
    ],
  },
  History: { id: 'r9PBRIdWMaQ', title: 'Crosskey History demo' },
  Collection: { id: '6OTiXJ7_qFw', title: 'Crosskey Collection demo' },
  'Hidden challenge': { id: 'c_DNhdF0ePU', title: 'Crosskey hidden challenge: Transform Again' },
  Settings: { id: 'RsUBdkotYUg', title: 'Crosskey setup and Accessibility permission' },
}

export function cueAtTime(cues: KeyCue[], time: number): KeyCue | null {
  return cues.find(cue => time >= cue.start && time < cue.end) ?? null
}
