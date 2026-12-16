import { useRef, useState, type KeyboardEvent } from 'react'
import { useAchievements } from '@/bridge'
import { AchievementCard } from '@/components/AchievementCard'
import { AppIcon } from '@/components/AppIcon'
import { CollectionSearch } from '@/components/CollectionSearch'
import { CollapsibleSection, CollectionSection } from '@/components/CollectionSection'
import { LevelTrack } from '@/components/LevelTrack'
import { OriginalCard } from '@/components/OriginalCard'
import { ScreenHeading, WindowFrame } from '@/components/WindowFrame'
import { collectionCards, GROUPS, groupOf, matchesQuery, originalCard, originalsFor } from '@/lib/collection'
import { APPS, DECKS, type AppId, type Deck } from '@/lib/deck'

const ORDER: AppId[] = ['illustrator', 'photoshop']

/** One collection per app. Browsing an app never changes the active mapping pair. */
export function Achievements({ deck }: { deck: Deck }) {
  const achievements = useAchievements()
  // Illustrator leads so the demo opens on the larger collection; this order is local to the page.
  const collections = DECKS.filter((item) => item.from === deck.from).sort((a, b) => ORDER.indexOf(a.to) - ORDER.indexOf(b.to))
  const [target, setTarget] = useState<AppId>(deck.to)
  const [direction, setDirection] = useState<'forward' | 'backward' | 'none'>('none')
  const [query, setQuery] = useState('')
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const selectedIndex = Math.max(0, collections.findIndex((item) => item.to === target))
  const current = collections[selectedIndex] ?? deck

  const summaries = collections.map((item) => {
    const cards = collectionCards(item)
    const unlocked = new Map(achievements.filter((entry) => entry.from === item.from && entry.to === item.to).map((entry) => [entry.cardId, entry]))
    const count = cards.filter((card) => unlocked.has(card.id)).length
    return { deck: item, cards, unlocked, count }
  })
  const summary = summaries[selectedIndex]

  function select(index: number) {
    const next = collections[(index + collections.length) % collections.length]
    if (!next || next.to === current.to) return
    setDirection(index > selectedIndex ? 'forward' : 'backward')
    setTarget(next.to)
    setQuery('')
    tabs.current[collections.indexOf(next)]?.focus()
  }

  function onTabKey(event: KeyboardEvent) {
    const moves: Record<string, number> = { ArrowRight: selectedIndex + 1, ArrowLeft: selectedIndex - 1, Home: 0, End: collections.length - 1 }
    if (!(event.key in moves)) return
    event.preventDefault()
    select(moves[event.key])
  }

  const visible = summary.cards.filter((card) => matchesQuery(card, query))
  const originals = originalsFor(current.to)
  const tabId = (app: AppId) => `collection-tab-${app}`

  return <WindowFrame title="Collection">
    <ScreenHeading>Collection</ScreenHeading>
    <div className="collection-apps" role="tablist" aria-label="Collections by app" onKeyDown={onTabKey}>
      {summaries.map((item, index) => {
        const selected = index === selectedIndex
        return <button key={item.deck.to} ref={(element) => { tabs.current[index] = element }} type="button" role="tab"
          id={tabId(item.deck.to)} aria-selected={selected} tabIndex={selected ? 0 : -1}
          data-app={item.deck.to} className="collection-app" onClick={() => select(index)}>
          <AppIcon app={item.deck.to} size={40} />
          <span className="collection-app-text">
            <span className="collection-app-name">{APPS[item.deck.to].name}</span>
            <span className="collection-app-count" aria-label={`${item.count} of ${item.cards.length} collected`}>{item.count} / {item.cards.length}</span>
          </span>
        </button>
      })}
    </div>

    <div key={current.to} role="tabpanel" aria-labelledby={tabId(current.to)} className="collection-panel" data-app={current.to} data-direction={direction}>
      <LevelTrack app={current.to} id={`${current.to}-progress`} name={APPS[current.to].name} unlocked={summary.count} total={summary.cards.length} />
      <CollectionSearch key={`search-${current.to}`} app={APPS[current.to].name} query={query} onQuery={setQuery} />
      {query && <p className="collection-results" role="status">{visible.length ? `${visible.length} shortcut${visible.length === 1 ? '' : 's'} for “${query.trim()}”` : `No shortcuts match “${query.trim()}”`}</p>}
      {GROUPS.map((group) => {
        const cards = visible.filter((card) => groupOf(card) === group.id)
        if (!cards.length) return null
        const total = summary.cards.filter((card) => groupOf(card) === group.id).length
        const done = summary.cards.filter((card) => groupOf(card) === group.id && summary.unlocked.has(card.id)).length
        return <CollectionSection key={group.id} id={`${current.to}-${group.id}`} app={current.to} group={group.id} title={group.label} done={done} total={total}
          cards={cards} entries={summary.unlocked} forceOpen={!!query} />
      })}
      {!query && originals.length > 0 && <CollapsibleSection id={`${current.to}-originals`} title={`${APPS[current.to].name} originals`}
        done={originals.filter((item) => summary.unlocked.has(item.id)).length} total={originals.length} className="collection-originals">
        <ul className="achievement-grid">{originals.map((item) => <li key={item.id}>{summary.unlocked.has(item.id)
          ? <AchievementCard card={originalCard(item)} entry={summary.unlocked.get(item.id)} onlyIn={APPS[current.to].name} />
          : <OriginalCard original={item} />}</li>)}</ul>
      </CollapsibleSection>}
    </div>
  </WindowFrame>
}
