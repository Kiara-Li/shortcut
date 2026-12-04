import { useId, useState } from 'react'
import { Button } from '@/components/ui/button'
import { APPS, DECKS, type AppId, type Pair } from '@/lib/deck'
import { AppIcon } from './AppIcon'
import { SelectField } from './ui/select'

export function PairForm({ initial, onSubmit }: { initial: Pair; onSubmit: (pair: Pair) => void }) {
  const id = useId()
  const [to, setTo] = useState<AppId>(initial.to)
  const [saved, setSaved] = useState(false)
  const [previousTarget, setPreviousTarget] = useState(initial.to)
  if (previousTarget !== initial.to) {
    setPreviousTarget(initial.to)
    if (to !== initial.to) {
      setTo(initial.to)
      setSaved(false)
    }
  }
  const options = DECKS.filter((deck) => deck.from === initial.from)

  return <form className="pair-form" aria-label="App you’re using" onSubmit={(event) => {
    event.preventDefault()
    if (!options.some((deck) => deck.to === to)) return
    onSubmit({ from: initial.from, to })
    setSaved(true)
  }}>
    <label htmlFor={id} className="sr-only">App you’re using</label>
    <SelectField id={id} name="target-app" label="App you’re using" className="app-select" value={to}
      onChange={(value) => { setTo(value as AppId); setSaved(false) }}
      options={options.map(deck => ({ value: deck.to, label: APPS[deck.to].name, icon: <AppIcon app={deck.to} size={48} /> }))} />
    <Button type="submit" className="save-app-button" data-saved={saved} disabled={saved}>{saved ? 'Saved' : 'Save changes'}</Button>
    <p role="status" className="sr-only">{saved ? 'App changes saved.' : ''}</p>
  </form>
}
