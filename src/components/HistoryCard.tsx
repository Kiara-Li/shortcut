import { useId, useLayoutEffect, useRef } from 'react'
import { APPS, parseSequence } from '@/lib/deck'
import type { HistoryAction } from '@/lib/history'
import { AppIcon } from './AppIcon'
import { comboLabel, comboSpoken } from './KeyCombo'
import { Button } from './ui/button'
// Reuses the Remapping notice's keycaps, so the record looks like the receipt you saw while working.
import '@/styles/notification.css'

/** Read-only key snapshots. Opening this card never executes or learns a shortcut. */
export function HistoryCard({ action, onClose }: { action: HistoryAction | null; onClose: () => void }) {
  const titleId = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    if (action && !dialog.current?.open) dialog.current?.showModal()
  }, [action])
  const entry = action?.entry
  // Clicking the dimmed area outside the card closes it, like the other popups.
  return <dialog ref={dialog} aria-labelledby={titleId} className="history-card" onClose={onClose}
    onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close() }}>
    {entry && <div className="history-card-body">
      <h1 id={titleId}>{entry.action.split(' → ')[0]}</h1>
      <div className="history-card-pair">
        <KeySide label={APPS[entry.from].name} app={entry.from} keys={entry.fromKeys} tone="from" />
        <span className="remap-dots" aria-hidden="true"><i /><i /><i /></span>
        <KeySide label={APPS[entry.to].name} app={entry.to} keys={entry.toKeys} tone="to" />
      </div>
      <form method="dialog"><Button type="submit" autoFocus variant="secondary" className="history-card-done">Done</Button></form>
    </div>}
  </dialog>
}

function KeySide({ label, app, keys, tone }: { label: string; app: Parameters<typeof AppIcon>[0]['app']; keys: string; tone: 'from' | 'to' }) {
  const combos = parseSequence(keys)
  return <section className={`history-card-side is-${tone}`} aria-label={`${label}: ${combos.map(comboSpoken).join(', then ')}`}>
    <p aria-hidden="true"><AppIcon app={app} size={24} />{label}</p>
    <div className="history-card-keys" aria-hidden="true">{combos.map((combo, index) =>
      <kbd key={index} className={`remap-key is-${tone}`}>{comboLabel(combo)}</kbd>)}</div>
  </section>
}
