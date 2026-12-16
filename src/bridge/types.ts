import type { AppId, Combo, Pair } from '@/lib/deck'
import type { ChallengeRecord, ChallengeStatus } from '@/lib/challenges'

/**
 * The only way UI code talks to "the outside world" (storage, the OS).
 * The browser uses localStorage. The macOS app uses the native bridge and
 * UserDefaults, shared by its settings window and floating card window.
 */

export interface SavedEntry {
  cardId: string
  count: number
  firstSeen: number
  lastSeen: number
}

export interface HistoryEntry {
  id: string
  cardId: string
  action: string
  from: AppId
  to: AppId
  fromKeys: string
  toKeys: string
  usedAt: number
  kind: 'remapped' | 'shared'
}

export interface ShowCardRequest {
  /** What was pressed, in the "from" app's terms. */
  pressed: Combo
  /** Legacy request position; hints now use a consistent right-side location. */
  at: { x: number; y: number } | null
  /** Where the request came from. 'saved' opens don't count as look-ups. */
  source: 'keyboard' | 'search' | 'saved' | 'remap' | 'sameKey' | 'original'
  /** For 'sameKey': the card unlocked by its first press (same key in both apps). */
  cardId?: string
  /** Native direct-mode feedback; sending keys does not prove a document edit. */
  /** Native learning session prevents delayed completion of a replaced hint. */
  session?: number
  remapResult?: 'sent' | 'unavailable' | 'cancelled' | 'busy'
}

export interface AchievementEntry {
  cardId: string
  from: AppId
  to: AppId
  unlockedAt: number
  method: 'shortcut' | 'self-reported' | 'original'
  /** Added before a demo so the collection starts past Starter; safe to remove. */
  demo?: boolean
}

export interface Bridge {
  getPair(): Pair | null
  setPair(pair: Pair): void

  getSavedCards(): SavedEntry[]
  recordLookup(cardId: string): void
  clearSaved(): void
  getHistory(): HistoryEntry[]
  getHistoryEnabled(): boolean
  setHistoryEnabled(enabled: boolean): void
  clearHistory(): void
  getAchievements(): AchievementEntry[]
  /** Browser only: explicit self-report, distinguished from native key detection. */
  markTried(cardId: string): void
  onAchievement(cb: (achievement: AchievementEntry) => void): () => void
  /** Clear saved cards and restore the default Figma → Photoshop pair. */
  resetAll(): void
  /** Keep the current collection and history as the demo starting point. */
  saveDemo(): void
  /** Return the collection and history to the saved demo starting point. Settings stay as they are. */
  restoreDemo(): void
  hasDemo(): boolean

  /** Hidden challenges by `app:group`: seen when its group fills, released, or done. */
  getChallenges(): Record<string, ChallengeRecord>
  setChallenge(key: string, status: ChallengeStatus): void
  /** From the Collection: bring the target app forward and open the challenge's steps. */
  releaseChallenge(key: string): void

  /** Ask for a shortcut hint to be shown. */
  showCard(req: ShowCardRequest): void
  /** Listen for hint requests. Returns an unsubscribe function. */
  onCardShow(cb: (req: ShowCardRequest) => void): () => void

  /** Listen for any stored-state change (pair or saved). Returns an unsubscribe function. */
  subscribe(cb: () => void): () => void
}
