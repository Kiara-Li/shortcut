import { useCallback } from 'react'
import { desktopCommand, isOverlay } from '@/bridge/desktop'
import type { Lookup } from '@/lib/deck'
import { learningMessage, readingTime } from '@/lib/learning'
import { ShortcutNotice } from './ShortcutNotice'
import { useNoticeLifecycle } from './useNoticeLifecycle'

/** First completion: medal + tip, read at leisure. Repeat: medal only, gone in 1.5s. Same key: shown once with a one-line note. */
export function ShortcutHint({ lookup, completed, step, repeat = false, note, onClose }: {
  lookup: Lookup; completed: boolean; step: number; repeat?: boolean; note?: string; onClose: () => void
}) {
  const card = lookup.kind === 'card' ? lookup.card : null
  const timeout = completed && card ? repeat ? 1500 : readingTime(note ?? learningMessage(card)) : card?.toKeys ? null : 8000
  const lifecycle = useNoticeLifecycle({ completed, timeout, onClose })
  const measure = useCallback((height: number) => { if (isOverlay) desktopCommand('setHintHeight', height + 32) }, [])
  return <ShortcutNotice card={card} pressed={lookup.pressed} completed={completed} step={step} repeat={repeat} note={note}
    {...lifecycle} onClose={onClose} onMeasure={measure} topLayer />
}
