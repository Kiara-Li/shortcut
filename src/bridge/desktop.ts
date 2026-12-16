import { useSyncExternalStore } from 'react'
import type { Pair } from '@/lib/deck'
import type { ChallengeRecord } from '@/lib/challenges'
import type { AchievementEntry, Bridge, HistoryEntry, SavedEntry, ShowCardRequest } from './types'

interface DesktopState {
  pair: Pair | null
  saved: Record<string, SavedEntry>
  achievements?: Record<string, AchievementEntry>
  history?: HistoryEntry[]
  historyEnabled?: boolean
  challenges?: Record<string, ChallengeRecord>
}

export interface DesktopStatus {
  accessibility: boolean
  /** A demo starting point has been saved. */
  demoSaved?: boolean
  listening: boolean
  paused: boolean
  scope: 'target' | 'all'
  foregroundApp: string
  targetActive: boolean
  secureInput: boolean
  lastTrigger: string
  error: string | null
  keyboardMode: 'native' | 'figma'
  interactionMode: 'learn' | 'remap'
  remapSupported: number
  remapTotal: number
  lastRemap: string
  modeActive: boolean
  inputProtected: boolean
  modeHotKey: 'tripleCommand' | 'controlShiftSpace' | 'controlOptionBackslash' | 'controlOptionReturn'
  modeHotKeyLabel: string
  modeHotKeyRegistered: boolean
  modeHotKeyError: string | null
}

declare global {
  interface Window {
    shortcutNative?: { state: DesktopState; status: DesktopStatus; overlay: boolean; celebration: boolean }
    webkit?: { messageHandlers: { shortcut: { postMessage: (message: unknown) => void } } }
  }
}

export const isDesktop = !!window.shortcutNative
export const isOverlay = window.shortcutNative?.overlay ?? false
export const isCelebration = window.shortcutNative?.celebration ?? false
let state = window.shortcutNative?.state ?? { pair: null, saved: {} }
let savedList = Object.values(state.saved)
let achievementList = Object.values(state.achievements ?? {})
let historyList = state.history ?? []
let challengeMap = state.challenges ?? {}
let status = window.shortcutNative?.status ?? null
const listeners = new Set<() => void>()
const statusListeners = new Set<() => void>()
const cardListeners = new Set<(request: ShowCardRequest) => void>()
const achievementListeners = new Set<(entry: AchievementEntry) => void>()

export function desktopCommand(action: string, value?: unknown) {
  window.webkit?.messageHandlers.shortcut.postMessage({ action, value })
}

window.addEventListener('shortcut-native', (event) => {
  const message = (event as CustomEvent).detail
  if (message.type === 'state') {
    state = message.value
    savedList = Object.values(state.saved)
    achievementList = Object.values(state.achievements ?? {})
    historyList = state.history ?? []
    challengeMap = state.challenges ?? {}
    listeners.forEach((listener) => listener())
  } else if (message.type === 'status') {
    status = message.value
    statusListeners.forEach((listener) => listener())
  } else if (message.type === 'card') {
    cardListeners.forEach((listener) => listener(message.value))
  } else if (message.type === 'achievement') {
    achievementListeners.forEach((listener) => listener(message.value))
  } else if (message.type === 'learningComplete' || message.type === 'learningStep') {
    window.dispatchEvent(new CustomEvent('shortcut-learning', { detail: message.value }))
  } else if (message.type === 'challengeRelease' || message.type === 'challengeStep' || message.type === 'challengeDone') {
    window.dispatchEvent(new CustomEvent('shortcut-challenge', { detail: { type: message.type, ...message.value } }))
  } else if (message.type === 'dismiss') {
    window.dispatchEvent(new Event('shortcut-dismiss'))
  } else if (message.type === 'details') {
    window.dispatchEvent(new Event('shortcut-details'))
  }
})

export function useDesktopStatus() {
  return useSyncExternalStore(
    (listener) => { statusListeners.add(listener); return () => { statusListeners.delete(listener) } },
    () => status,
  )
}

export const desktopBridge: Bridge = {
  getPair: () => state.pair,
  setPair: (pair) => desktopCommand('setPair', pair),
  getSavedCards: () => savedList,
  recordLookup: (cardId) => desktopCommand('recordLookup', cardId),
  clearSaved: () => desktopCommand('clearSaved'),
  getHistory: () => historyList,
  getHistoryEnabled: () => state.historyEnabled !== false,
  setHistoryEnabled: (enabled) => desktopCommand('setHistoryEnabled', enabled),
  clearHistory: () => desktopCommand('clearHistory'),
  getAchievements: () => achievementList,
  markTried: () => {},
  onAchievement: (listener) => {
    achievementListeners.add(listener)
    if (isCelebration) desktopCommand('celebrationReady')
    return () => { achievementListeners.delete(listener) }
  },
  resetAll: () => desktopCommand('resetAll'),
  saveDemo: () => desktopCommand('saveDemo'),
  restoreDemo: () => desktopCommand('restoreDemo'),
  hasDemo: () => status?.demoSaved === true,
  getChallenges: () => challengeMap,
  setChallenge: (key, status) => desktopCommand('setChallenge', { key, status }),
  releaseChallenge: (key) => desktopCommand('releaseChallenge', key),
  showCard: (request) => desktopCommand('showCard', request),
  onCardShow: (listener) => {
    cardListeners.add(listener)
    // The native side keeps the latest request until React has subscribed.
    if (isOverlay) desktopCommand('overlayReady')
    return () => { cardListeners.delete(listener) }
  },
  subscribe: (listener) => {
    listeners.add(listener)
    return () => { listeners.delete(listener) }
  },
}
