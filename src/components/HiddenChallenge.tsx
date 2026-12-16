import type { ReactNode } from 'react'
import { CHALLENGE_GLYPHS, GROUP_NOUNS, type Challenge, type ChallengeIcon, type ChallengeRecord } from '@/lib/challenges'
import type { ChallengeStage, GroupId } from '@/lib/collection'

// Sun-edged rim of the hidden-challenge badge (from prototypes/ultimate.html, approved 2026-12).
const RIM = 'M46.379 0.789 Q48.000 0.000 49.621 0.789 L55.386 3.596 Q57.007 4.386 58.806 4.513 L65.201 4.964 Q67.000 5.091 68.009 6.585 L71.598 11.898 Q72.607 13.393 74.102 14.402 L79.415 17.991 Q80.909 19.000 81.036 20.799 L81.487 27.194 Q81.614 28.993 82.404 30.614 L85.211 36.379 Q86.000 38.000 85.211 39.621 L82.404 45.386 Q81.614 47.007 81.487 48.806 L81.036 55.201 Q80.909 57.000 79.415 58.009 L74.102 61.598 Q72.607 62.607 71.598 64.102 L68.009 69.415 Q67.000 70.909 65.201 71.036 L58.806 71.487 Q57.007 71.614 55.386 72.404 L49.621 75.211 Q48.000 76.000 46.379 75.211 L40.614 72.404 Q38.993 71.614 37.194 71.487 L30.799 71.036 Q29.000 70.909 27.991 69.415 L24.402 64.102 Q23.393 62.607 21.898 61.598 L16.585 58.009 Q15.091 57.000 14.964 55.201 L14.513 48.806 Q14.386 47.007 13.596 45.386 L10.789 39.621 Q10.000 38.000 10.789 36.379 L13.596 30.614 Q14.386 28.993 14.513 27.194 L14.964 20.799 Q15.091 19.000 16.585 17.991 L21.898 14.402 Q23.393 13.393 24.402 11.898 L27.991 6.585 Q29.000 5.091 30.799 4.964 L37.194 4.513 Q38.993 4.386 40.614 3.596 L46.379 0.789 Z'

/** Banner states: the four progress stages, plus "soon" (full, steps not built yet) and "done". */
export type BannerState = ChallengeStage | 'soon' | 'done'

export function bannerState(stage: ChallengeStage, challenge: Challenge, record?: ChallengeRecord): BannerState {
  if (record?.status === 'done') return 'done'
  if (stage === 'ready' && !challenge.steps?.length) return 'soon'
  return stage
}

/** The group's hidden challenge: a light banner whose badge leans out of the top edge. Not a flip card. */
export function HiddenChallenge({ id, group, state, challenge, done, total, onRelease }: {
  id: string; group: GroupId; state: BannerState; challenge: Challenge; done: number; total: number; onRelease?: () => void
}) {
  const left = total - done
  const count = <b>{left}</b>
  const copy: Record<BannerState, [string, ReactNode]> = {
    start: ['Hidden challenge', `Learn ${GROUP_NOUNS[group]} shortcuts to reveal it`],
    progress: ['Hidden challenge', <>{count} more shortcuts to unlock</>],
    near: ['Almost there', <>Just {count} more to unlock the challenge</>],
    ready: ['Hidden challenge ready', 'Release it whenever you like'],
    soon: ['Section complete!', 'Its hidden challenge is on the way'],
    done: [challenge.name, 'Congratulations! Challenge complete'],
  }
  const [title, note] = copy[state]
  const full = state === 'ready' || state === 'soon' || state === 'done'
  return <div className="challenge" data-stage={state}>
    <span className="challenge-glow" aria-hidden="true"><span /></span>
    <p className="challenge-title" id={id}>{title}</p>
    <p className="challenge-note">{note}</p>
    {state === 'ready' && onRelease && <button type="button" className="challenge-release" onClick={onRelease} aria-describedby={id}>Release</button>}
    {!full && <progress className="challenge-bar" max={total} value={done} aria-labelledby={id} aria-valuetext={`${done} of ${total}`} />}
    <ChallengeBadge icon={challenge.icon} />
  </div>
}

export function ChallengeBadge({ icon, className = 'challenge-badge' }: { icon: ChallengeIcon; className?: string }) {
  return <svg className={className} viewBox="0 0 96 100" aria-hidden="true">
    <g transform="rotate(20 35 56)"><path d="M24 56h22v42l-11-7-11 7Z" className="challenge-ribbon" /><path d="M24 56h22v26H24Z" className="challenge-fold" /></g>
    <g transform="rotate(-20 61 56)"><path d="M50 56h22v42l-11-7-11 7Z" className="challenge-ribbon" /><path d="M50 56h22v26H50Z" className="challenge-fold" /></g>
    <path d={RIM} className="challenge-rim" />
    <circle cx="48" cy="38" r="32" className="challenge-face" />
    <svg x="30" y="20" width="36" height="36" viewBox="0 0 24 24"><path d={CHALLENGE_GLYPHS[icon]} className="challenge-icon" fillRule={icon === 'eye' ? 'evenodd' : undefined} /></svg>
  </svg>
}
