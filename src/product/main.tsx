import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ProductPage } from './ProductPage'
import './product.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode><ProductPage /></StrictMode>,
)
