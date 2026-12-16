import { useId, useState, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import type { AchievementEntry } from '@/bridge'
import type { Card } from '@/lib/deck'
import { challengeStage, type GroupId } from '@/lib/collection'
import { challengeFor, challengeKey, isPlayable } from '@/lib/challenges'
import type { AppId } from '@/lib/deck'
import { bridge, useChallenges } from '@/bridge'
import { AchievementCard } from './AchievementCard'
import { bannerState, HiddenChallenge } from './HiddenChallenge'

/** A group with its own heading; the toggle sits inside the heading so heading navigation still works. */
export function CollapsibleSection({ id, title, done, total, forceOpen = false, className = 'collection-section', children }: {
  id: string; title: string; done: number; total: number; forceOpen?: boolean; className?: string; children: ReactNode
}) {
  const [open, setOpen] = useState(true)
  const contentId = useId()
  const shown = open || forceOpen
  return <section className={className} aria-labelledby={id}>
    <header className="collection-section-head">
      <h3 id={id}>
        <button type="button" className="collection-toggle" aria-expanded={shown} aria-controls={contentId} onClick={() => setOpen(!shown)}>
          <ChevronDown size={18} strokeWidth={2} aria-hidden="true" />{title}
        </button>
      </h3>
      <span aria-label={`${done} of ${total} unlocked`}>{done} / {total}</span>
    </header>
    <div id={contentId} hidden={!shown}>{children}</div>
  </section>
}

/** A browsing group. Unlocked cards come first; groups never lock each other. */
export function CollectionSection({ id, app, group, title, done, total, cards, entries, forceOpen }: {
  id: string; app: AppId; group: GroupId; title: string; done: number; total: number; cards: Card[]; entries: Map<string, AchievementEntry>; forceOpen?: boolean
}) {
  const challenges = useChallenges()
  const challenge = challengeFor(app, group)
  const key = challengeKey(app, group)
  const state = bannerState(challengeStage(done, total), challenge, challenges[key])
  // Search results skip the challenge: the banner motivates browsing, not finding one shortcut.
  const sorted = [...cards].sort((a, b) => Number(entries.has(b.id)) - Number(entries.has(a.id)))
  return <CollapsibleSection id={id} title={title} done={done} total={total} forceOpen={forceOpen}>
    {!forceOpen && <HiddenChallenge id={`${id}-challenge`} group={group} state={state} challenge={challenge} done={done} total={total}
      onRelease={isPlayable(challenge) ? () => bridge.releaseChallenge(key) : undefined} />}
    <ul className="achievement-grid">{sorted.map((card) => <li key={card.id}><AchievementCard card={card} entry={entries.get(card.id)} /></li>)}</ul>
  </CollapsibleSection>
}
