import type { Original } from '@/lib/collection'

/** A hidden target-only shortcut: only its riddle shows until it is found. */
export function OriginalCard({ original }: { original: Original }) {
  return <article className="original-card" aria-label={`Hidden shortcut. ${original.riddle}`}>
    <span className="original-medal" aria-hidden="true"><span>?</span></span>
    <p className="original-riddle">{original.riddle}</p>
  </article>
}
