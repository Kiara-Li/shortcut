import { useId } from 'react'
import { APPS, DECKS, type AppId, type Pair } from '@/lib/deck'
import { AppIcon } from './AppIcon'
import { SelectField } from './ui/select'

/** Choosing an app applies it at once, like the Mode controls above; there is no separate save step. */
export function PairForm({ initial, onSubmit }: { initial: Pair; onSubmit: (pair: Pair) => void }) {
  const id = useId()
  const options = DECKS.filter((deck) => deck.from === initial.from)
  return <div className="pair-form">
    <label htmlFor={id} className="sr-only">App you’re using</label>
    <SelectField id={id} name="target-app" label="App you’re using" className="app-select" value={initial.to}
      menuClassName="app-select-menu"
      onChange={(value) => { if (value !== initial.to && options.some((deck) => deck.to === value)) onSubmit({ from: initial.from, to: value as AppId }) }}
      options={options.map(deck => ({ value: deck.to, label: APPS[deck.to].name, icon: <AppIcon app={deck.to} size={48} /> }))} />
  </div>
}

/** The app whose shortcuts you already know. Only sources with a catalog are offered, which today is Figma alone. */
export function SourceAppField({ from }: { from: AppId }) {
  const id = useId()
  const sources = [...new Set(DECKS.map((deck) => deck.from))]
  return <>
    <label htmlFor={id} className="sr-only">App you’re coming from</label>
    <SelectField id={id} name="source-app" label="App you’re coming from" className="app-select" menuClassName="app-select-menu" value={from}
      onChange={() => { /* One source for now; the native side accepts Figma only. */ }}
      options={sources.map((app) => ({ value: app, label: APPS[app].name, icon: <AppIcon app={app} size={48} /> }))} />
  </>
}
