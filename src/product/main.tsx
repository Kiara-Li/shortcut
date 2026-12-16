import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ProductPage } from './ProductPage'
import './product.css'

// ?grid overlays the 12 layout columns, for checking alignment.
if (new URLSearchParams(location.search).has('grid')) document.documentElement.dataset.grid = ''

createRoot(document.getElementById('root')!).render(
  <StrictMode><ProductPage /></StrictMode>,
)
