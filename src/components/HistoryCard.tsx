import { ArrowRight } from 'lucide-react'
import { useId, useLayoutEffect, useRef } from 'react'
import { APPS } from '@/lib/deck'
import type { HistoryAction } from '@/lib/history'
import { AppIcon } from './AppIcon'
import { KeySequence } from './KeyCombo'
import { Button } from './ui/button'

/** Read-only key snapshots. Opening this card never executes or learns a shortcut. */
export function HistoryCard({ action, onClose }: { action: HistoryAction | null; onClose: () => void }) {
  const titleId = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    if (action && !dialog.current?.open) dialog.current?.showModal()
  }, [action])
  const entry = action?.entry
  return <dialog ref={dialog} aria-labelledby={titleId} className="history-card" onClose={onClose}>
    {entry && <>
      <h1 id={titleId}>{entry.action.split(' → ')[0]}</h1>
      <div className="history-card-keys">
        <section aria-label={`Keys used from ${APPS[entry.from].name}`}>
          <p><AppIcon app={entry.from} size={22} />{APPS[entry.from].name}</p>
          <KeySequence keys={entry.fromKeys} />
        </section>
        <ArrowRight size={18} aria-hidden="true" />
        <section aria-label={`Keys used in ${APPS[entry.to].name}`}>
          <p><AppIcon app={entry.to} size={22} />{APPS[entry.to].name}</p>
          <KeySequence keys={entry.toKeys} />
        </section>
      </div>
      <form method="dialog"><Button type="submit" autoFocus variant="secondary">Done</Button></form>
    </>}
  </dialog>
}
