import { useId, useState, type CSSProperties } from 'react'
import { useAchievements } from '@/bridge'
import { AchievementCard } from '@/components/AchievementCard'
import { AppIcon } from '@/components/AppIcon'
import { SelectField } from '@/components/ui/select'
import { ScreenHeading, WindowFrame } from '@/components/WindowFrame'
import { APPS, DECKS, type AppId, type Card, type Deck } from '@/lib/deck'

export function Achievements({ deck }: { deck: Deck }) {
  const achievements = useAchievements()
  const pickerId = useId()
  // Browsing another collection never changes the app's active remapping pair.
  const [target, setTarget] = useState<AppId>(deck.to)
  const collections = DECKS.filter(item => item.from === deck.from)
  const collectionDeck = collections.find(item => item.to === target) ?? deck
  const entries = new Map(achievements.filter((entry) => entry.from === collectionDeck.from && entry.to === collectionDeck.to).map((entry) => [entry.cardId, entry]))
  const cards = collectionDeck.cards.filter((card) => card.toKeys !== null && card.intercept !== false)
  const unlocked = cards.filter((card) => entries.has(card.id)).sort((a, b) => entries.get(b.id)!.unlockedAt - entries.get(a.id)!.unlockedAt)
  const locked = cards.filter((card) => !entries.has(card.id))

  function collection(items: Card[]) {
    return <ul className="achievement-grid">{items.map((card) => {
      const entry = entries.get(card.id)
      return <li key={`${collectionDeck.to}:${card.id}`}><AchievementCard card={card} entry={entry} /></li>
    })}</ul>
  }

  return <WindowFrame title="Achievements">
    <ScreenHeading>Achievements</ScreenHeading>
    <div className="achievements-app-picker">
      <SelectField id={pickerId} name="achievement-app" label="Achievements for app" value={collectionDeck.to}
        options={collections.map(item => ({ value: item.to, label: APPS[item.to].name, icon: <AppIcon app={item.to} size={24} /> }))}
        onChange={value => setTarget(value as AppId)} />
    </div>
    <div className="achievement-overview">
      <div className="unlock-ring" style={{ '--progress': `${cards.length ? unlocked.length / cards.length * 100 : 0}%` } as CSSProperties} role="img" aria-label={`${unlocked.length} of ${cards.length} achievements unlocked`}>
        <span>{unlocked.length}<span>/{cards.length}</span></span>
      </div>
      <p className="unlock-heading">Unlocked</p>
    </div>
    {unlocked.length > 0 && <section className="achievement-section" aria-labelledby="unlocked-title"><h2 id="unlocked-title">Unlocked<span>{unlocked.length}</span></h2>{collection(unlocked)}</section>}
    {locked.length > 0 && <section className="achievement-section" aria-labelledby="locked-title"><h2 id="locked-title">Locked<span>{locked.length}</span></h2>{collection(locked)}</section>}
  </WindowFrame>
}
