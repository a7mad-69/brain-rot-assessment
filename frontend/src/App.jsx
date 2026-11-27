import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, RotateCcw, Pencil } from 'lucide-react'
import Landing from './components/Landing.jsx'
import Questionnaire from './components/Questionnaire.jsx'
import Analyzing from './components/Analyzing.jsx'
import Results from './components/Results.jsx'
import { predict, ApiError } from './lib/api.js'
import { QUESTIONS, buildPayload } from './lib/questions.js'

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

export default function App() {
  const [stage, setStage] = useState('landing') // landing | quiz | analyzing | results | error
  const [answers, setAnswers] = useState({})
  const [step, setStep] = useState(0)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const alive = useRef(true)
  useEffect(() => {
    alive.current = true

    return () => {
        alive.current = false
    }
}, [])
  useEffect(() => { window.scrollTo({ top: 0 }) }, [stage])

  const setAnswer = useCallback((key, value) => setAnswers((a) => ({ ...a, [key]: value })), [])

  const submit = useCallback(async () => {
    setStage('analyzing')
    try {
      // The minimum delay only lets the analysis animation finish; the prediction itself is a real API call.
      const [data] = await Promise.all([predict(buildPayload(answers)), wait(2800)])
      if (!alive.current) return
      setResult(data)
      setStage('results')
    } catch (e) {
      if (!alive.current) return
      setError(e instanceof ApiError ? e.message : 'Something unexpected happened.')
      setStage('error')
    }
  }, [answers])

  const retake = () => { setAnswers({}); setStep(0); setResult(null); setStage('landing') }

  return (
    <AnimatePresence mode="wait">
      <motion.main key={stage} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: .25 }}>
        {stage === 'landing' && <Landing onStart={() => { setStep(0); setStage('quiz') }} />}
        {stage === 'quiz' && (
          <Questionnaire answers={answers} setAnswer={setAnswer} step={step} setStep={setStep}
                         onExit={() => setStage('landing')} onSubmit={submit} />
        )}
        {stage === 'analyzing' && <Analyzing />}
        {stage === 'results' && result && <Results data={result} onRetake={retake} />}
        {stage === 'error' && (
          <div className="grid min-h-screen place-items-center px-6">
            <div className="glass max-w-md p-8 text-center" role="alert">
              <span className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-orange-400/15 text-orange-300"><AlertTriangle /></span>
              <h2 className="font-display text-2xl font-semibold">We couldn’t get your result</h2>
              <p className="mt-2 text-muted">{error}</p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button className="btn-primary" onClick={submit}><RotateCcw size={18} /> Try again</button>
                <button className="btn-ghost" onClick={() => { setStep(QUESTIONS.length - 1); setStage('quiz') }}><Pencil size={18} /> Edit answers</button>
              </div>
            </div>
          </div>
        )}
      </motion.main>
    </AnimatePresence>
  )
}
