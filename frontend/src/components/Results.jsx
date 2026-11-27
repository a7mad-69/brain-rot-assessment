import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  AlertTriangle, ChevronDown, FlaskConical, Info, Lightbulb, Moon, RotateCcw, Shuffle, Smartphone,
  TrendingDown, TrendingUp, Layers, Timer, Zap, HeartHandshake, BedDouble, Clock, CheckCircle2,
} from 'lucide-react'
import { Logo } from './ui.jsx'
import { SEVERITY, SEVERITY_ORDER, STATUS } from '../lib/severity.js'
import { getModelInfo } from '../lib/api.js'

const REC_ICONS = { bedtime: Moon, sleep: BedDouble, hours: Clock, sessions: Layers, multitask: Shuffle,
                    screen: Smartphone, swipes: Zap, maintain: CheckCircle2, support: HeartHandshake }

const fmt = (v, unit) => {
  const n = Math.abs(v - Math.round(v)) < 0.05 ? String(Math.round(v)) : v.toFixed(1)
  return `${n} ${unit}`
}

/* ---------- Focus dial: four severity segments, the predicted one is lit ---------- */
function polar(cx, cy, r, deg) {
  const a = (deg * Math.PI) / 180
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)]
}
function FocusDial({ level }) {
  const cx = 130, cy = 130, r = 100
  return (
    <svg viewBox="0 0 260 150" className="w-full max-w-[22rem]" role="img"
         aria-label={`Severity level ${level + 1} of 4`}>
      {SEVERITY_ORDER.map((key, i) => {
        const [x1, y1] = polar(cx, cy, r, 180 + i * 45 + 3)
        const [x2, y2] = polar(cx, cy, r, 180 + (i + 1) * 45 - 3)
        const active = i === level
        const color = SEVERITY[key].color
        return (
          <motion.path
            key={key} d={`M ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2}`} fill="none" stroke={color}
            strokeWidth={active ? 18 : 12} strokeLinecap="round" opacity={active ? 1 : 0.22}
            style={active ? { filter: `drop-shadow(0 0 10px ${color})` } : undefined}
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: .8, delay: .15 * i }}
          />
        )
      })}
      <text x={cx} y={cy - 16} textAnchor="middle" fill={SEVERITY[SEVERITY_ORDER[level]].color}
            style={{ font: '600 52px "Bricolage Grotesque Variable", sans-serif' }}>{level + 1}</text>
      <text x={cx} y={cy + 6} textAnchor="middle" fill="#8F99BA" style={{ font: '14px "DM Sans Variable", sans-serif' }}>of 4 severity levels</text>
    </svg>
  )
}

function ResultHero({ data }) {
  const s = SEVERITY[data.prediction.severity_key]
  return (
    <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .6 }}
      className="glass relative overflow-hidden p-6 sm:p-10"
      style={{ boxShadow: `0 0 0 1px ${s.color}40, 0 30px 80px -30px ${s.color}80` }}>
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full blur-3xl" style={{ background: s.soft }} />
      <div className="relative grid items-center gap-8 md:grid-cols-[auto_1fr]">
        <div className="flex justify-center"><FocusDial level={data.prediction.severity} /></div>
        <div>
          <span className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium"
                style={{ background: s.soft, color: s.color }}>
            <span className="h-2 w-2 rounded-full" style={{ background: s.color }} /> {s.badge}
          </span>
          <h1 className="mt-4 font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl" style={{ color: s.color }}>
            {data.prediction.label}
          </h1>
          <p className="mt-4 leading-relaxed text-text/90">{s.blurb}</p>
          <p className="mt-3 leading-relaxed text-muted">{data.summary}</p>
          <p className="mt-5 flex items-start gap-2 text-sm text-muted">
            <Info size={16} className="mt-0.5 shrink-0" /> Educational model prediction, not a medical diagnosis.
          </p>
        </div>
      </div>
    </motion.section>
  )
}

function Card({ title, subtitle, children, icon: Icon }) {
  return (
    <section className="glass p-6 sm:p-8">
      <div className="mb-6 flex items-start gap-3">
        {Icon && <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet/15 text-violet-soft"><Icon size={20} /></span>}
        <div>
          <h2 className="font-display text-2xl font-semibold">{title}</h2>
          {subtitle && <p className="mt-1 text-sm leading-relaxed text-muted">{subtitle}</p>}
        </div>
      </div>
      {children}
    </section>
  )
}

/* ---------- Probabilities ---------- */
function ProbabilityBars({ items, predicted }) {
  return (
    <div className="space-y-5">
      {items.map((p, i) => {
        const c = SEVERITY[p.severity_key].color
        const pct = p.probability * 100
        const isTop = p.label === predicted
        return (
          <div key={p.label}>
            <div className="mb-2 flex items-baseline justify-between gap-4">
              <span className={isTop ? 'font-semibold' : 'text-muted'}>{p.label}</span>
              <span className="font-display text-lg tabular-nums" style={{ color: isTop ? c : '#8F99BA' }}>
                {pct < 1 && pct > 0 ? '<1' : Math.round(pct)}%
              </span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-white/10">
              <motion.div className="h-full rounded-full" style={{ background: c, boxShadow: isTop ? `0 0 14px ${c}` : 'none', opacity: isTop ? 1 : .6 }}
                initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: .9, delay: .2 + i * .08, ease: 'easeOut' }} />
            </div>
          </div>
        )
      })}
      <p className="pt-1 text-xs leading-relaxed text-muted">
        Each figure is the share of the Random Forest’s decision trees that vote for that group. It describes how clearly your
        answers match a pattern in the data, not how certain anyone can be about your health.
      </p>
    </div>
  )
}

/* ---------- Habit comparison ---------- */
function HabitRow({ h, delay }) {
  const st = STATUS[h.status]
  const pct = Math.max(2, Math.min(98, h.percentile))
  return (
    <div className="rounded-2xl border border-line bg-white/[.025] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="font-medium">{h.label}</div>
        <span className="rounded-full px-2.5 py-0.5 text-xs font-medium" style={{ background: `${st.color}22`, color: st.color }}>{st.label}</span>
      </div>
      <div className="relative h-2.5 rounded-full bg-white/10" aria-hidden="true">
        <div className="absolute inset-y-0 rounded-full bg-white/15" style={{ left: '25%', width: '50%' }} />
        <div className="absolute -top-1 h-5 w-px bg-white/40" style={{ left: '50%' }} />
        <motion.div className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white"
          style={{ background: st.color, boxShadow: `0 0 12px ${st.color}` }}
          initial={{ left: '50%', opacity: 0 }} animate={{ left: `${pct}%`, opacity: 1 }} transition={{ duration: .8, delay }} />
      </div>
      <div className="mt-3 grid gap-x-4 text-sm text-muted sm:grid-cols-3">
        <span>You: <b className="text-text">{fmt(h.value, h.unit)}</b></span>
        <span>Dataset median: {fmt(h.dataset_median, h.unit)}</span>
        <span>Normal-focus group avg: {fmt(h.normal_tier_mean, h.unit)}</span>
      </div>
    </div>
  )
}

function Drivers({ raising, lowering }) {
  const max = Math.max(...[...raising, ...lowering].map((d) => Math.abs(d.impact)), 0.0001)
  const col = (items, up) => (
    <div>
      <h3 className="mb-3 flex items-center gap-2 font-medium" style={{ color: up ? '#FB923C' : '#34D399' }}>
        {up ? <TrendingUp size={18} /> : <TrendingDown size={18} />} {up ? 'Pushing your result higher' : 'Working in your favour'}
      </h3>
      {items.length === 0 && <p className="text-sm text-muted">Nothing stands out here.</p>}
      <div className="space-y-3">
        {items.map((d) => (
          <div key={d.key}>
            <div className="mb-1 text-sm">{d.label}</div>
            <div className="h-2 rounded-full bg-white/10">
              <motion.div className="h-full rounded-full" style={{ background: up ? '#FB923C' : '#34D399' }}
                initial={{ width: 0 }} animate={{ width: `${(Math.abs(d.impact) / max) * 100}%` }} transition={{ duration: .8 }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
  return <div className="grid gap-8 md:grid-cols-2">{col(raising, true)}{col(lowering, false)}</div>
}

function Recommendations({ items }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {items.map((r) => {
        const Icon = REC_ICONS[r.id] || Lightbulb
        const high = r.priority === 'high'
        return (
          <div key={r.id} className={`rounded-2xl border p-5 ${high ? 'border-violet/50 bg-violet/10' : 'border-line bg-white/[.025]'}`}>
            <div className="mb-3 flex items-center justify-between">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-electric-cyan"><Icon size={20} /></span>
              {high && <span className="rounded-full bg-violet/25 px-2.5 py-0.5 text-xs font-medium text-violet-soft">Start here</span>}
            </div>
            <h3 className="font-display text-lg font-semibold">{r.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">{r.body}</p>
          </div>
        )
      })}
    </div>
  )
}

/* ---------- Real model metrics ---------- */
function ModelPanel() {
  const [open, setOpen] = useState(false)
  const [info, setInfo] = useState(null)
  const [err, setErr] = useState(false)
  const toggle = () => {
    setOpen(!open)
    if (!info && !err) getModelInfo().then(setInfo).catch(() => setErr(true))
  }
  return (
    <section className="glass p-6 sm:p-8">
      <button onClick={toggle} className="flex w-full items-center justify-between gap-4 text-left" aria-expanded={open}>
        <span className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-violet/15 text-violet-soft"><FlaskConical size={20} /></span>
          <span>
            <span className="block font-display text-2xl font-semibold">How reliable is this model?</span>
            <span className="block text-sm text-muted">Real evaluation metrics from the held-out test set</span>
          </span>
        </span>
        <ChevronDown className={`shrink-0 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="mt-6 space-y-8">
          {err && <p className="text-sm text-orange-300">Could not load model details.</p>}
          {!info && !err && <p className="text-sm text-muted">Loading…</p>}
          {info && <ModelDetails info={info} />}
        </div>
      )}
    </section>
  )
}

function ModelDetails({ info }) {
  const t = info.test
  const stats = [
    ['Accuracy', t.accuracy], ['Macro F1', t.macro_f1], ['Balanced accuracy', t.balanced_accuracy], ['Always-guess-majority baseline', t.majority_class_baseline],
  ]
  const cm = info.confusion_matrix
  const rowMax = cm.matrix.map((r) => Math.max(...r, 1))
  return (
    <>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {stats.map(([k, v]) => (
          <div key={k} className="rounded-2xl border border-line bg-white/[.025] p-4">
            <div className="font-display text-3xl font-semibold">{(v * 100).toFixed(1)}%</div>
            <div className="mt-1 text-xs text-muted">{k}</div>
          </div>
        ))}
      </div>
      <p className="text-sm text-muted">
        Random Forest trained on {info.n_train.toLocaleString()} records and tested on {info.n_test.toLocaleString()} unseen records.
        The most extreme group is rare in the data ({info.per_class[3].support} test cases), so predictions for it are the least stable.
      </p>

      <div>
        <h3 className="mb-3 font-medium">Per-group performance</h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[30rem] text-left text-sm">
            <thead className="text-muted"><tr><th className="py-2 pr-4 font-normal">Group</th><th className="font-normal">Precision</th><th className="font-normal">Recall</th><th className="font-normal">F1</th><th className="font-normal">Test cases</th></tr></thead>
            <tbody>
              {info.per_class.map((c, i) => (
                <tr key={c.label} className="border-t border-line">
                  <td className="py-2 pr-4"><span className="mr-2 inline-block h-2 w-2 rounded-full" style={{ background: SEVERITY[SEVERITY_ORDER[i]].color }} />{c.label}</td>
                  <td>{(c.precision * 100).toFixed(0)}%</td><td>{(c.recall * 100).toFixed(0)}%</td><td>{(c.f1 * 100).toFixed(0)}%</td><td>{c.support}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <h3 className="mb-1 font-medium">Confusion matrix</h3>
        <p className="mb-3 text-xs text-muted">Rows are the true group, columns are what the model predicted. Counts of test records.</p>
        <div className="overflow-x-auto">
          <div className="grid min-w-[24rem] grid-cols-[auto_repeat(4,1fr)] gap-1.5 text-center text-sm">
            <div />
            {SEVERITY_ORDER.map((k, i) => <div key={k} className="pb-1 text-xs text-muted">Pred. level {i + 1}</div>)}
            {cm.matrix.map((row, i) => (
              <div key={i} className="contents">
                <div className="pr-3 text-right text-xs text-muted self-center">True level {i + 1}</div>
                {row.map((v, j) => (
                  <div key={j} className="rounded-lg py-3 font-medium tabular-nums"
                       style={{ background: i === j ? `${SEVERITY[SEVERITY_ORDER[i]].color}${Math.round(25 + 60 * v / rowMax[i]).toString(16).padStart(2, '0')}` : `rgba(148,163,255,${0.04 + 0.2 * v / rowMax[i]})` }}>{v}</div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-line bg-white/[.025] p-5 text-sm leading-relaxed text-muted">
        <h3 className="mb-2 font-medium text-text">Why the cognitive test scores are not used</h3>
        The dataset also contains attention-span, working-memory, task-switching, brain-fog and burnout-index columns. They define the
        label: a model that sees them reaches {(info.leakage_check.accuracy_with_cognitive_test_columns * 100).toFixed(1)}% accuracy, but
        nobody can answer them in a questionnaire, and using them would be target leakage. This model only uses habits you can report.
      </div>
      <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted">
        <li>The model learned relationships in one dataset. It has not been validated clinically or on new populations.</li>
        <li>Your answers are self-estimates, which are less precise than measured screen time.</li>
        <li>Ages in the training data run from 16 to 55.</li>
      </ul>
    </>
  )
}

export default function Results({ data, onRetake }) {
  return (
    <div className="mx-auto max-w-4xl px-5 pb-20 pt-6 sm:px-8">
      <header className="flex items-center justify-between"><Logo onClick={onRetake} /></header>
      <div className="mt-8 space-y-6">
        <ResultHero data={data} />

        {data.warnings.length > 0 && (
          <div className="flex gap-3 rounded-2xl border border-orange-400/30 bg-orange-400/10 p-4 text-sm text-orange-200" role="note">
            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
            <ul className="space-y-1">{data.warnings.map((w) => <li key={w}>{w}</li>)}</ul>
          </div>
        )}

        <Card title="How the model sees your answers" icon={Layers}
              subtitle="Estimated probability for each group in the dataset.">
          <ProbabilityBars items={data.probabilities} predicted={data.prediction.label} />
        </Card>

        <Card title="Your habits compared with the dataset" icon={Smartphone}
              subtitle="The marker shows where you sit among everyone in the dataset. The shaded band is the middle 50%, the tick is the median.">
          <div className="grid gap-4">{data.habits.map((h, i) => <HabitRow key={h.key} h={h} delay={.15 + i * .06} />)}</div>
        </Card>

        <Card title="What shaped your result" icon={TrendingUp}
              subtitle="Model what-if check: how much the prediction would shift if each answer were typical instead.">
          <Drivers raising={data.drivers_raising} lowering={data.drivers_lowering} />
        </Card>

        <Card title="Things you could try" icon={Lightbulb}
              subtitle="Practical suggestions based on the habits that stand out in your answers.">
          <Recommendations items={data.recommendations} />
        </Card>

        <ModelPanel />

        <aside className="flex gap-3 rounded-2xl border border-line bg-white/[.03] p-5 text-sm leading-relaxed text-muted">
          <Info size={18} className="mt-0.5 shrink-0 text-electric-soft" />
          <p><b className="text-text">Not a medical diagnosis.</b> {data.disclaimer}</p>
        </aside>

        <div className="flex justify-center pt-2">
          <button className="btn-primary" onClick={onRetake}><RotateCcw size={18} /> Retake assessment</button>
        </div>
      </div>
    </div>
  )
}
