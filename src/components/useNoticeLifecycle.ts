import { useEffect, useState } from 'react'
import type { NoticePhase } from './ShortcutNotice'

/** Timers advance state independently of CSS, including with reduced motion. */
export function useNoticeLifecycle({ completed, timeout, onClose }: {
  completed: boolean; timeout: number | null; onClose: () => void
}) {
  const [leaving, setLeaving] = useState(false)
  const [interacting, setInteracting] = useState(false)
  useEffect(() => {
    if (timeout === null || interacting || leaving) return
    const timer = window.setTimeout(() => setLeaving(true), timeout)
    return () => window.clearTimeout(timer)
  }, [timeout, interacting, leaving, completed])
  useEffect(() => {
    if (!leaving) return
    const timer = window.setTimeout(onClose, 560)
    return () => window.clearTimeout(timer)
  }, [leaving, onClose])
  return { phase: (leaving ? 'leaving' : completed ? 'complete' : 'waiting') as NoticePhase, onInteraction: setInteracting }
}
