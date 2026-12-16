import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { cueAtTime, type Demo, type KeyCue } from './demos'
import { DemoKeyboard } from './DemoKeyboard'

// Only one demo plays at a time.
let activeVideo: HTMLVideoElement | undefined
function startPlayback(element: HTMLVideoElement) {
  if (activeVideo && activeVideo !== element) activeVideo.pause()
  activeVideo = element
  void element.play().catch(() => {})
}

/**
 * A muted, looping recording that plays while most of it is on screen.
 * preload="none" keeps every video off the network until it first plays.
 * Reduced motion: nothing starts by itself; the button still plays it.
 */
export function DemoVideo({ demo }: { demo: Demo }) {
  const video = useRef<HTMLVideoElement>(null)
  const progress = useRef<HTMLInputElement>(null)
  const [cue, setCue] = useState<KeyCue | null>(null)
  const [playing, setPlaying] = useState(false)
  const [failed, setFailed] = useState(false)
  // Set when the visitor pauses, so scrolling back does not restart it against their choice.
  const pausedByVisitor = useRef(false)

  useEffect(() => {
    const element = video.current!
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let inView = false
    let frame = 0

    const playIfWelcome = () => {
      if (inView && !document.hidden && !motion.matches && !pausedByVisitor.current) startPlayback(element)
    }
    // The bar is moved directly, not through state, so playback doesn't re-render every frame.
    const updateProgress = () => {
      const bar = progress.current
      if (!bar || !element.duration) return
      const share = element.currentTime / element.duration
      bar.value = String(Math.round(share * 1000))
      bar.style.setProperty('--progress', `${share * 100}%`)
    }
    const updateCue = () => {
      updateProgress()
      if (!demo.cues) return
      const next = element.paused ? null : cueAtTime(demo.cues, element.currentTime)
      setCue(current => current === next ? current : next)
    }
    // Every frame while playing; timeupdate covers pages where animation frames are paused.
    const sample = () => {
      updateCue()
      if (!element.paused) frame = requestAnimationFrame(sample)
    }
    const onPlay = () => { setPlaying(true); cancelAnimationFrame(frame); frame = requestAnimationFrame(sample) }
    const onPause = () => { setPlaying(false); cancelAnimationFrame(frame); setCue(null) }
    const onVisibility = () => { if (document.hidden) element.pause(); else playIfWelcome() }

    const observer = new IntersectionObserver(entries => {
      inView = entries.some(entry => entry.intersectionRatio >= 0.6)
      if (inView) playIfWelcome()
      else element.pause()
    }, { threshold: [0, 0.6] })
    observer.observe(element)
    element.addEventListener('play', onPlay)
    element.addEventListener('pause', onPause)
    element.addEventListener('timeupdate', updateCue)
    element.addEventListener('seeked', updateCue)
    document.addEventListener('visibilitychange', onVisibility)
    motion.addEventListener('change', playIfWelcome)

    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      element.removeEventListener('play', onPlay)
      element.removeEventListener('pause', onPause)
      element.removeEventListener('timeupdate', updateCue)
      element.removeEventListener('seeked', updateCue)
      document.removeEventListener('visibilitychange', onVisibility)
      motion.removeEventListener('change', playIfWelcome)
      element.pause()
      if (activeVideo === element) activeVideo = undefined
    }
  }, [demo])

  function toggle() {
    const element = video.current
    if (!element) return
    pausedByVisitor.current = !element.paused
    if (element.paused) startPlayback(element)
    else element.pause()
  }

  return <div className={`demo-media${demo.cues ? ' with-keyboard' : ''}`}>
    <div className="story-video">
      <video ref={video} src={demo.src} width="1600" height="1034" muted loop playsInline preload="none"
        aria-label={demo.title} onClick={toggle} onError={() => setFailed(true)} />
      <input ref={progress} type="range" className="video-progress" min="0" max="1000" step="1" defaultValue="0"
        aria-label={`${demo.title} position`}
        onInput={event => {
          const element = video.current
          if (!element?.duration) return
          const share = Number(event.currentTarget.value) / 1000
          event.currentTarget.style.setProperty('--progress', `${share * 100}%`)
          element.currentTime = share * element.duration
        }} />
      <button type="button" className="video-toggle" onClick={toggle}
        aria-label={`${playing ? 'Pause' : 'Play'} ${demo.title}`}>
        {playing ? <Pause size={16} strokeWidth={2} aria-hidden="true" /> : <Play size={16} strokeWidth={2} aria-hidden="true" />}
      </button>
    </div>
    {failed && <p className="video-error" role="status">This video couldn’t load here.</p>}
    {demo.cues && <DemoKeyboard cue={cue} />}
  </div>
}
