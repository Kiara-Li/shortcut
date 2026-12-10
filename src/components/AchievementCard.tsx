import { useEffect, useId, useRef, useState } from 'react'
import type { AchievementEntry } from '@/bridge'
import type { Card } from '@/lib/deck'
import { AchievementBadge } from './AchievementBadge'
import { KeySequence } from './KeyCombo'

/** Reusable front/back template. The back shows the card's one-sentence tip.
 * Locked cards show only their front: the back is the reward for unlocking, so they are not buttons and never flip. */
export function AchievementCard({ card, entry, onlyIn }: { card: Card; entry?: AchievementEntry; /** Found originals: the app the shortcut belongs to. */ onlyIn?: string }) {
  if (!entry) return <LockedCard card={card} />
  return <UnlockedCard card={card} onlyIn={onlyIn} />
}

function CardFront({ card, unlocked }: { card: Card; unlocked: boolean }) {
  return <>
    <AchievementBadge card={card} unlocked={unlocked} showStatus={false} />
    <span className="achievement-title">{card.action.split(' → ')[0]}</span>
    {card.toKeys && <span className="achievement-keys"><KeySequence keys={card.toKeys} /></span>}
  </>
}

function LockedCard({ card }: { card: Card }) {
  return <article className="achievement-flip" aria-label={`${card.action.split(' → ')[0]}, locked`}>
    <div className="achievement-card is-locked">
      <span className="achievement-flip-inner"><span className="achievement-card-front" aria-hidden="true"><CardFront card={card} unlocked={false} /></span></span>
    </div>
  </article>
}

function UnlockedCard({ card, onlyIn }: { card: Card; onlyIn?: string }) {
  const [view, setView] = useState<'front' | 'preview' | 'pinned' | 'dismissed'>('front')
  const flipped = view === 'preview' || view === 'pinned'
  const hoverTimer = useRef<number | undefined>(undefined)
  const cancelHover = () => window.clearTimeout(hoverTimer.current)
  useEffect(() => () => window.clearTimeout(hoverTimer.current), [])
  const noteId = useId()
  const title = card.action.split(' → ')[0]
  return <article className="achievement-flip">
    <button type="button" className="achievement-card is-unlocked" data-flipped={flipped}
      aria-label={`${title}, unlocked. Teaching note`} aria-pressed={flipped} aria-describedby={flipped ? noteId : undefined}
      onClick={() => { cancelHover(); setView(value => value === 'pinned' ? 'dismissed' : 'pinned') }}
      onPointerEnter={event => {
        if (event.pointerType === 'mouse' && matchMedia('(hover: hover)').matches) {
          cancelHover()
          // A click pins the preview rather than immediately undoing a hover.
          hoverTimer.current = window.setTimeout(() => setView(value => value === 'front' ? 'preview' : value), 250)
        }
      }}
      onPointerLeave={() => { cancelHover(); setView('front') }}
      onFocus={event => { if (event.currentTarget.matches(':focus-visible')) setView(value => value === 'front' ? 'preview' : value) }}
      onBlur={() => { cancelHover(); setView('front') }}
      onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); cancelHover(); setView('dismissed') } }}>
      <span className="achievement-flip-inner">
        <span className="achievement-card-front" aria-hidden={flipped}><CardFront card={card} unlocked /></span>
        <span className="achievement-card-back" aria-hidden={!flipped}>
          <span id={noteId} className="achievement-teaching-copy">{card.tip ?? card.summary}</span>
          {onlyIn
            ? <span className="achievement-from is-original"><span>Only in {onlyIn}</span></span>
            : <span className="achievement-from"><span>{card.fromKeys.split(/[+,]/).length >= 3 ? 'Figma' : 'In Figma'}</span><KeySequence keys={card.fromKeys} /></span>}
        </span>
      </span>
    </button>
  </article>
}
