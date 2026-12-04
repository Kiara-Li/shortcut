import { useEffect, useId, useRef, useState } from 'react'
import type { AchievementEntry } from '@/bridge'
import type { Card } from '@/lib/deck'
import { AchievementBadge } from './AchievementBadge'
import { KeySequence } from './KeyCombo'

/** Reusable front/back template. Review content is intentionally placeholder copy. */
export function AchievementCard({ card, entry }: { card: Card; entry?: AchievementEntry }) {
  const [view, setView] = useState<'front' | 'preview' | 'pinned' | 'dismissed'>('front')
  const flipped = view === 'preview' || view === 'pinned'
  const hoverTimer = useRef<number | undefined>(undefined)
  const cancelHover = () => window.clearTimeout(hoverTimer.current)
  useEffect(() => () => window.clearTimeout(hoverTimer.current), [])
  const noteId = useId()
  const title = card.action.split(' → ')[0]
  return <article className="achievement-flip">
    <button type="button" className={`achievement-card${entry ? ' is-unlocked' : ''}`} data-flipped={flipped}
      aria-label={`${title}, ${entry ? 'unlocked' : 'locked'}. Teaching note`} aria-pressed={flipped} aria-describedby={flipped ? noteId : undefined}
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
        <span className="achievement-card-front" aria-hidden={flipped}>
          <AchievementBadge card={card} unlocked={!!entry} showStatus={false} />
          <span className="achievement-title">{title}</span>
          {card.toKeys && <span className="achievement-keys"><KeySequence keys={card.toKeys} /></span>}
          {entry && <span className="achievement-date"><time dateTime={new Date(entry.unlockedAt).toISOString()}>{new Date(entry.unlockedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</time>{entry.method === 'self-reported' && <span aria-label="Marked as tried" title="Marked as tried">*</span>}</span>}
        </span>
        <span className="achievement-card-back" aria-hidden={!flipped}>
          <span className="achievement-title">{title}</span>
          <span id={noteId} className="achievement-teaching-copy">Concept explanation goes here.<br /><br />A short example will follow.</span>
        </span>
      </span>
    </button>
  </article>
}
