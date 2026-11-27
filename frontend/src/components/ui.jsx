import { Brain } from 'lucide-react'

export function Logo({ onClick }) {
  return (
    <button onClick={onClick} className="group flex items-center gap-2.5 rounded-xl" aria-label="Brain Rot Assessment home">
      <span className="grid h-9 w-9 place-items-center rounded-xl shadow-glow"
            style={{ background: 'linear-gradient(135deg,#8B5CF6,#3B82F6)' }}>
        <Brain size={19} className="text-white" />
      </span>
      <span className="font-display text-lg font-semibold tracking-tight">Brain Rot Assessment</span>
    </button>
  )
}

export function ProgressBar({ value }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10" role="progressbar"
         aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value)}>
      <div className="h-full rounded-full transition-[width] duration-500 ease-out"
           style={{ width: `${value}%`, background: 'linear-gradient(90deg,#8B5CF6,#38BDF8)' }} />
    </div>
  )
}

export function ErrorBanner({ children }) {
  return (
    <div role="alert" className="rounded-2xl border border-orange-400/30 bg-orange-400/10 px-4 py-3 text-sm text-orange-200">
      {children}
    </div>
  )
}
