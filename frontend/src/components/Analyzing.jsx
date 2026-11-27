import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Brain } from 'lucide-react'

const STEPS = [
  'Preparing your answers',
  'Running the Random Forest model',
  'Comparing your habits with the dataset',
  'Building your recommendations',
]

export default function Analyzing() {
  const [i, setI] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setI((n) => Math.min(n + 1, STEPS.length - 1)), 750)
    return () => clearInterval(t)
  }, [])
  return (
    <div className="grid min-h-screen place-items-center px-6" role="status" aria-live="polite">
      <motion.div initial={{ opacity: 0, scale: .96 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
        <div className="relative mx-auto mb-10 grid h-40 w-40 place-items-center">
          <div className="spin-slow absolute inset-0 rounded-full"
               style={{ background: 'conic-gradient(from 0deg, transparent 0 55%, #8B5CF6 80%, #38BDF8 100%)',
                        WebkitMask: 'radial-gradient(farthest-side, transparent calc(100% - 5px), #000 calc(100% - 4px))',
                        mask: 'radial-gradient(farthest-side, transparent calc(100% - 5px), #000 calc(100% - 4px))' }} />
          <div className="ring-pulse grid h-24 w-24 place-items-center rounded-full bg-violet/15"
               style={{ boxShadow: '0 0 50px rgba(139,92,246,.5)' }}>
            <Brain size={38} className="text-violet-soft" />
          </div>
        </div>
        <h2 className="font-display text-3xl font-semibold">Analysing your habits</h2>
        <motion.p key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-3 text-muted">{STEPS[i]}</motion.p>
      </motion.div>
    </div>
  )
}
