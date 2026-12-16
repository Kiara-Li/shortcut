import { useEffect, useRef, useState } from 'react'
import { cueAtTime, type Demo, type KeyCue } from './demos'
import { DemoKeyboard } from './DemoKeyboard'

type Player = {
  getCurrentTime(): number
  getPlayerState(): number
  getIframe(): HTMLIFrameElement
  mute(): void
  playVideo(): void
  pauseVideo(): void
  destroy(): void
}
type YouTubeApi = {
  Player: new (element: HTMLElement, options: {
    videoId: string; host: string; width: number; height: number
    playerVars: Record<string, number | string>
    events: { onReady: () => void; onStateChange: () => void; onError: () => void }
  }) => Player
}
declare global {
  interface Window { YT?: YouTubeApi; onYouTubeIframeAPIReady?: () => void }
}

let apiPromise: Promise<YouTubeApi> | undefined
let activePlayer: Player | undefined
function loadYouTube(): Promise<YouTubeApi> {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (!apiPromise) apiPromise = new Promise((resolve, reject) => {
    window.onYouTubeIframeAPIReady = () => {
      if (window.YT) resolve(window.YT)
    }
    const script = document.createElement('script')
    script.src = 'https://www.youtube.com/iframe_api'
    script.async = true
    script.onerror = () => { apiPromise = undefined; reject(new Error('YouTube could not load')) }
    document.head.append(script)
  })
  return apiPromise
}

export function DemoVideo({ demo }: { demo: Demo }) {
  const host = useRef<HTMLDivElement>(null)
  const [cue, setCue] = useState<KeyCue | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let disposed = false
    let player: Player | undefined
    let timer: number | undefined
    let inView = false
    let attemptedAutoplay = false
    let ready = false
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const container = host.current!
    const mount = document.createElement('div')

    const playWhenVisible = () => {
      if (!ready || !player || disposed || !inView || document.hidden || motion.matches || attemptedAutoplay) return
      attemptedAutoplay = true
      player.mute()
      player.playVideo()
    }
    const pause = () => {
      if (ready && player?.getPlayerState() === 1) player.pauseVideo()
    }
    const visibilityChanged = () => { if (document.hidden) pause(); else playWhenVisible() }
    const motionChanged = () => { if (motion.matches) pause(); else playWhenVisible() }
    document.addEventListener('visibilitychange', visibilityChanged)
    motion.addEventListener('change', motionChanged)
    const viewportObserver = new IntersectionObserver(entries => {
      inView = entries.some(entry => entry.intersectionRatio >= 0.6)
      if (inView) playWhenVisible()
      else pause()
    }, { threshold: [0, 0.6] })
    viewportObserver.observe(container)

    const sample = () => {
      if (!player || disposed || !demo.cues || document.hidden) return
      const state = player.getPlayerState()
      const next = state === 0 || state === -1 || state === 5 ? null : cueAtTime(demo.cues, player.getCurrentTime())
      setCue(current => current === next ? current : next)
    }

    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return
      observer.disconnect()
      container.append(mount)
      void loadYouTube().then(api => {
        if (disposed) return
        player = new api.Player(mount, {
          videoId: demo.id, host: 'https://www.youtube-nocookie.com', width: 1040, height: 585,
          playerVars: { playsinline: 1, rel: 0, hl: 'en', iv_load_policy: 3, origin: location.origin },
          events: {
            onReady: () => {
              if (!player || disposed) return
              player.getIframe().title = demo.title
              ready = true
              if (demo.cues) timer = window.setInterval(sample, 100)
              playWhenVisible()
            },
            onStateChange: () => {
              if (!player || disposed) return
              if (player.getPlayerState() === 1) {
                if (activePlayer !== player) activePlayer?.pauseVideo()
                activePlayer = player
              }
              sample()
            },
            onError: () => { if (!disposed) { setFailed(true); setCue(null); window.clearInterval(timer) } },
          },
        })
        player.getIframe().title = demo.title
      }).catch(() => { if (!disposed) setFailed(true) })
    }, { rootMargin: '240px 0px' })
    observer.observe(container)

    return () => {
      disposed = true
      observer.disconnect()
      viewportObserver.disconnect()
      document.removeEventListener('visibilitychange', visibilityChanged)
      motion.removeEventListener('change', motionChanged)
      window.clearInterval(timer)
      if (activePlayer === player) activePlayer = undefined
      player?.destroy()
      mount.remove()
    }
  }, [demo])

  return <div className={`demo-media${demo.cues ? ' with-keyboard' : ''}`}>
    <div className="story-video" ref={host} role="group" aria-label={demo.title} />
    {failed && <p className="video-error" role="status">This video couldn’t load here.</p>}
    {demo.cues && <DemoKeyboard cue={cue} />}
  </div>
}
