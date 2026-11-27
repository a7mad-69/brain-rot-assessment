/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#070B1A',
        panel: '#0D1326',
        panel2: '#121A33',
        line: 'rgba(148,163,255,0.14)',
        violet: { DEFAULT: '#8B5CF6', soft: '#A78BFA' },
        electric: { DEFAULT: '#3B82F6', soft: '#60A5FA', cyan: '#38BDF8' },
        text: '#E8EBF7',
        muted: '#8F99BA',
      },
      fontFamily: {
        display: ['"Bricolage Grotesque Variable"', 'system-ui', 'sans-serif'],
        sans: ['"DM Sans Variable"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(139,92,246,.35), 0 10px 40px -8px rgba(99,102,241,.55)',
      },
    },
  },
  plugins: [],
}
