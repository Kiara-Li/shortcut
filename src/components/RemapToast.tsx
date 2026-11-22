import { useCallback } from 'react'
import { desktopCommand, isOverlay } from '@/bridge/desktop'
import type { ShowCardRequest } from '@/bridge'
import type { Lookup } from '@/lib/deck'
import { ShortcutNotice } from './ShortcutNotice'
import { useNoticeLifecycle } from './useNoticeLifecycle'

/** Same waiting surface as Learning; no completion state or learning task. */
export function RemapToast({ lookup, result, onClose }: {
  lookup: Lookup; result: ShowCardRequest['remapResult']; onClose: () => void
}) {
  const lifecycle = useNoticeLifecycle({ completed: false, timeout: result === 'sent' ? 1400 : 4500, onClose })
  const measure = useCallback((height: number) => { if (isOverlay) desktopCommand('setHintHeight', height + 32) }, [])
  return <ShortcutNotice card={lookup.kind === 'card' ? lookup.card : null} pressed={lookup.pressed}
    {...lifecycle} remap result={result} onClose={onClose} onMeasure={measure} topLayer />
}
