import originalsDraft from '@/data/originals-draft.json'
import type { AppId, Card, Deck } from './deck'

/** Browsing groups only: they never gate each other or change level progress. */
export const GROUPS = [
  { id: 'tools', label: 'Tools', categories: ['Tools', 'Vector'] },
  { id: 'edit', label: 'Edit & select', categories: ['Edit', 'Selection'] },
  { id: 'arrange', label: 'Arrange', categories: ['Arrange', 'Layout', 'Components'] },
  { id: 'view', label: 'View & type', categories: ['View', 'Zoom', 'Text', 'Accessibility'] },
] as const
export type GroupId = (typeof GROUPS)[number]['id']

export interface Original { id: string; action: string; keys: string; riddle: string }

export function collectionCards(deck: Deck): Card[] {
  return deck.cards.filter((card) => card.toKeys !== null && card.intercept !== false)
}

export function groupOf(card: Card): GroupId {
  return GROUPS.find((group) => (group.categories as readonly string[]).includes(card.category ?? ''))?.id ?? 'tools'
}

export function originalsFor(app: AppId): Original[] {
  return (originalsDraft.apps as Partial<Record<AppId, Original[]>>)[app] ?? []
}

/** Four even count milestones across one app's collection, e.g. 14 / 28 / 42 / 55. */
export function milestones(total: number): number[] {
  return [1, 2, 3, 4].map((step) => Math.ceil(step / 4 * total - 1e-9))
}

/** Plain skill words, one per milestone reached (0–4). */
export const LEVEL_NAMES = ['Starter', 'Beginner', 'Intermediate', 'Advanced', 'Expert'] as const

export function matchesQuery(card: { action: string; toKeys?: string | null; fromKeys?: string }, query: string): boolean {
  const q = query.trim().toLowerCase()
  if (!q) return true
  return [card.action, card.toKeys ?? '', card.fromKeys ?? ''].some((text) => text.toLowerCase().includes(q))
}
