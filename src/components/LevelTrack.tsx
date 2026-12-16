import type { CSSProperties } from 'react'
import { LEVEL_NAMES, milestones } from '@/lib/collection'
import type { AppId } from '@/lib/deck'
import { LevelArt } from './LevelArt'

// x, y, colour role, rotation. Pieces burst out from behind the tower each time the page opens.
const CONFETTI = [
  [18, 22, 'fill', 18], [36, 8, 'accent', -24], [46, 36, 'ink', 40], [30, 52, 'soft', 10],
  [142, 14, 'ink', -30], [162, 34, 'fill', 20], [152, 48, 'accent', 60], [176, 60, 'soft', -12],
  [8, 76, 'accent', 30], [190, 92, 'fill', -40],
] as const
const ORIGIN = { x: 100, y: 64 }

/** The level you are on, drawn large; the one before peeks in, the next one waits in grey. */
export function LevelTrack({ app, id, name, unlocked, total }: { app: AppId; id: string; name: string; unlocked: number; total: number }) {
  const stops = milestones(total)
  const level = stops.filter((count) => unlocked >= count).length
  const done = level >= stops.length
  const goal = stops[level] ?? total
  return <section className="level-hero" aria-labelledby={id}>
    <div className="level-stage">
      {level > 0 && <LevelArt app={app} level={level - 1} tone="past" className="level-peek is-before" />}
      <div className="level-main">
        <svg className="level-confetti" viewBox="0 0 200 110" aria-hidden="true" focusable="false">
          {CONFETTI.map(([x, y, role, rotate], index) => <g key={`${x}-${y}`} className="confetti-piece"
            style={{ '--dx': `${ORIGIN.x - x}px`, '--dy': `${ORIGIN.y - y}px`, '--i': index } as CSSProperties}>
            <rect x={x} y={y} width="6" height="3" rx="1" style={{ fill: `var(--c-${role})` }} transform={`rotate(${rotate} ${x + 3} ${y + 1.5})`} />
          </g>)}
        </svg>
        <LevelArt app={app} level={level} tone="current" className="level-art" />
        <span className="level-badge" aria-hidden="true">{unlocked} / {goal}</span>
      </div>
      {!done && <LevelArt app={app} level={level + 1} tone="next" className="level-peek is-after" />}
    </div>
    <h2 id={id}>{LEVEL_NAMES[level]}</h2>
    <progress className="sr-only" max={Math.max(goal, 1)} value={unlocked}
      aria-label={done ? `${name}: all ${total} collected` : `${name}: ${unlocked} of ${goal} toward ${LEVEL_NAMES[level + 1]}`} />
  </section>
}
