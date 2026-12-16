import { useCallback, useEffect, useRef, useState } from 'react'
import { bridge, useAchievements, useChallenges, type ShowCardRequest } from '@/bridge'
import { desktopCommand, isDesktop, isOverlay } from '@/bridge/desktop'
import { collectionCards, GROUPS, groupOf, originalCard, originalsFor, type GroupId } from '@/lib/collection'
import { challengeFor, challengeKey, isPlayable } from '@/lib/challenges'
import { ChallengeNotice } from './ChallengeNotice'
import { APPS, lookup as lookupCombo, type Deck, type Lookup } from '@/lib/deck'
import { comboSpoken } from './KeyCombo'
import { learningMessage } from '@/lib/learning'
import { ShortcutHint } from './ShortcutHint'
import { RemapToast } from './RemapToast'

/** One fixed-position notification, shared by native lookups and website search. */
export function HintLayer({ deck }: { deck: Deck }) {
  const [shown, setShown] = useState<{ id: number; lookup: Lookup; remap: boolean; result: ShowCardRequest['remapResult']; completed: boolean; step: number; session?: number
    /** Completed again after an earlier unlock: short confirmation, no tip. */ repeat?: boolean
    /** Same key in both apps: shown once, already finished. */ sameKey?: boolean
    /** A hidden original found in the target app: shown once, already finished. */ original?: boolean } | null>(null)
  const nextId = useRef(0)
  const [challenge, setChallenge] = useState<{ group: GroupId; released: boolean; step: number; id: number } | null>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  const close = useCallback(() => {
    if (!isDesktop && document.activeElement?.closest('.shortcut-hint') && returnFocus.current?.isConnected) {
      returnFocus.current.focus()
    }
    setShown(null)
    if (isOverlay) desktopCommand('hideCard')
  }, [])

  useEffect(() => bridge.onCardShow((request) => {
    // Both unlock on their first press and arrive already finished.
    const original = request.source === 'original' ? originalsFor(deck.to).find((item) => item.id === request.cardId) : undefined
    const sameKey = request.source === 'sameKey' || !!original
    const sameKeyCard = original ? originalCard(original) : sameKey ? deck.cards.find((item) => item.id === request.cardId) : undefined
    const result: Lookup = sameKeyCard ? { kind: 'card', card: sameKeyCard, pressed: request.pressed } : lookupCombo(deck, request.pressed)
    if (result.kind === 'card' && request.source !== 'saved' && request.source !== 'remap' && !sameKey) bridge.recordLookup(result.card.id)
    if (document.activeElement instanceof HTMLElement && !document.activeElement.closest('.shortcut-hint')) {
      returnFocus.current = document.activeElement
    }
    setChallenge((current) => current?.released ? current : null)
    setShown({ id: nextId.current++, lookup: result, remap: request.source === 'remap', result: request.remapResult, completed: sameKey, step: 0, session: request.session, sameKey, original: !!original })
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
      const detail = (event as CustomEvent<{ cardId: string; session: number; step?: number; firstTime?: boolean }>).detail
      setShown((current) => {
        if (!current || current.remap || current.session !== detail.session || current.lookup.kind !== 'card' || current.lookup.card.id !== detail.cardId) return current
        return { ...current, completed: detail.step === undefined ? true : current.completed, step: detail.step ?? current.step,
          repeat: detail.step === undefined ? detail.firstTime === false : current.repeat }
      })
    }
    window.addEventListener('shortcut-learning', onLearning)
    return () => window.removeEventListener('shortcut-learning', onLearning)
  }, [])

  // Hidden challenge: queued when a playable group fills, shown once the learning card has gone.
  const achievements = useAchievements()
  const challenges = useChallenges()
  const [queued, setQueued] = useState<GroupId | null>(null)
  const fullGroups = useRef<Set<GroupId> | null>(null)
  useEffect(() => {
    const cards = collectionCards(deck)
    const owned = new Set(achievements.filter((entry) => entry.to === deck.to).map((entry) => entry.cardId))
    const full = new Set(GROUPS.map((group) => group.id).filter((group) => {
      const inGroup = cards.filter((item) => groupOf(item) === group)
      return inGroup.length > 0 && inGroup.every((item) => owned.has(item.id))
    }))
    // Groups already full when this layer starts never announce themselves again.
    const before = fullGroups.current
    fullGroups.current = full
    if (!before) return
    const fresh = [...full].find((group) => !before.has(group) && isPlayable(challengeFor(deck.to, group)) && !challenges[challengeKey(deck.to, group)])
    if (fresh) setQueued(fresh)
  }, [achievements, challenges, deck])

  const present = useCallback((group: GroupId, released: boolean) => {
    setShown(null)
    setChallenge({ group, released, step: 0, id: nextId.current++ })
    if (isOverlay) desktopCommand('presentChallenge')
  }, [])
  useEffect(() => {
    if (!queued || shown || challenge) return
    const timer = window.setTimeout(() => {
      bridge.setChallenge(challengeKey(deck.to, queued), 'seen')
      setQueued(null)
      present(queued, false)
    }, 700)
    return () => window.clearTimeout(timer)
  }, [queued, shown, challenge, deck, present])

  useEffect(() => {
    const onChallenge = (event: Event) => {
      const detail = (event as CustomEvent<{ type: string; key?: string; step?: number }>).detail
      if (detail.type === 'challengeRelease' && detail.key) {
        const group = GROUPS.find((item) => challengeKey(deck.to, item.id) === detail.key)?.id
        if (!group) return
        present(group, true)
        if (isOverlay) desktopCommand('challengeStart', { key: detail.key, detect: challengeFor(deck.to, group).steps?.map((item) => item.detect) ?? [] })
      } else if (detail.type === 'challengeStep' || detail.type === 'challengeDone') {
        const total = challenge ? challengeFor(deck.to, challenge.group).steps?.length ?? 0 : 0
        setChallenge((current) => current && { ...current, step: detail.type === 'challengeDone' ? total : detail.step ?? current.step })
        // Native records completion itself; the browser preview keeps its own record.
        if (detail.type === 'challengeDone' && challenge && !isDesktop) bridge.setChallenge(challengeKey(deck.to, challenge.group), 'done')
      }
    }
    window.addEventListener('shortcut-challenge', onChallenge)
    return () => window.removeEventListener('shortcut-challenge', onChallenge)
  }, [deck, present, challenge])

  const closeChallenge = useCallback(() => {
    setChallenge(null)
    if (isOverlay) desktopCommand('hideCard')
  }, [])
  const measureChallenge = useCallback((height: number) => { if (isOverlay) desktopCommand('setHintHeight', height + 32) }, [])

  const card = shown?.lookup.kind === 'card' ? shown.lookup.card : null
  const sameKeyNote = shown?.original ? `Only in ${APPS[deck.to].name}.` : `Same key in ${APPS[deck.to].name}.`
  const announcement = shown?.remap ? `${card?.action ?? 'Shortcut'}. ${shown.result === 'sent' ? 'Target shortcut sent.' : 'Not remapped.'}` : shown ? card
    ? shown.completed ? shown.sameKey ? `${card.action} unlocked. ${sameKeyNote}` : shown.repeat ? `${card.action}. Correct.` : `${card.action}. ${learningMessage(card)}` : `${card.action}. ${card.toKeys ? `Target shortcut: ${card.toKeys}.` : 'No direct equivalent.'}`
    : `${comboSpoken(shown.lookup.pressed)} is not in this collection yet.` : ''

  const active = challenge ? challengeFor(deck.to, challenge.group) : null
  return <>
    <p role="status" aria-atomic="true" className="sr-only">{announcement}</p>
    {challenge && active && <div className={isOverlay ? 'hint-layer hint-layer-native' : 'hint-layer'}>
      <ChallengeNotice key={challenge.id} app={APPS[deck.to].name} groupLabel={GROUPS.find((item) => item.id === challenge.group)!.label}
        challenge={active} released={challenge.released} step={challenge.step}
        onRelease={() => {
          setChallenge((current) => current && { ...current, released: true })
          if (isOverlay) desktopCommand('challengeStart', { key: challengeKey(deck.to, challenge.group), detect: active?.steps?.map((item) => item.detect) ?? [] })
          else bridge.setChallenge(challengeKey(deck.to, challenge.group), 'released')
        }}
        onLater={() => { if (isOverlay) desktopCommand('challengeStop') }}
        onClose={closeChallenge} onMeasure={measureChallenge} topLayer />
    </div>}
    {shown && <div className={`${isOverlay ? 'hint-layer hint-layer-native' : 'hint-layer'}${shown.remap ? ' hint-layer-remap' : ''}`}>
      {shown.remap ? <RemapToast key={shown.id} lookup={shown.lookup} result={shown.result} onClose={close} />
        : <ShortcutHint key={shown.id} lookup={shown.lookup} completed={shown.completed} step={shown.step} repeat={shown.repeat} note={shown.sameKey ? sameKeyNote : undefined} onClose={close} />}
    </div>}
  </>
}
