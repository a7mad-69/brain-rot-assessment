import { Minus, Plus, Check } from 'lucide-react'
import { PLATFORMS } from '../lib/questions.js'
import { PLATFORM_ICONS } from './PlatformIcons.jsx'

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const round = (v, step) => Math.round(v / step) * step

export function SliderInput({ q, value, onChange }) {
  const touched = value !== undefined
  const shown = touched ? value : (q.min + q.max) / 2
  const pct = ((shown - q.min) / (q.max - q.min)) * 100
  const fmt = (v) => Number(v).toFixed(q.decimals)
  const nudge = (dir) => {
    const base = touched ? value : (q.min + q.max) / 2
    onChange(clamp(Number(round(base + dir * q.step, q.step).toFixed(2)), q.min, q.max))
  }
  return (
    <div>
      <div className="flex items-center justify-center gap-5">
        <button type="button" className="btn-ghost h-12 w-12 !p-0" onClick={() => nudge(-1)} aria-label="Decrease"><Minus size={18} /></button>
        <div className="min-w-[10rem] text-center" aria-live="polite">
          {touched ? (
            <>
              <span className="font-display text-6xl font-semibold tabular-nums">{fmt(value)}</span>
              <span className="ml-2 text-xl text-muted">{q.unit}</span>
            </>
          ) : (
            <span className="font-display text-2xl text-muted">Drag to set</span>
          )}
        </div>
        <button type="button" className="btn-ghost h-12 w-12 !p-0" onClick={() => nudge(1)} aria-label="Increase"><Plus size={18} /></button>
      </div>
      <div className="mt-9 px-1">
        <input
          type="range" className={`range ${touched ? '' : 'idle'}`} style={{ '--pct': `${pct}%` }}
          min={q.min} max={q.max} step={q.step} value={shown}
          aria-label={q.title} aria-valuetext={touched ? `${fmt(value)} ${q.unit}` : 'not set'}
          onChange={(e) => onChange(Number(e.target.value))}
          onPointerUp={(e) => { if (!touched) onChange(Number(e.currentTarget.value)) }}
        />
        <div className="mt-3 flex justify-between text-sm text-muted"><span>{q.anchors?.[0]}</span><span>{q.anchors?.[1]}</span></div>
      </div>
    </div>
  )
}

function SelectCard({ selected, onClick, children, label }) {
  return (
    <button
      type="button" onClick={onClick} aria-pressed={selected} aria-label={label}
      className={`relative rounded-2xl border p-5 text-left transition duration-200 hover:-translate-y-0.5 ${
        selected ? 'border-violet bg-violet/15 shadow-glow' : 'border-line bg-white/[.03] hover:border-violet/50 hover:bg-white/[.06]'}`}
    >
      {selected && <span className="absolute right-3 top-3 grid h-6 w-6 place-items-center rounded-full bg-violet"><Check size={14} /></span>}
      {children}
    </button>
  )
}

export function PlatformCards({ value, onChange }) {
  return (
    <div className="grid grid-cols-2 gap-4">
      {PLATFORMS.map((p) => {
        const Icon = PLATFORM_ICONS[p]
        return (
          <SelectCard key={p} selected={value === p} onClick={() => onChange(p)} label={p}>
            <Icon />
            <div className="mt-3 font-display text-lg font-semibold leading-tight">{p}</div>
          </SelectCard>
        )
      })}
    </div>
  )
}

export function OptionCards({ q, value, onChange }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {q.options.map((o) => (
        <SelectCard key={o.value} selected={value === o.value} onClick={() => onChange(o.value)} label={`${o.title}. ${o.desc}`}>
          <div className="font-display text-xl font-semibold">{o.title}</div>
          <div className="mt-1 text-sm text-muted">{o.desc}</div>
        </SelectCard>
      ))}
    </div>
  )
}
