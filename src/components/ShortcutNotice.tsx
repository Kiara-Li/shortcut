import { useLayoutEffect, useRef } from 'react'
import type { Card, Combo } from '@/lib/deck'
import { parseSequence } from '@/lib/deck'
import { AchievementBadge } from './AchievementBadge'
import { comboLabel, comboSpoken } from './KeyCombo'
import { learningMessage } from '@/lib/learning'
import '@/styles/notification.css'

export type NoticePhase = 'waiting' | 'complete' | 'leaving'

/** Shared visual surface for learning, quiet remaps, and the review page. */
export function ShortcutNotice({ card, pressed, phase = 'waiting', completed = false, step = 0,
  remap = false, result, onInteraction, onMeasure, topLayer = false }: {
  card: Card | null; pressed: Combo; phase?: NoticePhase; completed?: boolean; step?: number
  remap?: boolean; result?: string; onClose: () => void
  onInteraction?: (active: boolean) => void; onMeasure?: (height: number) => void; topLayer?: boolean
}) {
  const ref = useRef<HTMLElement>(null)
  const done = completed || phase === 'complete'
  const targets = card?.toKeys ? parseSequence(card.toKeys) : []
  const target = targets[Math.min(step, targets.length - 1)]
  const successfulRemap = remap && result === 'sent'
  const message = remap ? successfulRemap ? null : result === 'busy' ? 'Try again.'
    : result === 'cancelled' ? 'Not sent. Input context changed.' : card?.noMatchAlternative ?? 'No direct shortcut.'
    : done && card ? learningMessage(card) : !target ? card?.noMatchAlternative ?? 'No shortcut in this collection.' : null
  const supportsPopover = topLayer && 'showPopover' in HTMLElement.prototype

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    if (supportsPopover) element.showPopover()
    if (!onMeasure) return
    // The panel's old viewport can cap this popover's rendered height. Measure
    // its overflowing content as well, otherwise the panel can never grow.
    const measure = () => {
      const style = getComputedStyle(element)
      const borders = parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth)
      onMeasure(Math.ceil(Math.max(element.offsetHeight, element.scrollHeight + borders)))
    }
    const observer = new ResizeObserver(measure)
    observer.observe(element); measure()
    return () => observer.disconnect()
  }, [supportsPopover, onMeasure, done, message, step])

  if (successfulRemap) return <article ref={ref} popover={supportsPopover ? 'manual' : undefined}
    className={`remap-notice${phase === 'leaving' ? ' is-leaving' : ''}`}
    aria-label={`${card?.action ?? 'Shortcut'}. ${comboSpoken(pressed)} to ${target ? comboSpoken(target) : ''}`}>
    <strong>{card?.action ?? 'Shortcut'}</strong>
    <span>{comboLabel(pressed)} <span aria-hidden="true">→</span> {target ? comboLabel(target) : ''}</span>
  </article>

  return <article ref={ref} popover={supportsPopover ? 'manual' : undefined}
    className={`shortcut-hint learn-notice${done ? ' is-complete' : ''}${phase === 'leaving' ? ' is-leaving' : ''}${remap ? ' is-remap' : ''}`}
    aria-label={`${card?.action ?? 'Shortcut'} ${remap ? 'notification' : 'learning prompt'}`}
    onFocusCapture={() => onInteraction?.(true)}
    onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) onInteraction?.(false) }}>
    {!done && <header className="learn-notice-top">
      <p>You pressed <span>{comboLabel(pressed)}</span></p>
    </header>}
    <div className="learn-task">
      <h2 className={(card?.action.length ?? 0) > 12 ? 'is-long' : undefined}>{card?.action ?? 'Shortcut unavailable'}</h2>
      {target && <div className="learn-target-slot">
        {done && card ? <span className="learn-reward" aria-hidden="true">
          <svg className="learn-reward-rays" viewBox="0 0 96 96" fill="none"><path d="M16 28l-7-5M27 13l-3-8M75 17l5-6M84 35l8-2M81 68l7 4" /></svg>
          <AchievementBadge card={card} unlocked showStatus={false} />
        </span> : <kbd className={`learn-target${comboLabel(target).length > 3 ? ' is-chord' : ''}`} aria-label={comboSpoken(target)}>{comboLabel(target)}</kbd>}
      </div>}
    </div>
    {!done && !remap && targets.length > 1 && <p className="learn-sequence-step">{step + 1} / {targets.length}</p>}
    {message && <p className="learn-feedback">{message}</p>}
  </article>
}
