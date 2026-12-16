import type { AppId } from './deck'
import type { GroupId } from './collection'

/** One hidden challenge per collection group. Steps exist only for challenges built so far. */
/** `detect` is what the native host listens for: "alt-drag" or a shortcut such as "Cmd+D". */
export interface ChallengeStep { text: string; keys: string; detect: string }
export interface Challenge { name: string; icon: ChallengeIcon; steps?: ChallengeStep[]; takeaway?: string }
export type ChallengeIcon = 'infinity' | 'sparkling' | 'loop' | 'eye'
export type ChallengeStatus = 'seen' | 'released' | 'done'
export interface ChallengeRecord { status: ChallengeStatus; at: number }

// Glyphs on a 24 grid. Infinity, sparkling and loop: Remix Icon by Remix Design (Remix Icon License v1.0),
// revision 9fb7967, https://github.com/Remix-Design/RemixIcon/blob/master/License. Eye: drawn for Crosskey.
export const CHALLENGE_GLYPHS: Record<ChallengeIcon, string> = {
  infinity: 'M3 12C3 10.067 4.567 8.5 6.5 8.5C7.7035 8.5 8.51959 8.9338 9.19914 9.61336C9.9255 10.3397 10.4851 11.3322 11.1258 12.4856L11.1595 12.5462C11.7605 13.6283 12.4431 14.8573 13.3866 15.8009C14.3946 16.8088 15.7035 17.5 17.5 17.5C20.5376 17.5 23 15.0376 23 12C23 8.96243 20.5376 6.5 17.5 6.5C15.8394 6.5 14.3508 7.2359 13.3423 8.39937C13.7887 9.05406 14.1574 9.70577 14.464 10.2574C15.0681 9.20718 16.2014 8.5 17.5 8.5C19.433 8.5 21 10.067 21 12C21 13.933 19.433 15.5 17.5 15.5C16.2965 15.5 15.4804 15.0662 14.8009 14.3866C14.0745 13.6603 13.5149 12.6678 12.8742 11.5144L12.8405 11.4538C12.2395 10.3717 11.5569 9.14265 10.6134 8.19914C9.60541 7.1912 8.2965 6.5 6.5 6.5C3.46243 6.5 1 8.96243 1 12C1 15.0376 3.46243 17.5 6.5 17.5C8.16056 17.5 9.64923 16.7641 10.6577 15.6006C10.2113 14.9459 9.84262 14.2942 9.53605 13.7426C8.93194 14.7928 7.79856 15.5 6.5 15.5C4.567 15.5 3 13.933 3 12Z',
  sparkling: 'M14 4.4375C15.3462 4.4375 16.4375 3.34619 16.4375 2H17.5625C17.5625 3.34619 18.6538 4.4375 20 4.4375V5.5625C18.6538 5.5625 17.5625 6.65381 17.5625 8H16.4375C16.4375 6.65381 15.3462 5.5625 14 5.5625V4.4375ZM1 11C4.31371 11 7 8.31371 7 5H9C9 8.31371 11.6863 11 15 11V13C11.6863 13 9 15.6863 9 19H7C7 15.6863 4.31371 13 1 13V11ZM4.87601 12C6.18717 12.7276 7.27243 13.8128 8 15.124 8.72757 13.8128 9.81283 12.7276 11.124 12 9.81283 11.2724 8.72757 10.1872 8 8.87601 7.27243 10.1872 6.18717 11.2724 4.87601 12ZM17.25 14C17.25 15.7949 15.7949 17.25 14 17.25V18.75C15.7949 18.75 17.25 20.2051 17.25 22H18.75C18.75 20.2051 20.2051 18.75 22 18.75V17.25C20.2051 17.25 18.75 15.7949 18.75 14H17.25Z',
  loop: 'M12 4C14.7486 4 17.1749 5.38626 18.6156 7.5H16V9.5H22V3.5H20V5.99936C18.1762 3.57166 15.2724 2 12 2C6.47715 2 2 6.47715 2 12H4C4 7.58172 7.58172 4 12 4ZM20 12C20 16.4183 16.4183 20 12 20C9.25144 20 6.82508 18.6137 5.38443 16.5H8V14.5H2V20.5H4V18.0006C5.82381 20.4283 8.72764 22 12 22C17.5228 22 22 17.5228 22 12H20Z',
  eye: 'M12 5C6.5 5 2.7 8.9 1.4 12c1.3 3.1 5.1 7 10.6 7s9.3-3.9 10.6-7C21.3 8.9 17.5 5 12 5Zm0 2c3.9 0 6.9 2.6 8.4 5-1.5 2.4-4.5 5-8.4 5s-6.9-2.6-8.4-5C5.1 9.6 8.1 7 12 7Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
}

/** Group nouns for the first-step line, e.g. "Learn tool shortcuts to reveal it". */
export const GROUP_NOUNS: Record<GroupId, string> = { tools: 'tool', edit: 'editing', arrange: 'arranging', view: 'view' }

const ICONS: Record<GroupId, ChallengeIcon> = { tools: 'sparkling', edit: 'infinity', arrange: 'loop', view: 'eye' }

const TRANSFORM_AGAIN: Challenge = {
  name: 'Transform Again', icon: 'infinity',
  steps: [
    { text: 'Select an object, then drag a copy', keys: '⌥ drag', detect: 'alt-drag' },
    { text: 'Repeat the move', keys: '⌘D', detect: 'Cmd+D' },
    { text: 'Again', keys: '⌘D', detect: 'Cmd+D' },
    { text: 'One more time', keys: '⌘D', detect: 'Cmd+D' },
  ],
  takeaway: '⌘D repeats your last move, copy and all.',
}

/** Edit & select holds Duplicate (⌘D in Figma), so Illustrator's ⌘D challenge lives there. */
export function challengeFor(app: AppId, group: GroupId): Challenge {
  if (app === 'illustrator' && group === 'edit') return TRANSFORM_AGAIN
  return { name: 'Hidden challenge', icon: ICONS[group] }
}

export const challengeKey = (app: AppId, group: GroupId) => `${app}:${group}`
export const isPlayable = (challenge: Challenge) => !!challenge.steps?.length
