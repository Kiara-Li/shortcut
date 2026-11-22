import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { isCelebration, isOverlay } from './bridge/desktop'
import './index.css'

if (isOverlay || isCelebration) document.documentElement.dataset.overlay = 'true'

// An isolated review surface: no native commands or saved learning progress.
const showLearningPreview = !window.shortcutNative && new URLSearchParams(window.location.search).get('preview') === 'learning'
const LearningPreview = lazy(() => import('./preview/LearningPreview'))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {showLearningPreview ? <Suspense fallback={null}><LearningPreview /></Suspense> : <App />}
  </StrictMode>,
)
