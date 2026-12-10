import { Presentation, RotateCcw } from 'lucide-react'
import { bridge, usePair } from '@/bridge'
import { isDesktop, useDesktopStatus } from '@/bridge/desktop'
import { resetPreviewPreferences } from '@/bridge/preview'
import { ConfirmAction } from '@/components/ConfirmAction'
import { KeyboardModeControl, ModeHotKeyPicker } from '@/components/KeyboardModeControl'
import { PairForm, SourceAppField } from '@/components/PairForm'
import { ScreenHeading, WindowFrame } from '@/components/WindowFrame'
import type { Deck } from '@/lib/deck'

export function Settings({ deck }: { deck: Deck }) {
  const pair = usePair() ?? { from: deck.from, to: deck.to }
  const status = useDesktopStatus()

  return <WindowFrame title="Settings">
    <ScreenHeading>Settings</ScreenHeading>
    <div className="settings-stack">
      <section aria-labelledby="mode-title">
        <KeyboardModeControl status={status} deck={deck} />
      </section>
      <section aria-labelledby="source-title">
        <h2 id="source-title" className="section-title">App you’re coming from</h2>
        <div className="settings-panel">
          <SourceAppField from={pair.from} />
        </div>
      </section>
      <section aria-labelledby="app-title">
        <h2 id="app-title" className="section-title">App you’re using</h2>
        <div className="settings-panel">
          <PairForm initial={pair} onSubmit={(next) => bridge.setPair(next)} />
        </div>
      </section>
      <div className="settings-utilities">
        {status && <ModeHotKeyPicker key={status.modeHotKey} status={status} />}
        <div className="settings-reset-row">
          <span><Presentation size={20} aria-hidden="true" />Demo progress</span>
          <span className="settings-row-actions">
            <ConfirmAction label="Save" question="Save current progress for demos?" confirmLabel="Save" onConfirm={() => bridge.saveDemo()} />
            <ConfirmAction label="Restore" question="Go back to the saved demo progress?" confirmLabel="Restore"
              disabled={!bridge.hasDemo()} onConfirm={() => bridge.restoreDemo()} />
          </span>
        </div>
        <div className="settings-reset-row">
          <span><RotateCcw size={20} aria-hidden="true" />Reset data</span>
          <ConfirmAction label="Reset" question="Reset all data?" confirmLabel="Reset" onConfirm={() => {
            bridge.resetAll()
            if (!isDesktop) resetPreviewPreferences()
          }} />
        </div>
      </div>
    </div>
  </WindowFrame>
}
