// Simple stroke marks that hint at each platform (not official logos).
const base = { width: 34, height: 34, viewBox: '0 0 24 24', fill: 'none', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' }

export function TikTokIcon({ color = '#25F4EE', ...p }) {
  return (
    <svg {...base} stroke={color} {...p} aria-hidden="true">
      <path d="M14 3v11.2a3.7 3.7 0 1 1-3.7-3.7" />
      <path d="M14 3c.3 2.6 2 4.4 5 4.6" />
    </svg>
  )
}
export function ReelsIcon({ color = '#F472B6', ...p }) {
  return (
    <svg {...base} stroke={color} {...p} aria-hidden="true">
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <path d="M3.8 8.5h16.4M9 3.7l2.6 4.8M14.5 3.7l2.6 4.8" />
      <path d="M10.5 12.6l3.6 2.1-3.6 2.1z" fill={color} />
    </svg>
  )
}
export function ShortsIcon({ color = '#FF5A5F', ...p }) {
  return (
    <svg {...base} stroke={color} {...p} aria-hidden="true">
      <path d="M9 4.5l7.5 4a2.6 2.6 0 0 1 0 4.6l-1.2.7" />
      <path d="M15 19.5l-7.5-4a2.6 2.6 0 0 1 0-4.6l1.2-.7" />
      <path d="M10.4 9.6v4.8l4-2.4z" fill={color} />
    </svg>
  )
}
export function SnapIcon({ color = '#FACC15', ...p }) {
  return (
    <svg {...base} stroke={color} {...p} aria-hidden="true">
      <path d="M12 3.2c-2.9 0-4.8 2.1-4.8 5v2c-.8.4-1.6.5-2.5.5.5 1.2 1.4 1.6 2.4 1.8-.3 1.3-1.1 2.2-2.4 2.6 1.3.4 2.6.5 3.6.9.4.5 1 1.3 3.7 1.3s3.3-.8 3.7-1.3c1-.4 2.3-.5 3.6-.9-1.3-.4-2.1-1.3-2.4-2.6 1-.2 1.9-.6 2.4-1.8-.9 0-1.7-.1-2.5-.5v-2c0-2.9-1.9-5-4.8-5z" />
    </svg>
  )
}

export const PLATFORM_ICONS = {
  'TikTok': TikTokIcon,
  'Instagram Reels': ReelsIcon,
  'YouTube Shorts': ShortsIcon,
  'Snapchat Spotlight': SnapIcon,
}
