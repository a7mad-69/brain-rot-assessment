import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, Clock, ListChecks, Lock, FlaskConical, Cpu, MessageSquareText } from 'lucide-react'
import { Logo } from './ui.jsx'
import { getModelInfo } from '../lib/api.js'

const TILES = ['from-violet-500/70 to-fuchsia-500/40', 'from-sky-500/70 to-indigo-500/40', 'from-pink-500/60 to-orange-400/40',
               'from-emerald-400/50 to-sky-500/40', 'from-indigo-500/70 to-violet-500/40', 'from-rose-500/60 to-purple-500/40']

function FeedVisual() {
  // The list is rendered twice so the CSS loop is seamless. Decorative only.
  const tiles = [...TILES, ...TILES]
  return (
    <div className="relative mx-auto h-[440px] w-[250px] overflow-hidden rounded-[40px] border border-line bg-panel/80 shadow-glow sm:h-[500px] sm:w-[280px]" aria-hidden="true">
      <div className="feed-track flex flex-col gap-3 p-3">
        {tiles.map((t, i) => (
          <div key={i} className={`relative h-[210px] shrink-0 rounded-3xl bg-gradient-to-br ${t} sm:h-[240px]`}>
            <div className="absolute bottom-4 left-4 right-14 space-y-2">
              <div className="h-2.5 w-3/4 rounded-full bg-white/70" />
              <div className="h-2 w-1/2 rounded-full bg-white/40" />
            </div>
            <div className="absolute bottom-4 right-4 flex flex-col gap-2">
              <div className="h-7 w-7 rounded-full bg-white/50" />
              <div className="h-7 w-7 rounded-full bg-white/30" />
            </div>
          </div>
        ))}
      </div>
      {/* Fixed focus ring: the one thing that does not scroll away */}
      <div className="absolute inset-0 grid place-items-center">
        <div className="ring-pulse grid h-32 w-32 place-items-center rounded-full border-2 border-electric-cyan/80 backdrop-blur-md"
             style={{ boxShadow: '0 0 40px rgba(56,189,248,.45), inset 0 0 30px rgba(139,92,246,.35)', background: 'rgba(7,11,26,.55)' }}>
          <span className="font-display text-sm font-semibold text-white">your focus</span>
        </div>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-panel to-transparent" />
    </div>
  )
}

const STEPS = [
  { icon: MessageSquareText, title: 'Answer 10 quick questions', text: 'About your platform, watch time, sleep and scrolling habits. No account and no typing.' },
  { icon: Cpu, title: 'A trained model reads your answers', text: 'A Random Forest trained on a 9,000-record dataset estimates which focus group your habits resemble.' },
  { icon: ListChecks, title: 'Get your breakdown', text: 'See your group, how your habits compare with the dataset, and practical changes to try.' },
]

export default function Landing({ onStart }) {
  const [info, setInfo] = useState(null)
  useEffect(() => { getModelInfo().then(setInfo).catch(() => setInfo(null)) }, [])

  return (
    <div className="mx-auto max-w-6xl px-5 pb-16 pt-6 sm:px-8">
      <header className="flex items-center justify-between"><Logo onClick={() => window.scrollTo({ top: 0 })} /></header>

      <section className="grid items-center gap-12 pb-20 pt-14 lg:grid-cols-[1.15fr_.85fr] lg:pt-20">
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .7, ease: 'easeOut' }}>
          <h1 className="font-display text-5xl font-semibold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">
            How much is the feed costing your focus?
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
            “Brain rot” is the shorthand for the mental fog, shortened attention and restlessness many people feel after
            hours of endless short videos. Answer a few questions and see how your habits compare with real survey-style data.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-5">
            <button className="btn-primary text-lg" onClick={onStart}>Start assessment <ArrowRight size={19} /></button>
            <div className="flex items-center gap-2 text-sm text-muted"><Clock size={16} /> Takes about 2 minutes</div>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-7 gap-y-2 text-sm text-muted">
            <li className="flex items-center gap-2"><ListChecks size={16} className="text-violet-soft" /> 10 questions</li>
            <li className="flex items-center gap-2"><Lock size={16} className="text-violet-soft" /> Answers are never stored</li>
            <li className="flex items-center gap-2"><FlaskConical size={16} className="text-violet-soft" /> Educational, not medical</li>
          </ul>
        </motion.div>
        <motion.div initial={{ opacity: 0, scale: .94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: .8, delay: .15 }}>
          <FeedVisual />
        </motion.div>
      </section>

      <section className="grid gap-5 md:grid-cols-3" aria-label="How it works">
        {STEPS.map(({ icon: Icon, title, text }, i) => (
          <div key={title} className="glass p-6">
            <div className="mb-4 flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-violet/15 text-violet-soft"><Icon size={20} /></span>
              <span className="text-sm text-muted">Step {i + 1}</span>
            </div>
            <h3 className="font-display text-xl font-semibold">{title}</h3>
            <p className="mt-2 leading-relaxed text-muted">{text}</p>
          </div>
        ))}
      </section>

      {info && (
        <section className="glass mt-8 grid gap-6 p-6 sm:grid-cols-3" aria-label="Model facts">
          <Fact value={`${(info.test.accuracy * 100).toFixed(1)}%`} label="accuracy on a held-out test set" />
          <Fact value={info.dataset.n_records.toLocaleString()} label="records in the training dataset" />
          <Fact value={info.features.length} label="habit questions used by the model" />
        </section>
      )}

      <p className="mt-10 max-w-3xl text-sm leading-relaxed text-muted">
        This tool is for education and self-reflection. It compares your answers with patterns in a dataset and cannot diagnose
        any condition or measure your actual cognitive health.
      </p>
    </div>
  )
}

function Fact({ value, label }) {
  return (
    <div>
      <div className="font-display text-4xl font-semibold">{value}</div>
      <div className="mt-1 text-sm text-muted">{label}</div>
    </div>
  )
}
