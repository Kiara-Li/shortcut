import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { Check } from 'lucide-react'
import type { Challenge } from '@/lib/challenges'
import { ChallengeBadge } from './HiddenChallenge'
import '@/styles/challenge.css'

export type ChallengePhase = 'ready' | 'releasing' | 'guide' | 'done'

// Release choreography (ms): press, hop, tuck, land with paper, then the steps pull open.
const RELEASE_MS = 1400
const PAPER = Array.from({ length: 14 }, (_, i) => {
  const angle = (i / 14) * Math.PI * 2
  const reach = 48 + (i % 3) * 28
  return { dx: Math.round(Math.cos(angle) * reach - 40), dy: Math.round(Math.sin(angle) * reach * .7 + 24), r: i * 23, wide: i % 3 === 0,
    tone: ['fill', 'soft', 'ink', 'fill', 'soft', 'ink', 'accent'][i % 7] }
})

/** One notice from "group full" to "challenge done". Steps advance only from real key events reported by the host. */
export function ChallengeNotice({ app, groupLabel, challenge, released, step, onRelease, onLater, onClose, onMeasure, topLayer = false }: {
  app: string; groupLabel: string; challenge: Challenge; released: boolean; step: number
  onRelease: () => void; onLater: () => void; onClose: () => void; onMeasure?: (height: number) => void; topLayer?: boolean
}) {
  const ref = useRef<HTMLElement>(null)
  const steps = challenge.steps ?? []
  const finished = steps.length > 0 && step >= steps.length
  const [phase, setPhase] = useState<ChallengePhase>(released ? 'releasing' : 'ready')
  const [leaving, setLeaving] = useState(false)
  const shown: ChallengePhase = finished ? 'done' : phase
  const supportsPopover = topLayer && 'showPopover' in HTMLElement.prototype

  useEffect(() => {
    if (phase !== 'releasing') return
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const timer = window.setTimeout(() => setPhase('guide'), reduced ? 0 : RELEASE_MS)
    return () => window.clearTimeout(timer)
  }, [phase])

  // Done stays long enough to read the takeaway, then folds away on its own.
  useEffect(() => {
    if (shown !== 'done' || leaving) return
    const timer = window.setTimeout(() => setLeaving(true), 5000)
    return () => window.clearTimeout(timer)
  }, [shown, leaving])
  useEffect(() => {
    if (!leaving) return
    const timer = window.setTimeout(onClose, 240)
    return () => window.clearTimeout(timer)
  }, [leaving, onClose])

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    if (supportsPopover && !element.matches(':popover-open')) element.showPopover()
    if (!onMeasure) return
    const measure = () => onMeasure(Math.ceil(Math.max(element.offsetHeight, element.scrollHeight + 2)))
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    for (const child of element.children) observer.observe(child)
    measure()
    return () => observer.disconnect()
  }, [supportsPopover, onMeasure, shown])

  function release() {
    if (phase !== 'ready') return
    onRelease()
    setPhase('releasing')
  }
  function later() { onLater(); setLeaving(true) }

  const guiding = shown === 'guide' || shown === 'releasing'
  const context = shown === 'done' ? challenge.name : shown === 'guide' ? `Your turn in ${app}` : `${groupLabel} complete!`
  const title = shown === 'done' ? 'Unleashed!' : shown === 'guide' ? challenge.name : 'Hidden challenge unlocked'

  return <article ref={ref} popover={supportsPopover ? 'manual' : undefined} aria-labelledby="challenge-title"
    className={`challenge-notice${leaving ? ' is-leaving' : ''}`} data-phase={shown}>
    <div className="challenge-notice-row">
      <div className="challenge-notice-wording" key={shown === 'guide' || shown === 'done' ? shown : 'ready'}>
        <p className="challenge-notice-context">{context}</p>
        <h2 id="challenge-title">{title}</h2>
      </div>
      <span className="challenge-notice-medal">
        {shown === 'done' && <svg className="challenge-rays" viewBox="0 0 96 96" fill="none" aria-hidden="true"><path d="M16 28l-7-5M27 13l-3-8M75 17l5-6M84 35l8-2M81 68l7 4M14 66l-8 3" /></svg>}
        <ChallengeBadge icon={challenge.icon} className="challenge-notice-badge" />
      </span>
    </div>

    {(shown === 'ready' || shown === 'releasing') && <div className="challenge-actions" inert={shown === 'releasing'}>
      <button type="button" className="is-primary" onClick={release}>Release</button>
      <button type="button" onClick={later}>Later</button>
    </div>}

    {guiding && <div className="challenge-guide" aria-hidden={shown === 'releasing'}>
      <div className="challenge-guide-inner">
        <ol className="challenge-steps" aria-label={`Steps in ${app}`}>
          {steps.map((item, index) => {
            const state = index < step ? 'done' : index === step ? 'current' : 'next'
            return <li key={index} data-state={state} style={{ '--i': index } as CSSProperties}
              aria-current={state === 'current' ? 'step' : undefined}>
              <span className="challenge-step-number">{state === 'done' ? <Check size={16} strokeWidth={3} aria-label="Done" /> : `${index + 1}.`}</span>
              <span>{item.text}</span>
              <kbd>{item.keys}</kbd>
            </li>
          })}
        </ol>
        <button type="button" className="challenge-guide-later" onClick={later}>Later</button>
      </div>
    </div>}

    {shown === 'done' && challenge.takeaway && <p className="challenge-takeaway">{challenge.takeaway}</p>}

    {shown === 'releasing' && <div className="challenge-paper" aria-hidden="true">
      {PAPER.map((piece, i) => <i key={i} data-tone={piece.tone} className={piece.wide ? 'is-wide' : undefined}
        style={{ '--i': i, '--dx': `${piece.dx}px`, '--dy': `${piece.dy}px`, '--r': `${piece.r}deg` } as CSSProperties} />)}
    </div>}
  </article>
}
