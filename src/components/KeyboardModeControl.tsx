import { ChevronDown, Keyboard } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { desktopCommand, type DesktopStatus } from '@/bridge/desktop'
import { setPreviewPreferences, usePreviewPreferences } from '@/bridge/preview'
import type { Deck } from '@/lib/deck'
import { Button } from './ui/button'
import { SelectField } from './ui/select'

/** A keycap: flat top face over a thicker bottom edge, same language as the Collection art. */
function Keycap({ x, y, label, tone, rotate = 0, size = 44 }: { x: number; y: number; label: string; tone: 'plain' | 'brand'; rotate?: number; size?: number }) {
  const face = tone === 'brand' ? '#b787f2' : '#ffffff'
  const edge = tone === 'brand' ? '#9a68dd' : '#d8d5e3'
  return <g transform={`rotate(${rotate} ${x + size / 2} ${y + size / 2})`}>
    <rect x={x} y={y + 5} width={size} height={size} rx="10" fill={edge} />
    <rect x={x} y={y} width={size} height={size} rx="10" fill={face} stroke={edge} strokeWidth={tone === 'plain' ? 2 : 0} />
    <text x={x + size / 2} y={y + size / 2} dy="0.36em" textAnchor="middle" className={`art-label is-${tone}`}>{label}</text>
  </g>
}

/** Solid four-point star, shown only on the selected mode; the waist is a third of its reach so it reads at small sizes.
 * Rotation is baked into the points: a transform attribute would fight the CSS pop-in scale and throw the star off its spot. */
const Sparkle = ({ x, y, r = 10, rotate = 0 }: { x: number; y: number; r?: number; rotate?: number }) => {
  const w = r / 3
  const t = rotate * Math.PI / 180
  const points = [[0, -r], [w, -w], [r, 0], [w, w], [0, r], [-w, w], [-r, 0], [-w, -w]]
    .map(([px, py]) => `${(x + px * Math.cos(t) - py * Math.sin(t)).toFixed(2)},${(y + px * Math.sin(t) + py * Math.cos(t)).toFixed(2)}`).join(' ')
  return <polygon className="art-sparkle" points={points} fill="#c6d422" />
}

/** Learning: a hint card shows the new key and you press it yourself. Remapping: your old key turns into the new one. */
function ModeIllustration({ mode, targetKeys }: { mode: 'learn' | 'remap'; targetKeys: string }) {
  return <svg className={`mode-art mode-art-${mode}`} viewBox="0 0 168 112" aria-hidden="true" focusable="false">
    <ellipse className="art-ground" cx="84" cy="104" rx="64" ry="5" />
    {mode === 'learn' ? <>
      <Keycap x={14} y={50} label="K" tone="plain" rotate={-6} />
      <polygon points="84,74 98,78 70,90" fill="#c3a8e8" />
      <rect x="72" y="14" width="82" height="66" rx="12" fill="#c3a8e8" />
      <rect x="72" y="10" width="82" height="66" rx="12" fill="#ffffff" stroke="#ddcdf3" strokeWidth="2" />
      <Keycap x={84} y={22} label={targetKeys} tone="brand" size={38} />
      <rect x="130" y="28" width="14" height="4" rx="2" fill="#ddcdf3" />
      <rect x="130" y="38" width="10" height="4" rx="2" fill="#ece6f7" />
      <rect x="84" y="66" width="56" height="3" rx="1.5" fill="#ece6f7" />
      <Sparkle x={155} y={14} />
    </> : <>
      <Keycap x={26} y={34} label="K" tone="plain" rotate={-6} />
      <g className="art-target"><Keycap x={98} y={34} label={targetKeys} tone="brand" rotate={6} /></g>
      {/* When selected, a pulse travels K → S along these dots: the key is handed over for you. */}
      <circle className="art-dot" style={{ '--i': 0 } as React.CSSProperties} cx="74" cy="60" r="2.5" fill="#ddcdf3" />
      <circle className="art-dot" style={{ '--i': 1 } as React.CSSProperties} cx="84" cy="60" r="2.5" fill="#c3a8e8" />
      <circle className="art-dot" style={{ '--i': 2 } as React.CSSProperties} cx="94" cy="60" r="2.5" fill="#b787f2" />
      <Sparkle x={146} y={24} rotate={15} />
    </>}
  </svg>
}

export function KeyboardModeControl({ status, deck }: { status: DesktopStatus | null; deck: Deck }) {
  const preview = usePreviewPreferences()
  const mode = status?.interactionMode ?? preview.mode
  const enabled = status ? status.keyboardMode === 'figma' : preview.enabled
  const targetKeys = deck.to === 'photoshop' ? '⌘T' : 'S'

  return <>
    <div className="section-title-row">
      <h2 id="mode-title" className="section-title">Mode</h2>
      <span className="mode-state" aria-hidden="true">{enabled ? 'On' : 'Off'}</span>
      {/* The native app is the source of truth: the look follows `enabled`, and a click asks for the opposite of it,
          so a missed update can never leave the switch looking or acting out of step. */}
      <input id="mode-enabled" name="mode-enabled" type="checkbox" role="switch" checked={enabled} data-on={enabled} className="mode-switch" aria-labelledby="mode-title"
        onChange={() => status ? desktopCommand('setKeyboardMode', enabled ? 'native' : 'figma') : setPreviewPreferences({ enabled: !enabled })} />
    </div>
    <fieldset className="settings-panel mode-panel">
    <legend className="sr-only">How shortcuts work</legend>
    <div className="mode-choice-grid">
      {([{ id: 'learn', label: 'Learning' }, { id: 'remap', label: 'Remapping' }] as const).map((choice) => {
        const select = () => {
          if (mode === choice.id) return
          if (status) desktopCommand('setInteractionMode', choice.id)
          else setPreviewPreferences({ mode: choice.id })
        }
        return <label className="mode-choice" key={choice.id} data-selected={mode === choice.id}>
        {/* onClick as well: it fires even when the page already shows this choice as checked. */}
        <input type="radio" name="interaction-mode" className="sr-only" value={choice.id} checked={mode === choice.id}
          onChange={select} onClick={select} />
        <ModeIllustration mode={choice.id} targetKeys={targetKeys} />
        <span className="mode-choice-title">{choice.label}</span>
      </label>})}
    </div>
    {status && !status.accessibility && <div className="mode-notice" role="status"><span>Accessibility access needed</span><Button type="button" onClick={() => desktopCommand('requestPermission')}>Allow access</Button></div>}
    {status?.secureInput && <p className="mode-notice" role="status">Keyboard input protected</p>}
    {status?.error && <p className="mode-notice" role="alert">{status.error}</p>}
  </fieldset>
  </>
}

const SWITCH_KEYS = [
  { id: 'tripleCommand', label: '⌘ ×3' },
  { id: 'controlShiftSpace', label: '⌃⇧Space' },
  { id: 'controlOptionBackslash', label: '⌃⌥\\' },
  { id: 'controlOptionReturn', label: '⌃⌥Return' },
] as const

export function ModeHotKeyPicker({ status }: { status: DesktopStatus }) {
  const id = useId()
  const [chosen, setChosen] = useState(status.modeHotKey)
  const picker = useRef<HTMLDetailsElement>(null)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) return
    // A press anywhere outside the picker closes it, like the other menus. Radix menus portal out, so skip those.
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Element
      if (!picker.current?.contains(target) && !target.closest?.('.select-menu')) picker.current?.removeAttribute('open')
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])
  return <details ref={picker} className="shortcut-picker" onToggle={(event) => setOpen(event.currentTarget.open)}>
    <summary><Keyboard size={20} aria-hidden="true" /><span>Turn on / off</span><kbd>{status.modeHotKeyLabel}</kbd><ChevronDown className="shortcut-chevron" size={18} aria-hidden="true" /></summary>
    <form aria-label="Turn on / off" onSubmit={(event) => { event.preventDefault(); desktopCommand('setModeHotKey', chosen) }}>
      <label htmlFor={id} className="sr-only">Turn on / off</label>
      <SelectField id={id} name="switch-shortcut" label="Turn on / off" value={chosen}
        options={SWITCH_KEYS.map(key => ({ value: key.id, label: key.label }))}
        onChange={(value) => setChosen(value as DesktopStatus['modeHotKey'])} />
      <Button type="submit" disabled={chosen === status.modeHotKey}>Apply</Button>
      {status.modeHotKeyError && <p role="alert" className="mode-notice">{status.modeHotKeyError}</p>}
    </form>
  </details>
}
