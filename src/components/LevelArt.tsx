type Tone = 'current' | 'past' | 'next'

const PALETTES: Record<Tone, { wall: string; wallShade: string; left: string; right: string; top: string; flag: string; key: string; keyEdge: string; ground: string }> = {
  current: { wall: '#dcd8e6', wallShade: '#c6c1d4', left: '#a98af5', right: '#8c66ea', top: '#3a2470', flag: '#b787f2', key: '#ffffff', keyEdge: '#ddcdf3', ground: '#f1eef8' },
  past: { wall: '#ece6f7', wallShade: '#ddd3f1', left: '#d8c8f8', right: '#c8b1f3', top: '#a88fdb', flag: '#ddcdf3', key: '#ffffff', keyEdge: '#ece3fb', ground: '#f6f3fb' },
  next: { wall: '#efedf3', wallShade: '#e2e0e8', left: '#e2e0e8', right: '#d6d3de', top: '#bdb9c8', flag: '#dcd9e4', key: '#f6f5f9', keyEdge: '#e2e0e8', ground: '#f6f5f9' },
}

/** Flat tower drawing for a level: grey walls, a purple keep and an empty keycap for a window. */
export function LevelArt({ tone, className }: { tone: Tone; className?: string }) {
  const c = PALETTES[tone]
  const merlons = (xs: number[], y: number, w: number, h: number, fill: string) => xs.map((x) => <rect key={x} x={x} y={y} width={w} height={h} fill={fill} />)
  return <svg className={className} viewBox="0 0 160 132" aria-hidden="true" focusable="false">
    <ellipse cx="80" cy="124" rx="68" ry="6" fill={c.ground} />
    <rect x="16" y="70" width="44" height="54" fill={c.wall} />
    <rect x="16" y="110" width="44" height="14" fill={c.wallShade} />
    {merlons([16, 30, 44], 62, 10, 8, c.wall)}
    <rect x="100" y="70" width="44" height="54" fill={c.wall} />
    <rect x="100" y="110" width="44" height="14" fill={c.wallShade} />
    {merlons([106, 120, 134], 62, 10, 8, c.wall)}
    <rect x="52" y="38" width="28" height="86" fill={c.left} />
    <rect x="80" y="38" width="28" height="86" fill={c.right} />
    <rect x="48" y="24" width="64" height="16" fill={c.top} />
    {merlons([48, 66, 84, 100], 16, 12, 9, c.top)}
    <rect x="79" y="0" width="2" height="17" fill={c.top} />
    <polygon points="81,2 100,2 95,7 100,12 81,12" fill={c.flag} />
    <rect x="66" y="64" width="28" height="31" rx="6" fill={c.keyEdge} />
    <rect x="66" y="64" width="28" height="26" rx="6" fill={c.key} />
  </svg>
}
