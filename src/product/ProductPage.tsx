import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Accessibility, ArrowDownToLine, ArrowUpRight, ChevronLeft, ChevronRight, KeyRound, Medal, ToggleRight } from 'lucide-react'
import appIcon from '../assets/crosskey-glass-ui.png'
import { SoftwareMark } from './SoftwareMark'
import { PersonaComparison } from './PersonaComparison'
import { ModeIllustration } from './ModeIllustration'
import { AchievementBadge } from '../components/AchievementBadge'
import illustratorDeck from '../data/figma-to-illustrator.json'
import type { Card } from '../lib/deck'
import { DemoVideo } from './DemoVideo'
import { DEMOS } from './demos'
import presentationPdf from './assets/Crosskey_slides.pdf?url'
import slide1 from './assets/slide-1.jpg'
import slide2 from './assets/slide-2.jpg'
import slide3 from './assets/slide-3.jpg'
import slide4 from './assets/slide-4.jpg'

const REPOSITORY = 'https://github.com/Kiara-Li/shortcut'
const DOWNLOAD = `${REPOSITORY}/releases/tag/v0.1.0-beta.1`

const SLIDES = [
  { src: slide1, alt: 'Crosskey: Shortcut translation for design software. A photograph shows Crosskey running alongside Illustrator.' },
  { src: slide2, alt: 'The problem: familiar Figma shortcuts and less familiar Illustrator workflows, illustrated with software icons and characters.' },
  { src: slide3, alt: 'The same rectangle tool uses different keys: R in Figma, M in Illustrator, and U in Photoshop.' },
  { src: slide4, alt: 'Crosskey translates or remaps familiar shortcuts and helps users learn new shortcuts.' },
]

function Header() {
  return <header className="site-header page-width flex flex-wrap items-center justify-between gap-4">
    <a className="brand flex items-center gap-2" href="#intro" aria-label="Crosskey home">
      <img src={appIcon} width="36" height="36" alt="" />
      <span>Crosskey</span>
    </a>
    <nav aria-label="Product" className="flex flex-wrap items-center gap-6">
      <a href="#setup">Setup</a>
      <a href={REPOSITORY} className="inline-flex items-center gap-1">GitHub<ArrowUpRight size={16} aria-hidden="true" /></a>
    </nav>
  </header>
}

function Introduction() {
  return <section id="intro" className="intro" aria-labelledby="intro-heading">
    <h1 id="intro-heading">Crosskey</h1>
    <p className="tagline">Shortcut translation for design software.</p>
    <div className="intro-actions flex flex-wrap items-center gap-4">
      <a className="product-button primary inline-flex items-center justify-center gap-2" href={DOWNLOAD}>
        <ArrowDownToLine size={18} strokeWidth={1.7} aria-hidden="true" />Download for Mac
      </a>
      <span className="small-text">macOS · Beta</span>
    </div>
  </section>
}

function Presentation() {
  const [index, setIndex] = useState(0)
  const slide = SLIDES[index]

  function move(direction: -1 | 1) {
    setIndex(current => Math.max(0, Math.min(SLIDES.length - 1, current + direction)))
  }

  return <section id="presentation" className="presentation" aria-labelledby="presentation-heading">
    <div className="section-heading flex flex-wrap items-center justify-between gap-4">
      <h2 id="presentation-heading">A look at Crosskey</h2>
      <a href={presentationPdf} target="_blank" rel="noopener noreferrer" className="text-link inline-flex items-center gap-1">
        Open slides<ArrowUpRight size={16} aria-hidden="true" />
      </a>
    </div>
    <div className="slide-viewer" role="group" aria-label="Presentation slides. Use the buttons or left and right arrow keys."
      tabIndex={0} onKeyDown={event => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault()
          move(event.key === 'ArrowLeft' ? -1 : 1)
        }
      }}>
      <img className="slide-image" src={slide.src} width="1920" height="1080" alt={slide.alt} fetchPriority="high" />
      <div className="slide-controls flex items-center justify-between gap-4">
        <span className="small-text" aria-live="polite" aria-atomic="true">Slide {index + 1} of {SLIDES.length}</span>
        <div className="flex items-center gap-2">
          <button type="button" className="slide-arrow" aria-label="Previous slide" disabled={index === 0} onClick={() => move(-1)}>
            <ChevronLeft size={20} strokeWidth={1.7} aria-hidden="true" />
          </button>
          <button type="button" className="slide-arrow" aria-label="Next slide" disabled={index === SLIDES.length - 1} onClick={() => move(1)}>
            <ChevronRight size={20} strokeWidth={1.7} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  </section>
}

const MODES = [
  { id: 'learn', label: 'Learning' },
  { id: 'remap', label: 'Remapping' },
] as const

// Both paths use the same text grid and video layout.
const MODE_STORIES = {
  learn: [
    { feature: 'Learning', title: 'Learn Illustrator shortcuts using the Figma keys you know.', copy: '' },
    { feature: 'Collection', title: 'Gotta learn ’em all!', copy: 'A badge for every shortcut you learn.' },
    { feature: 'Hidden challenge', title: 'And there’s a hidden challenge!', copy: '' },
  ],
  remap: [
    { feature: 'Remapping', title: 'Use Figma shortcuts in Illustrator.', copy: '' },
    { feature: 'History', title: 'Review the shortcuts you use most.', copy: '' },
  ],
} as const

const COLLECTION_BADGES = ['rectangle', 'pen', 'scale', 'duplicate', 'zoom-fit']
  .map(id => (illustratorDeck.cards as Card[]).find(card => card.id === id)!)

function BadgeCelebration() {
  const row = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setVisible(true)
        observer.disconnect()
      }
    }, { threshold: 0.5 })
    if (row.current) observer.observe(row.current)
    return () => observer.disconnect()
  }, [])

  return <div ref={row} className="badge-celebration" data-visible={visible} aria-hidden="true">
    {COLLECTION_BADGES.map((card, index) => <span className="celebration-badge" key={card.id}
      style={{ '--badge-index': index } as CSSProperties}>
      <AchievementBadge card={card} unlocked showStatus={false} />
    </span>)}
  </div>
}

function StoryDemo({ feature, title, copy }: { feature: string; title: string; copy: string }) {
  return <article className="story-demo">
    <div className="story-copy">
      <p className="story-feature">
        {feature === 'Collection' && <Medal size={20} strokeWidth={1.5} aria-hidden="true" />}
        {feature === 'Hidden challenge' && <KeyRound size={20} strokeWidth={1.5} aria-hidden="true" />}
        <span>{feature}</span>
        {feature === 'Hidden challenge' && <span className="feature-new">New</span>}
      </p>
      <h3>{feature === 'Learning'
        ? <>Learn <SoftwareMark app="illustrator" /> shortcuts using the <SoftwareMark app="figma" /> keys you know.</>
        : feature === 'Remapping'
          ? <>Use <SoftwareMark app="figma" /> shortcuts in <SoftwareMark app="illustrator" />.</>
          : title}</h3>
      {feature === 'Collection' && <BadgeCelebration />}
      {(copy || feature === 'Hidden challenge' || feature === 'History') && <p className="story-description">{feature === 'Hidden challenge'
        ? <>Your reward for completing a group: a hidden challenge. Try a trick only <SoftwareMark app="illustrator" /> can do.</>
        : feature === 'History'
          ? <>Find the shortcuts you use most, then learn their <SoftwareMark app="illustrator" /> keys at your own pace.</>
          : copy}</p>}
    </div>
    <DemoVideo demo={DEMOS[feature]} />
  </article>
}

function ModeExplorer() {
  const [{ mode, changed }, setSelection] = useState({ mode: 'learn' as 'learn' | 'remap', changed: false })
  return <section id="your-way" className="mode-explorer" aria-labelledby="your-way-heading">
    <h2 id="your-way-heading">Learn the new shortcuts.<br /><span>Or keep the ones you know!</span></h2>
      <PersonaComparison />
      <fieldset className="product-mode-grid">
        <legend className="sr-only">Choose a mode to preview</legend>
        {MODES.map(choice => <label key={choice.id} className="product-mode-choice" htmlFor={`preview-${choice.id}`}>
          <input id={`preview-${choice.id}`} type="radio" name="preview-mode" value={choice.id}
            checked={mode === choice.id} onChange={() => setSelection({ mode: choice.id, changed: true })} className="sr-only" />
          <ModeIllustration mode={choice.id} targetKeys="S" />
          <span className="product-mode-title">{choice.label}</span>
          <span className="product-mode-caption">{choice.id === 'learn'
            ? <>Learn <SoftwareMark app="illustrator" /> shortcuts</>
            : <>Use <SoftwareMark app="figma" /> shortcuts in <SoftwareMark app="illustrator" /></>}
          </span>
        </label>)}
      </fieldset>
      <p className="sr-only" role="status">Showing {mode === 'learn' ? 'Learning, Collection and Hidden challenge' : 'Remapping and History'} previews.</p>
      <div className="mode-story-window">
        <div key={mode} className="mode-stories" data-enter={changed} data-direction={mode}>
          {MODE_STORIES[mode].map(story => <StoryDemo key={story.feature} {...story} />)}
        </div>
      </div>
  </section>
}

function Setup() {
  return <section id="setup" className="setup-section" aria-labelledby="setup-title">
    <div className="story-copy">
      <p className="story-feature">Setup</p>
      <h2 id="setup-title">Set up Crosskey on your Mac.</h2>
    </div>
    <ol className="setup-steps">
      <li><ArrowDownToLine size={24} strokeWidth={1.5} aria-hidden="true" /><h3>Install Crosskey</h3><p>Open the .dmg. Drag Crosskey to Applications, then open it.</p></li>
      <li><Accessibility size={24} strokeWidth={1.5} aria-hidden="true" /><h3>Allow access</h3><p>Crosskey Settings → Accessibility → Open. Enable Crosskey in macOS Accessibility settings.</p></li>
      <li><ToggleRight size={24} strokeWidth={1.5} aria-hidden="true" /><h3>Turn it on</h3><p>Set your apps, choose a mode, then turn Crosskey on. Return to your design app.</p></li>
    </ol>
    <DemoVideo demo={DEMOS.Settings} />
  </section>
}

export function ProductPage() {
  return <>
    <a className="skip-link" href="#main">Skip to content</a>
    <Header />
    <main id="main" className="page-width">
      <Introduction />
      <Presentation />
      <ModeExplorer />
      <Setup />
    </main>
    <footer className="site-footer page-width flex flex-wrap items-center justify-between gap-4">
      <span>Crosskey</span>
    </footer>
  </>
}
