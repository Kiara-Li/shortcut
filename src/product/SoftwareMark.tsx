import { AppIcon } from '../components/AppIcon'

export function SoftwareMark({ app, size = 28 }: { app: 'figma' | 'illustrator'; size?: number }) {
  return <span className="software-mark">
    <AppIcon app={app} size={size} />
    <span className="sr-only">{app === 'figma' ? 'Figma' : 'Illustrator'}</span>
  </span>
}
