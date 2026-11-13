/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
      colors: {
        page: 'var(--bg)', card: 'var(--card)', ink: 'var(--ink)', muted: 'var(--muted)', line: 'var(--line)',
        accent: 'var(--accent)', onaccent: 'var(--accent-ink)', accentsoft: 'var(--accent-soft)',
        ok: 'var(--green)', oksoft: 'var(--green-soft)', warn: 'var(--amber)', warnsoft: 'var(--amber-soft)',
        bad: 'var(--red)', badsoft: 'var(--red-soft)', field: 'var(--field)',
      },
      borderRadius: { card: '14px' },
      keyframes: {
        // Movement only, never starts invisible (trap T8).
        'sheet-up': { from: { transform: 'translateY(24px)' }, to: { transform: 'none' } },
      },
      animation: { 'sheet-up': 'sheet-up 150ms ease-out' },
    },
  },
  plugins: [],
}
