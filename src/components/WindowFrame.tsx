import type { ReactNode } from 'react'

export function WindowFrame({ title, children }: { title: string; children: ReactNode }) {
  return <section className="app-page" aria-label={title}>
    <div className="page-content">{children}</div>
  </section>
}

export function ScreenHeading({ children }: { children: ReactNode }) {
  return <div className="screen-heading"><h1 tabIndex={-1}>{children}</h1></div>
}
