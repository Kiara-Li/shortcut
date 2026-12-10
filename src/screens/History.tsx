import { History as HistoryIcon } from 'lucide-react'
import { useState } from 'react'
import { bridge, useHistory, useHistoryEnabled } from '@/bridge'
import { isDesktop } from '@/bridge/desktop'
import { AppIcon } from '@/components/AppIcon'
import { ConfirmAction } from '@/components/ConfirmAction'
import { HistoryCard } from '@/components/HistoryCard'
import { ScreenHeading, WindowFrame } from '@/components/WindowFrame'
import { APPS } from '@/lib/deck'
import { groupHistory, historyActionKey, type HistoryAction } from '@/lib/history'

const dayFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
const timeFormat = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' })

export function History() {
  const entries = useHistory()
  const recording = useHistoryEnabled()
  const [selected, setSelected] = useState<HistoryAction | null>(null)
  const days = groupHistory(entries)

  return <WindowFrame title="History">
    <ScreenHeading>Recent history</ScreenHeading>
    <div className="history-controls" role="group" aria-label="History controls">
      <label className="history-recording">
        <span>Record history</span>
        <input name="history-enabled" type="checkbox" role="switch" className="mode-switch" checked={recording} data-on={recording}
          onChange={() => bridge.setHistoryEnabled(!recording)} />
      </label>
      <ConfirmAction label="Clear history" question="Clear history?" confirmLabel="Clear" disabled={entries.length === 0}
        onConfirm={() => bridge.clearHistory()} />
    </div>
    {days.length === 0 ? <div className="history-empty">
      <HistoryIcon size={44} strokeWidth={1.3} aria-hidden="true" />
      <h2>No activity yet</h2>
      <p>{isDesktop ? 'Your Remapping activity will appear here.' : 'History is recorded in the Mac app.'}</p>
    </div> : <>
      <div className="history-days">{days.map((day) => <section key={day.key} aria-labelledby={`history-${day.key}`}>
        <h2 id={`history-${day.key}`} className="history-date"><time dateTime={new Date(day.date).toISOString()}>{dayFormat.format(day.date)}</time></h2>
        <ul className="history-list">{day.actions.map((action) => <li key={historyActionKey(action.entry)}><HistoryItem action={action}
          selected={selected !== null && historyActionKey(selected.entry) === historyActionKey(action.entry) && selected.lastUsedAt === action.lastUsedAt}
          onOpen={() => setSelected(action)} /></li>)}</ul>
      </section>)}</div>
    </>}
    <HistoryCard action={selected} onClose={() => setSelected(null)} />
  </WindowFrame>
}

function HistoryItem({ action, selected, onOpen }: { action: HistoryAction; selected: boolean; onOpen: () => void }) {
  const { entry, count, lastUsedAt } = action
  return <button type="button" className="history-action" aria-haspopup="dialog" data-selected={selected} onClick={onOpen}>
      <AppIcon app={entry.to} size={36} />
      <span className="history-action-name">{entry.action.split(' → ')[0]}<span className="sr-only"> in {APPS[entry.to].name}</span>{count > 1 && <span className="use-count">×{count}</span>}</span>
      <time dateTime={new Date(lastUsedAt).toISOString()}>{timeFormat.format(lastUsedAt)}</time>
  </button>
}
