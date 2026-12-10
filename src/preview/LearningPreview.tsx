import { Check, CornerDownLeft, RotateCcw } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { BrandMark } from '@/components/BrandMark'
import { ShortcutNotice } from '@/components/ShortcutNotice'
import { DECKS, parseCombo } from '@/lib/deck'
import './learning-preview.css'

type Phase = 'waiting' | 'complete' | 'leaving' | 'hidden'
type Example = {
  id: string; action: string; pressed: string; target: string | null
  code?: string; shift?: boolean; difference: string; detail: string; alternative?: string
}
const EXAMPLES: Example[] = [
  { id: 'scale', action: 'Scale', pressed: 'K', target: 'S', code: 'KeyS',
    difference: 'Strokes scale only with “Scale Strokes & Effects” on. Figma scales them automatically.',
    detail: 'Select an object, press S, then drag to resize. Click once before dragging to change the origin.' },
  { id: 'artboard', action: 'Artboard', pressed: 'F', target: '⇧ O', code: 'KeyO', shift: true,
    difference: 'Artboards define an area, not a container. No auto layout or nested layers.',
    detail: 'A Figma frame contains layers. An Illustrator artboard sets the design area without changing the layer hierarchy.' },
  { id: 'outline', action: 'Outline stroke', pressed: '⌘ ⌥ O', target: null,
    difference: 'Figma uses one command for strokes and text. Illustrator separates them.',
    detail: 'For text, use Type → Create Outlines. For strokes, use Object → Path → Outline Stroke.',
    alternative: 'Object → Path → Outline Stroke' },
]

function LearningNotice({ example, phase, repeat, onDismiss, onInteraction }: {
  example: Example; phase: Phase; repeat: boolean; onDismiss: () => void; onInteraction: (active: boolean) => void
}) {
  // Optional constrained-viewport check uses the real popover and measurement.
  const panelCheck = new URLSearchParams(window.location.search).has('panel')
  const [panelHeight, setPanelHeight] = useState(0)
  const measure = useCallback((height: number) => setPanelHeight(height + 32), [])
  const id = example.id === 'artboard' ? 'frame' : example.id === 'outline' ? 'outline-stroke' : example.id
  const card = DECKS.find((deck) => deck.to === 'illustrator')?.cards.find((item) => item.id === id) ?? null
  return <div className="review-notice-wrapper" data-panel-height={panelHeight || undefined}><ShortcutNotice card={card} pressed={parseCombo(card?.fromKeys ?? example.pressed)}
    phase={phase === 'hidden' ? 'waiting' : phase} completed={phase === 'complete' || phase === 'leaving'} repeat={repeat}
    onClose={onDismiss} onInteraction={onInteraction} topLayer={panelCheck} onMeasure={panelCheck ? measure : undefined} /></div>
}

/** Same-key card (V → V): shown once, already finished, on its first press. */
function SameKeySample() {
  const card = DECKS.find((deck) => deck.to === 'illustrator')?.cards.find((item) => item.fromKeys === item.toKeys) ?? null
  return <div className="review-notice-wrapper"><ShortcutNotice card={card} pressed={parseCombo(card?.fromKeys ?? 'V')} completed phase="complete"
    note="Same key in Illustrator." onClose={() => {}} /></div>
}

/** The Remapping receipt for the same example, so all notification states can be reviewed in one place. */
function RemapSample({ example }: { example: Example }) {
  const id = example.id === 'artboard' ? 'frame' : example.id === 'outline' ? 'outline-stroke' : example.id
  const card = DECKS.find((deck) => deck.to === 'illustrator')?.cards.find((item) => item.id === id) ?? null
  return <div className="review-notice-wrapper"><ShortcutNotice card={card} pressed={parseCombo(card?.fromKeys ?? example.pressed)} remap
    result={card?.toKeys ? 'sent' : undefined} onClose={() => {}} /></div>
}

export default function LearningPreview() {
  const [exampleId, setExampleId] = useState('scale')
  const [phase, setPhase] = useState<Phase>('waiting')
  const [playing, setPlaying] = useState(false)
  const [interacting, setInteracting] = useState(false)
  const [announcement, setAnnouncement] = useState('')
  const [showRemap, setShowRemap] = useState(false)
  const [repeat, setRepeat] = useState(false)
  const [showSameKey, setShowSameKey] = useState(false)
  const replay = useRef<HTMLButtonElement>(null)
  const noticeRegion = useRef<HTMLDivElement>(null)
  const example = EXAMPLES.find((item) => item.id === exampleId)!

  const dismiss = useCallback(() => {
    if (noticeRegion.current?.contains(document.activeElement)) replay.current?.focus()
    setPhase('hidden'); setPlaying(false); setInteracting(false)
    setAnnouncement('Learning prompt dismissed.')
  }, [])
  const complete = useCallback(() => {
    setPhase('complete'); setPlaying(true)
    setAnnouncement(`${example.action} completed. ${example.difference}`)
  }, [example])
  const reset = () => {
    setPhase('waiting'); setPlaying(false); setInteracting(false)
    setAnnouncement(`${example.action}. Press ${example.target ?? 'no direct shortcut'}.`)
  }

  useEffect(() => {
    document.title = 'Learning · Crosskey preview'
  }, [])
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // Preview keyboard input stays in this page and never reaches native bridging.
      if (event.target instanceof Element && event.target.closest('input, select, textarea, [contenteditable="true"]')) return
      if (event.key === 'Escape') { dismiss(); return }
      if (phase !== 'waiting' || !example.target || event.repeat || event.isComposing) return
      if (event.code === example.code && event.shiftKey === !!example.shift && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault(); complete()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase, example, complete, dismiss])
  useEffect(() => {
    if (!playing || interacting || phase !== 'complete') return
    // Leave time to read the newly revealed difference; keyboard focus pauses it.
    const timer = window.setTimeout(() => setPhase('leaving'), 6500)
    return () => window.clearTimeout(timer)
  }, [playing, interacting, phase])
  useEffect(() => {
    if (phase !== 'leaving') return
    // State completion never depends on animationend: reduced motion works too.
    const timer = window.setTimeout(dismiss, 240)
    return () => window.clearTimeout(timer)
  }, [phase, dismiss])

  const chooseExample = (id: string) => {
    setExampleId(id); setPhase('waiting'); setPlaying(false); setInteracting(false)
    setAnnouncement('')
  }

  return <main className="learning-review">
    <header className="review-header">
      <a href={`${window.location.pathname}#/settings`} className="review-wordmark"><BrandMark />Crosskey</a>
      <span className="review-status"><i /> Design preview</span>
    </header>
    <div className="review-layout">
      <aside className="review-sidebar">
        <p className="review-eyebrow">LEARNING</p>
        <h1>Learning prompts</h1>
        <fieldset className="review-examples">
          <legend>Examples</legend>
          {EXAMPLES.map((item) => <button type="button" key={item.id} aria-pressed={item.id === exampleId}
            onClick={() => chooseExample(item.id)}><span>{item.action}</span><span className="review-choice-dot" /></button>)}
        </fieldset>
        <div className="review-note">
          <span className="review-note-line" />
          <p>Uses the app’s notification component.</p>
        </div>
      </aside>

      <section className="review-main" aria-label="Learning notification preview">
        <div className="review-stage-heading"><span>Figma <span aria-hidden="true">→</span> Illustrator</span><span>Notification · 360 px</span></div>
        <div className="review-stage" tabIndex={0} aria-label={`Interactive preview. ${example.target ? `Press ${example.target} to complete.` : 'No direct shortcut for this action.'}`}>
          <div className="review-stage-label" aria-hidden="true"><span /><span />WORKSPACE</div>
          <div className="review-notice-position" ref={noticeRegion} role="region" aria-label="Learning notifications">
            {showRemap ? <RemapSample example={example} /> : showSameKey ? <SameKeySample />
              : phase !== 'hidden' && <LearningNotice key={example.id + repeat} example={example} phase={phase} repeat={repeat} onDismiss={dismiss} onInteraction={setInteracting} />}
          </div>
          <div className="review-stage-caption">
            {phase === 'hidden' ? <><Check size={18} /><span>Back to work.</span></>
              : example.target ? <><CornerDownLeft size={18} /><span>Click the workspace, then press <strong>{example.target}</strong> to try it</span></>
                : <><span className="review-caption-dot" /><span>No completion state without a shortcut to verify.</span></>}
          </div>
        </div>

        <div className="review-playback" aria-label="Preview state controls">
          <div className="review-state-controls">
            <button type="button" aria-pressed={!showRemap && !showSameKey && phase === 'waiting'} onClick={() => { setShowRemap(false); setShowSameKey(false); setRepeat(false); reset() }}><span>01</span>Waiting</button>
            <button type="button" disabled={!example.target} aria-pressed={!showRemap && !showSameKey && !repeat && phase === 'complete'}
              onClick={() => { setShowRemap(false); setShowSameKey(false); setRepeat(false); setPhase('complete'); setPlaying(true); setAnnouncement(`${example.action} completed. ${example.difference}`) }}><span>02</span>Complete</button>
            <button type="button" disabled={!example.target} aria-pressed={phase === 'leaving' || phase === 'hidden'}
              onClick={() => { setShowRemap(false); setPhase('leaving'); setPlaying(false) }}><span>03</span>Dismiss</button>
            <button type="button" aria-pressed={showRemap} onClick={() => { setShowSameKey(false); setShowRemap(true) }}><span>04</span>Remapping</button>
            <button type="button" disabled={!example.target} aria-pressed={!showRemap && !showSameKey && repeat && phase === 'complete'}
              onClick={() => { setShowRemap(false); setShowSameKey(false); setRepeat(true); setPhase('complete'); setPlaying(false) }}><span>05</span>Again</button>
            <button type="button" aria-pressed={showSameKey} onClick={() => { setShowRemap(false); setShowSameKey(true) }}><span>06</span>Same key</button>
          </div>
          <button type="button" className="review-replay" ref={replay} onClick={reset}><RotateCcw size={15} />Replay</button>
        </div>
      </section>
    </div>
    <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">{announcement}</p>
  </main>
}
