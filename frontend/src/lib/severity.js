// Result colours: green (lowest) -> yellow -> orange -> red (highest). Order matches the backend.
export const SEVERITY_ORDER = ['low', 'mild', 'severe', 'critical']

export const SEVERITY = {
  low:      { color: '#34D399', soft: 'rgba(52,211,153,.13)',  badge: 'Lowest severity',
              blurb: 'Your habits resemble people in the dataset whose focus tests looked normal.' },
  mild:     { color: '#FACC15', soft: 'rgba(250,204,21,.12)',  badge: 'Mild severity',
              blurb: 'Your habits resemble people in the dataset who showed mild signs of attentional strain.' },
  severe:   { color: '#FB923C', soft: 'rgba(251,146,60,.13)',  badge: 'Severe severity',
              blurb: 'Your habits resemble people in the dataset whose focus was noticeably fragmented.' },
  critical: { color: '#F43F5E', soft: 'rgba(244,63,94,.13)',   badge: 'Highest severity',
              blurb: 'Your habits resemble the small group in the dataset with the most pronounced focus and burnout scores.' },
}

export const STATUS = {
  attention: { label: 'Needs attention', color: '#FB923C' },
  watch:     { label: 'Worth watching',  color: '#FACC15' },
  ok:        { label: 'Typical range',   color: '#34D399' },
  info:      { label: 'For context',     color: '#8F99BA' },
}
