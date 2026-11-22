import { useCallback, useEffect, useRef, useState } from 'react'
import { bridge, type ShowCardRequest } from '@/bridge'
import { desktopCommand, isDesktop, isOverlay } from '@/bridge/desktop'
import { lookup as lookupCombo, type Deck, type Lookup } from '@/lib/deck'
import { comboSpoken } from './KeyCombo'
import { learningMessage } from '@/lib/learning'
import { ShortcutHint } from './ShortcutHint'
import { RemapToast } from './RemapToast'

/** One fixed-position notification, shared by native lookups and website search. */
export function HintLayer({ deck }: { deck: Deck }) {
  const [shown, setShown] = useState<{ id: number; lookup: Lookup; remap: boolean; result: ShowCardRequest['remapResult']; completed: boolean; step: number; session?: number } | null>(null)
  const nextId = useRef(0)
  const returnFocus = useRef<HTMLElement | null>(null)
  const close = useCallback(() => {
    if (!isDesktop && document.activeElement?.closest('.shortcut-hint') && returnFocus.current?.isConnected) {
      returnFocus.current.focus()
    }
    setShown(null)
    if (isOverlay) desktopCommand('hideCard')
  }, [])

  useEffect(() => bridge.onCardShow((request) => {
    const result = lookupCombo(deck, request.pressed)
    if (result.kind === 'card' && request.source !== 'saved' && request.source !== 'remap') bridge.recordLookup(result.card.id)
    if (document.activeElement instanceof HTMLElement && !document.activeElement.closest('.shortcut-hint')) {
      returnFocus.current = document.activeElement
    }
    setShown({ id: nextId.current++, lookup: result, remap: request.source === 'remap', result: request.remapResult, completed: false, step: 0, session: request.session })
  }), [deck])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') close() }
    window.addEventListener('keydown', onKey)
    window.addEventListener('shortcut-dismiss', close)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('shortcut-dismiss', close)
    }
  }, [close])

  useEffect(() => {
    const onLearning = (event: Event) => {
      const detail = (event as CustomEvent<{ cardId: string; session: number; step?: number }>).detail
      setShown((current) => {
        if (!current || current.remap || current.session !== detail.session || current.lookup.kind !== 'card' || current.lookup.card.id !== detail.cardId) return current
        return { ...current, completed: detail.step === undefined ? true : current.completed, step: detail.step ?? current.step }
      })
    }
    window.addEventListener('shortcut-learning', onLearning)
    return () => window.removeEventListener('shortcut-learning', onLearning)
  }, [])

  const card = shown?.lookup.kind === 'card' ? shown.lookup.card : null
  const announcement = shown?.remap ? `${card?.action ?? 'Shortcut'}. ${shown.result === 'sent' ? 'Target shortcut sent.' : 'Not remapped.'}` : shown ? card
    ? shown.completed ? `${card.action}. ${learningMessage(card)}` : `${card.action}. ${card.toKeys ? `Target shortcut: ${card.toKeys}.` : 'No direct equivalent.'}`
    : `${comboSpoken(shown.lookup.pressed)} is not in this collection yet.` : ''

  return <>
    <p role="status" aria-atomic="true" className="sr-only">{announcement}</p>
    {shown && <div className={`${isOverlay ? 'hint-layer hint-layer-native' : 'hint-layer'}${shown.remap ? ' hint-layer-remap' : ''}`}>
      {shown.remap ? <RemapToast key={shown.id} lookup={shown.lookup} result={shown.result} onClose={close} />
        : <ShortcutHint key={shown.id} lookup={shown.lookup} completed={shown.completed} step={shown.step} onClose={close} />}
    </div>}
  </>
}
