import type { KeyCue } from './demos'
import { SoftwareMark } from './SoftwareMark'

type Key = { id: string; label: string; top?: string; weight?: number }
const key = (id: string, label = id, weight = 1): Key => ({ id, label, weight })
const letters = (value: string) => value.split('').map(char => key(char))
const ROWS: Key[][] = [
  [key('Escape', 'esc', 1.6), ...Array.from({ length: 12 }, (_, i) => key(`F${i + 1}`)), key('Power', '⏻')],
  [{ id: '`', label: '`', top: '~' }, ...'1234567890-='.split('').map((char, i) => ({ id: char, label: char, top: '!@#$%^&*()_+'[i] })), key('Backspace', 'delete', 1.6)],
  [key('Tab', 'tab', 1.6), ...letters('QWERTYUIOP'), key('['), key(']'), key('\\')],
  [key('CapsLock', 'caps lock', 1.9), ...letters('ASDFGHJKL'), key(';'), key("'"), key('Enter', 'return', 1.9)],
  [key('ShiftLeft', 'shift', 2.4), ...letters('ZXCVBNM'), key(','), key('.'), key('/'), key('ShiftRight', 'shift', 2.4)],
  [key('Fn', 'fn'), key('Control', 'control'), key('AltLeft', 'option'), key('MetaLeft', 'command', 1.4), key('Space', '', 4.8), key('MetaRight', 'command', 1.4), key('AltRight', 'option'), key('ArrowLeft', '◀'), key('ArrowVertical', '▲'), key('ArrowRight', '▶')],
]

export function DemoKeyboard({ cue }: { cue: KeyCue | null }) {
  return <figure className="demo-keyboard">
    <figcaption className="keyboard-caption">
      {cue && <div className="keyboard-readout">
        <span>Keys pressed</span>
        {cue.app && <SoftwareMark app={cue.app} size={28} />}
        <strong aria-live="polite">{cue.keys.join(' + ')}</strong>
        <span className="keyboard-key-action">{cue.caption}</span>
      </div>}
    </figcaption>
    <svg viewBox="0 0 900 384" aria-hidden="true" focusable="false">
      <rect x="2" y="2" width="896" height="380" rx="28" fill="#ddcdf3" stroke="#b787f2" strokeWidth="4" />
      {ROWS.map((row, rowIndex) => {
        const gap = 6
        const unit = (868 - gap * (row.length - 1)) / row.reduce((sum, item) => sum + (item.weight ?? 1), 0)
        let left = 16
        return <g key={rowIndex}>
          {row.map(item => {
            const width = unit * (item.weight ?? 1)
            const x = left
            left += width + gap
            const y = 16 + rowIndex * 59
            const active = cue?.keys.includes(item.id) ?? false
            return <g key={item.id} className="demo-key" data-active={active}>
              <rect x={x} y={y + 3} width={width} height="50" rx="6" fill={active ? '#4900ba' : '#b5a2ce'} />
              <rect className="demo-key-face" x={x} y={y} width={width} height="50" rx="6" />
              {item.top && <text x={x + width / 2} y={y + 16} textAnchor="middle" className="demo-key-small">{item.top}</text>}
              <text x={x + width / 2} y={y + (item.id === 'ArrowVertical' ? 19 : item.top ? 38 : 31)} textAnchor="middle" className={item.label.length > 1 || rowIndex === 0 ? 'demo-key-small' : 'demo-key-letter'}>{item.label}</text>
              {item.id === 'ArrowVertical' && <>
                <path d={`M${x} ${y + 25}h${width}`} stroke="#b5a2ce" />
                <text x={x + width / 2} y={y + 45} textAnchor="middle" className="demo-key-small">▼</text>
              </>}
            </g>
          })}
        </g>
      })}
    </svg>
  </figure>
}
