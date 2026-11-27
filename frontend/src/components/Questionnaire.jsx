import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Sparkles } from 'lucide-react'
import { QUESTIONS, validate } from '../lib/questions.js'
import { Logo, ProgressBar, ErrorBanner } from './ui.jsx'
import { SliderInput, PlatformCards, OptionCards } from './inputs.jsx'

const variants = {
  enter: (dir) => ({ opacity: 0, x: dir * 48 }),
  center: { opacity: 1, x: 0 },
  exit: (dir) => ({ opacity: 0, x: dir * -48 }),
}

export default function Questionnaire({ answers, setAnswer, step, setStep, onExit, onSubmit }) {
  const [dir, setDir] = useState(1)
  const [showError, setShowError] = useState(false)
  const q = QUESTIONS[step]
  const error = validate(q, answers)
  const isLast = step === QUESTIONS.length - 1
  const Icon = q.icon

  useEffect(() => { setShowError(false) }, [step])

  const next = () => {
    if (error) { setShowError(true); return }
    if (isLast) { onSubmit(); return }
    setDir(1); setStep(step + 1)
  }
  const back = () => {
    if (step === 0) { onExit(); return }
    setDir(-1); setStep(step - 1)
  }

  // Enter advances, as long as focus isn't on a button (which handles Enter itself).
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') next() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className="mx-auto flex min-h-screen max-w-2xl flex-col px-5 pb-10 pt-6 sm:px-8">
      <header className="flex items-center justify-between"><Logo onClick={onExit} /></header>

      <div className="mt-10">
        <div className="mb-3 flex items-center justify-between text-sm text-muted">
          <span>Question {step + 1} of {QUESTIONS.length}</span>
          <span>{Math.round((step / QUESTIONS.length) * 100)}% complete</span>
        </div>
        <ProgressBar value={((step + 1) / QUESTIONS.length) * 100} />
      </div>

      <div className="relative flex flex-1 items-center py-8">
        <AnimatePresence mode="wait" custom={dir} initial={false}>
          <motion.section
            key={q.key} custom={dir} variants={variants} initial="enter" animate="center" exit="exit"
            transition={{ duration: .28, ease: 'easeOut' }}
            className="glass w-full p-6 sm:p-9" aria-labelledby="q-title"
          >
            <span className="mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-violet/15 text-violet-soft"><Icon size={24} /></span>
            <h2 id="q-title" className="font-display text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{q.title}</h2>
            <p className="mb-8 mt-3 text-muted">{q.hint}</p>

            {q.type === 'slider' && <SliderInput q={q} value={answers[q.key]} onChange={(v) => setAnswer(q.key, v)} />}
            {q.type === 'platform' && <PlatformCards value={answers[q.key]} onChange={(v) => setAnswer(q.key, v)} />}
            {q.type === 'cards' && <OptionCards q={q} value={answers[q.key]} onChange={(v) => setAnswer(q.key, v)} />}

            <div className="mt-6 min-h-[3rem]">{showError && error && <ErrorBanner>{error}</ErrorBanner>}</div>
          </motion.section>
        </AnimatePresence>
      </div>

      <div className="flex items-center justify-between gap-4">
        <button className="btn-ghost" onClick={back}><ArrowLeft size={18} /> Back</button>
        <button className={`btn-primary ${error ? "opacity-60" : ""}`} onClick={next} aria-disabled={!!error}>
          {isLast ? <>See my results <Sparkles size={18} /></> : <>Next <ArrowRight size={18} /></>}
        </button>
      </div>
    </div>
  )
}
