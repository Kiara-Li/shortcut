import { ArrowRight, ChevronDown, Keyboard, MousePointer2 } from 'lucide-react'
import { useId, useState } from 'react'
import { desktopCommand, type DesktopStatus } from '@/bridge/desktop'
import { setPreviewPreferences, usePreviewPreferences } from '@/bridge/preview'
import type { Deck } from '@/lib/deck'
import { Button } from './ui/button'
import { SelectField } from './ui/select'

function ModeIllustration({ mode, targetKeys }: { mode: 'learn' | 'remap'; targetKeys: string }) {
  return <span className={`mode-art mode-art-${mode}`} aria-hidden="true">
    <span className="art-key art-source">K</span>
    {mode === 'learn' ? <>
      <span className="art-hint"><span className="art-hint-line" /><span>{targetKeys}</span><span className="art-hint-lines"><i /><i /></span></span>
      <MousePointer2 className="art-cursor" size={27} strokeWidth={1.6} />
    </> : <>
      <span className="art-connector"><ArrowRight size={24} strokeWidth={2} /></span>
      <span className="art-key art-target">{targetKeys}</span>
    </>}
  </span>
}

export function KeyboardModeControl({ status, deck }: { status: DesktopStatus | null; deck: Deck }) {
  const preview = usePreviewPreferences()
  const mode = status?.interactionMode ?? preview.mode
  const enabled = status ? status.keyboardMode === 'figma' : preview.enabled
  const targetKeys = deck.to === 'photoshop' ? '⌘T' : 'S'

  return <fieldset className="settings-panel mode-panel">
    <legend className="sr-only">Shortcut mode</legend>
    <div className="mode-choice-grid">
      {([{ id: 'learn', label: 'Learning' }, { id: 'remap', label: 'Remapping' }] as const).map((choice) => <label className="mode-choice" key={choice.id}>
        <input type="radio" name="interaction-mode" className="sr-only" value={choice.id} checked={mode === choice.id}
          onChange={() => status ? desktopCommand('setInteractionMode', choice.id) : setPreviewPreferences({ mode: choice.id })} />
        <ModeIllustration mode={choice.id} targetKeys={targetKeys} />
        <span className="mode-choice-title">{choice.label}</span>
      </label>)}
    </div>
    <div className="mode-footer">
      <label htmlFor="figma-mode">Figma Mode</label>
      <span className="mode-state" aria-hidden="true">{enabled ? 'On' : 'Off'}</span>
      <input id="figma-mode" name="figma-mode" type="checkbox" role="switch" checked={enabled} className="mode-switch"
        onChange={(event) => status ? desktopCommand('setKeyboardMode', event.target.checked ? 'figma' : 'native') : setPreviewPreferences({ enabled: event.target.checked })} />
    </div>
    {status && !status.accessibility && <div className="mode-notice" role="status"><span>Accessibility access needed</span><Button type="button" onClick={() => desktopCommand('requestPermission')}>Allow access</Button></div>}
    {status?.secureInput && <p className="mode-notice" role="status">Keyboard input protected</p>}
    {status?.error && <p className="mode-notice" role="alert">{status.error}</p>}
  </fieldset>
}

const SWITCH_KEYS = [
  { id: 'tripleCommand', label: '⌘⌘⌘' },
  { id: 'controlShiftSpace', label: '⌃⇧Space' },
  { id: 'controlOptionBackslash', label: '⌃⌥\\' },
  { id: 'controlOptionReturn', label: '⌃⌥Return' },
] as const

export function ModeHotKeyPicker({ status }: { status: DesktopStatus }) {
  const id = useId()
  const [chosen, setChosen] = useState(status.modeHotKey)
  return <details className="shortcut-picker">
    <summary><Keyboard size={20} aria-hidden="true" /><span>Toggle Figma Mode</span><kbd>{status.modeHotKeyLabel}</kbd><ChevronDown className="shortcut-chevron" size={18} aria-hidden="true" /></summary>
    <form aria-label="Toggle Figma Mode shortcut" onSubmit={(event) => { event.preventDefault(); desktopCommand('setModeHotKey', chosen) }}>
      <label htmlFor={id} className="sr-only">Toggle Figma Mode shortcut</label>
      <SelectField id={id} name="switch-shortcut" label="Toggle Figma Mode shortcut" value={chosen}
        options={SWITCH_KEYS.map(key => ({ value: key.id, label: key.label }))}
        onChange={(value) => setChosen(value as DesktopStatus['modeHotKey'])} />
      <Button type="submit" disabled={chosen === status.modeHotKey}>Apply</Button>
      {status.modeHotKeyError && <p role="alert" className="mode-notice">{status.modeHotKeyError}</p>}
    </form>
  </details>
}
