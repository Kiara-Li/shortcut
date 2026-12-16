import type { CSSProperties, ReactNode } from 'react'
import type { AppId } from '@/lib/deck'

type Tone = 'current' | 'past' | 'next'
type Palette = { wall: string; wallShade: string; left: string; right: string; top: string; flag: string; accent: string; spark: string; key: string; keyEdge: string; ground: string }

const PALETTES: Record<Tone, Palette> = {
  current: { wall: '#dcd8e6', wallShade: '#c6c1d4', left: '#a98af5', right: '#8c66ea', top: '#3a2470', flag: '#b787f2', accent: '#6500ff', spark: '#c6d422', key: '#ffffff', keyEdge: '#ddcdf3', ground: '#f1eef8' },
  past: { wall: '#ece6f7', wallShade: '#ddd3f1', left: '#d8c8f8', right: '#c8b1f3', top: '#a88fdb', flag: '#ddcdf3', accent: '#b49ae6', spark: '#ddcdf3', key: '#ffffff', keyEdge: '#ece3fb', ground: '#f6f3fb' },
  next: { wall: '#efedf3', wallShade: '#e2e0e8', left: '#e2e0e8', right: '#d6d3de', top: '#bdb9c8', flag: '#dcd9e4', accent: '#c9c6d3', spark: '#e2e0e8', key: '#f6f5f9', keyEdge: '#e2e0e8', ground: '#f6f5f9' },
}

// Photoshop palette: the keep and its walls in Photoshop blues; greys stay shared.
const PHOTOSHOP: Partial<Record<Tone, Partial<Palette>>> = {
  current: { left: '#6ec0fa', right: '#3aa3ef', top: '#001e36', flag: '#31a8ff', accent: '#0b6fc4', keyEdge: '#c7e3fb', ground: '#eef6fd' },
  past: { wall: '#e8eef5', wallShade: '#d8e3ef', left: '#cfe7fc', right: '#b9dcfa', top: '#8ab8de', flag: '#c7e3fb', accent: '#9fcbf0', spark: '#c7e3fb', keyEdge: '#e3f1fd', ground: '#f3f8fd' },
}

const merlons = (xs: number[], y: number, w: number, h: number, fill: string) => xs.map((x) => <rect key={x} x={x} y={y} width={w} height={h} fill={fill} />)
const keycap = (x: number, y: number, c: Palette, edge = c.keyEdge) => <>
  <rect x={x} y={y} width="28" height="31" rx="6" fill={edge} />
  <rect x={x} y={y} width="28" height="26" rx="6" fill={c.key} />
</>
const flag = (x: number, y: number, fill: string, pole: string, height = 22) => <>
  <rect x={x} y={y} width="2" height={height} fill={pole} />
  <polygon points={`${x + 2},${y + 2} ${x + 19},${y + 2} ${x + 14},${y + 7} ${x + 19},${y + 12} ${x + 2},${y + 12}`} fill={fill} />
</>
const sparkle = (cx: number, cy: number, r: number, fill: string, index: number) => <path className="level-sparkle" style={{ '--i': index } as CSSProperties} fill={fill}
  d={`M${cx} ${cy - r}Q${cx} ${cy} ${cx + r} ${cy}Q${cx} ${cy} ${cx} ${cy + r}Q${cx} ${cy} ${cx - r} ${cy}Q${cx} ${cy} ${cx} ${cy - r}Z`} />

/** Starter: one plain tower, stones still stacked beside it. */
function Starter({ c }: { c: Palette }) {
  return <>
    <rect x="26" y="108" width="22" height="16" fill={c.wall} />
    <rect x="30" y="96" width="16" height="12" fill={c.wallShade} />
    <rect x="112" y="112" width="20" height="12" fill={c.wall} />
    <rect x="60" y="56" width="20" height="68" fill={c.left} />
    <rect x="80" y="56" width="20" height="68" fill={c.right} />
    <rect x="54" y="44" width="52" height="14" fill={c.top} />
    {merlons([54, 75, 96], 36, 10, 9, c.top)}
    {keycap(66, 72, c)}
  </>
}

/** Beginner: a gatehouse, two flagged towers either side of a short wall. */
function Beginner({ c }: { c: Palette }) {
  return <>
    <rect x="50" y="74" width="60" height="50" fill={c.wall} />
    <rect x="50" y="110" width="60" height="14" fill={c.wallShade} />
    {merlons([50, 67, 84, 100], 66, 10, 8, c.wall)}
    <rect x="24" y="44" width="26" height="80" fill={c.left} />
    <rect x="20" y="36" width="34" height="10" fill={c.top} />
    {flag(36, 14, c.flag, c.top)}
    <rect x="110" y="44" width="26" height="80" fill={c.right} />
    <rect x="106" y="36" width="34" height="10" fill={c.top} />
    {flag(122, 14, c.flag, c.top)}
    {keycap(66, 93, c)}
  </>
}

/** The keep in the middle, shared by Intermediate and Advanced. */
function Keep({ c }: { c: Palette }) {
  return <>
    <rect x="52" y="38" width="28" height="86" fill={c.left} />
    <rect x="80" y="38" width="28" height="86" fill={c.right} />
    <rect x="48" y="24" width="64" height="16" fill={c.top} />
    {merlons([48, 66, 84, 100], 16, 12, 9, c.top)}
    {flag(79, 0, c.flag, c.top, 17)}
    {keycap(66, 64, c)}
  </>
}

/** Intermediate: grey walls and a purple keep. */
function Intermediate({ c }: { c: Palette }) {
  return <>
    <rect x="16" y="70" width="44" height="54" fill={c.wall} />
    <rect x="16" y="110" width="44" height="14" fill={c.wallShade} />
    {merlons([16, 30, 44], 62, 10, 8, c.wall)}
    <rect x="100" y="70" width="44" height="54" fill={c.wall} />
    <rect x="100" y="110" width="44" height="14" fill={c.wallShade} />
    {merlons([106, 120, 134], 62, 10, 8, c.wall)}
    <Keep c={c} />
  </>
}

/** Advanced: the side towers get pointed roofs and flags. */
function Advanced({ c }: { c: Palette }) {
  return <>
    <rect x="18" y="70" width="36" height="54" fill={c.wall} />
    <rect x="18" y="110" width="36" height="14" fill={c.wallShade} />
    <polygon points="14,72 36,34 58,72" fill={c.flag} />
    {flag(35, 18, c.accent, c.top, 17)}
    <rect x="106" y="70" width="36" height="54" fill={c.wall} />
    <rect x="106" y="110" width="36" height="14" fill={c.wallShade} />
    <polygon points="102,72 124,34 146,72" fill={c.flag} />
    {flag(123, 18, c.accent, c.top, 17)}
    <Keep c={c} />
  </>
}

/** Expert: the whole castle in two flat lilacs, spires, twinkling stars and a keycap for a gate. */
function Expert({ c }: { c: Palette }) {
  return <>
    {sparkle(12, 24, 8, c.flag, 0)}
    {sparkle(34, 10, 6, c.flag, 1)}
    {sparkle(152, 26, 6, c.spark, 2)}
    <rect x="24" y="60" width="92" height="64" fill={c.right} />
    <rect x="24" y="38" width="64" height="14" fill={c.left} />
    {merlons([24, 42, 60, 78], 30, 10, 9, c.left)}
    <rect x="96" y="34" width="14" height="26" fill={c.right} />
    <polygon points="88,36 118,36 113,42 93,42" fill={c.accent} />
    <polygon points="92,34 103,12 114,34" fill={c.flag} />
    {flag(102, 0, c.accent, c.top, 14)}
    <rect x="132" y="62" width="10" height="62" fill={c.right} />
    <polygon points="126,62 148,62 144,67 130,67" fill={c.accent} />
    <polygon points="129,60 137,40 145,60" fill={c.flag} />
    <rect x="36" y="70" width="92" height="54" fill={c.keyEdge} />
    {merlons([50, 76, 102], 70, 12, 10, c.right)}
    {keycap(68, 94, c, c.left)}
  </>
}

const LEVELS: ((props: { c: Palette }) => ReactNode)[] = [Starter, Beginner, Intermediate, Advanced, Expert]

/** Flat castle for a level (0 Starter … 4 Expert); each level builds on the last, with an empty keycap as its window or gate. */
export function LevelArt({ app, level, tone, className }: { app: AppId; level: number; tone: Tone; className?: string }) {
  const c = { ...PALETTES[tone], ...(app === 'photoshop' ? PHOTOSHOP[tone] : undefined) }
  const Building = LEVELS[Math.min(Math.max(level, 0), LEVELS.length - 1)]
  return <svg className={className} viewBox="0 0 160 132" aria-hidden="true" focusable="false">
    <ellipse cx="80" cy="124" rx="68" ry="6" fill={c.ground} />
    <Building c={c} />
  </svg>
}
