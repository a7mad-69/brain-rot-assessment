import { Smartphone, Clock, Layers, Timer, Zap, Moon, BedDouble, Shuffle, User } from 'lucide-react'

// One entry per model feature. Keys match the backend schema exactly.
// Slider ranges sit inside the API's hard bounds (backend/app/config.py).
export const QUESTIONS = [
  { key: 'primary_platform', type: 'platform', icon: Smartphone,
    title: 'Which short-form app do you use the most?',
    hint: 'Pick the one where most of your scrolling happens.' },
  { key: 'daily_short_form_hours', type: 'slider', icon: Clock, min: 0, max: 12, step: 0.5, unit: 'h', decimals: 1,
    title: 'How many hours a day do you watch short-form video?',
    hint: 'Reels, Shorts, TikToks, Spotlight. Check your app’s screen-time page for a real number.',
    anchors: ['Barely any', 'Most of my day'] },
  { key: 'total_screen_time_hours', type: 'slider', icon: Smartphone, min: 1, max: 18, step: 0.5, unit: 'h', decimals: 1,
    title: 'What is your total daily screen time?',
    hint: 'Phone, laptop, tablet and TV together. It must be at least your short-form time.',
    anchors: ['1 hour', '18 hours'] },
  { key: 'scroll_sessions_day', type: 'slider', icon: Layers, min: 1, max: 40, step: 1, unit: 'times', decimals: 0,
    title: 'How many separate times a day do you open a short-form feed?',
    hint: 'Each time you pick up your phone and start scrolling counts as one session.',
    anchors: ['A few times', 'Constantly'] },
  { key: 'avg_clip_duration_sec', type: 'slider', icon: Timer, min: 3, max: 40, step: 1, unit: 'sec', decimals: 0,
    title: 'How long is the typical clip you watch?',
    hint: 'Most short-form clips run between 6 and 20 seconds.',
    anchors: ['Very short', 'Long clips'] },
  { key: 'swipes_per_minute', type: 'cards', icon: Zap,
    title: 'How fast do you move through videos?',
    hint: 'Choose the pace that feels most like you.',
    options: [
      { value: 3, title: 'I linger', desc: 'About 3 swipes a minute' },
      { value: 5, title: 'Steady', desc: 'About 5 swipes a minute' },
      { value: 7, title: 'Quick', desc: 'About 7 swipes a minute' },
      { value: 11, title: 'Rapid-fire', desc: '10 or more swipes a minute' },
    ] },
  { key: 'bedtime_scroll_min', type: 'slider', icon: Moon, min: 0, max: 180, step: 5, unit: 'min', decimals: 0,
    title: 'How long do you scroll in bed before sleeping?',
    hint: 'Time spent on short-form video after you have gone to bed.',
    anchors: ['Not at all', '3 hours'] },
  { key: 'total_sleep_hours', type: 'slider', icon: BedDouble, min: 3, max: 11, step: 0.5, unit: 'h', decimals: 1,
    title: 'How many hours do you sleep on a typical night?',
    hint: 'Actual sleep, not time in bed.',
    anchors: ['3 hours', '11 hours'] },
  { key: 'multitasking_score', type: 'slider', icon: Shuffle, min: 1, max: 10, step: 0.5, unit: '/ 10', decimals: 1,
    title: 'How often do you do something else while watching?',
    hint: 'Chatting, eating, studying, a second screen. 1 means never, 10 means always.',
    anchors: ['Never', 'Always'] },
  { key: 'age', type: 'slider', icon: User, min: 16, max: 65, step: 1, unit: 'years', decimals: 0,
    title: 'How old are you?',
    hint: 'The dataset covers ages 16 to 55, so results outside that range are less reliable.',
    anchors: ['16', '65'] },
]

export const PLATFORMS = ['TikTok', 'Instagram Reels', 'YouTube Shorts', 'Snapchat Spotlight']

// Returns an error string, or null when the current answer is acceptable.
export function validate(question, answers) {
  const v = answers[question.key]
  if (v === undefined || v === null || v === '') {
    return question.type === 'slider' ? 'Move the slider to set your answer.' : 'Please choose an option.'
  }
  if (question.type === 'slider' && (v < question.min || v > question.max)) return 'That value is out of range.'
  if (question.key === 'total_screen_time_hours' && v < answers.daily_short_form_hours) {
    return `Total screen time can’t be lower than your short-form time (${answers.daily_short_form_hours} h).`
  }
  if (question.key === 'total_sleep_hours' && v + (answers.total_screen_time_hours ?? 0) > 24) {
    return 'Sleep plus screen time can’t add up to more than 24 hours.'
  }
  return null
}

const INTEGER_KEYS = ['age', 'scroll_sessions_day', 'bedtime_scroll_min']

// Builds the exact payload the API expects (and nothing else).
export function buildPayload(answers) {
  const payload = {}
  for (const q of QUESTIONS) {
    const v = answers[q.key]
    payload[q.key] = INTEGER_KEYS.includes(q.key) ? Math.round(v) : v
  }
  return payload
}
