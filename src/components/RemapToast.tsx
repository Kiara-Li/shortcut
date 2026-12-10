import { useCallback } from 'react'
import { desktopCommand, isOverlay } from '@/bridge/desktop'
import type { ShowCardRequest } from '@/bridge'
import type { Lookup } from '@/lib/deck'
import { ShortcutNotice } from './ShortcutNotice'
import { useNoticeLifecycle } from './useNoticeLifecycle'

/** A key-to-key receipt; no learning task or completion state. Sent receipts stay long enough for the K → S pass to finish. */
export function RemapToast({ lookup, result, onClose }: {
  lookup: Lookup; result: ShowCardRequest['remapResult']; onClose: () => void
}) {
  const lifecycle = useNoticeLifecycle({ completed: false, timeout: result === 'sent' ? 1800 : 2600, onClose })
  const measure = useCallback((height: number) => { if (isOverlay) desktopCommand('setHintHeight', height + 32) }, [])
  return <ShortcutNotice card={lookup.kind === 'card' ? lookup.card : null} pressed={lookup.pressed}
    {...lifecycle} remap result={result} onClose={onClose} onMeasure={measure} topLayer />
}
