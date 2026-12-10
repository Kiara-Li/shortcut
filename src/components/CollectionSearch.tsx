import { Search, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'

/** The "Shortcuts" heading row; its magnifier opens a search field in the same row. */
export function CollectionSearch({ app, query, onQuery }: { app: string; query: string; onQuery: (query: string) => void }) {
  const [open, setOpen] = useState(query !== '')
  const input = useRef<HTMLInputElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const id = useId()
  const headingId = useId()
  useEffect(() => { if (open) input.current?.focus() }, [open])

  function close() {
    onQuery('')
    setOpen(false)
    requestAnimationFrame(() => toggle.current?.focus())
  }

  return <div className="shortcuts-bar">
    <h2 id={headingId}>Shortcuts</h2>
    {open
      ? <form role="search" aria-labelledby={headingId} className="shortcuts-search" onSubmit={(event) => event.preventDefault()}
        onBlur={(event) => {
          // Clicking anywhere else closes an empty search; typed text stays so its results stay put.
          if (!event.currentTarget.contains(event.relatedTarget as Node | null) && !query.trim()) setOpen(false)
        }}>
        <Search size={18} aria-hidden="true" />
        <label htmlFor={id} className="sr-only">Search {app} shortcuts</label>
        <input ref={input} id={id} name="collection-search" type="search" autoComplete="off" spellCheck={false}
          placeholder="Name or key" value={query} onChange={(event) => onQuery(event.target.value)}
          onKeyDown={(event) => { if (event.key === 'Escape') { event.preventDefault(); close() } }} />
        <button type="button" className="shortcuts-search-close" aria-label="Close search" onClick={close}><X size={16} aria-hidden="true" /></button>
      </form>
      : <button ref={toggle} type="button" className="shortcuts-search-toggle" aria-label={`Search ${app} shortcuts`}
        onClick={() => setOpen(true)}><Search size={18} aria-hidden="true" /></button>}
  </div>
}
