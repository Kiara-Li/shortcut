import { LEVEL_NAMES, milestones } from '@/lib/collection'
import { LevelArt } from './LevelArt'

const CONFETTI = [
  [18, 22, '#b787f2', 18], [36, 8, '#c6d422', -24], [46, 36, '#6500ff', 40], [30, 52, '#ddcdf3', 10],
  [142, 14, '#6500ff', -30], [162, 34, '#b787f2', 20], [152, 48, '#c6d422', 60], [176, 60, '#ddcdf3', -12],
  [8, 76, '#c6d422', 30], [190, 92, '#b787f2', -40],
] as const

/** The level you are on, drawn large; the one before peeks in lilac, the next one waits in grey. */
export function LevelTrack({ id, app, unlocked, total }: { id: string; app: string; unlocked: number; total: number }) {
  const stops = milestones(total)
  const level = stops.filter((count) => unlocked >= count).length
  const done = level >= stops.length
  const goal = stops[level] ?? total
  return <section className="level-hero" aria-labelledby={id}>
    <div className="level-stage">
      {level > 0 && <LevelArt tone="past" className="level-peek is-before" />}
      <div className="level-main">
        <svg className="level-confetti" viewBox="0 0 200 110" aria-hidden="true" focusable="false">
          {CONFETTI.map(([x, y, fill, rotate]) => <rect key={`${x}-${y}`} x={x} y={y} width="6" height="3" rx="1" fill={fill} transform={`rotate(${rotate} ${x + 3} ${y + 1.5})`} />)}
        </svg>
        <LevelArt tone="current" className="level-art" />
        <span className="level-badge" aria-hidden="true">{unlocked} / {goal}</span>
      </div>
      {!done && <LevelArt tone="next" className="level-peek is-after" />}
    </div>
    <h2 id={id}>{LEVEL_NAMES[level]}</h2>
    <progress className="sr-only" max={Math.max(goal, 1)} value={unlocked}
      aria-label={done ? `${app}: all ${total} collected` : `${app}: ${unlocked} of ${goal} toward ${LEVEL_NAMES[level + 1]}`} />
  </section>
}
