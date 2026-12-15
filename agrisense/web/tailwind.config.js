/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        paper: 'var(--color-paper)',
        'paper-warm': 'var(--color-paper-warm)',
        'paper-muted': 'var(--color-paper-muted)',
        forest: 'var(--color-forest)',
        'forest-dark': 'var(--color-forest-dark)',
        'forest-light': 'var(--color-forest-light)',
        moss: 'var(--color-moss)',
        'moss-light': 'var(--color-moss-light)',
        marigold: 'var(--color-marigold)',
        'marigold-light': 'var(--color-marigold-light)',
        terracotta: 'var(--color-terracotta)',
        'terracotta-light': 'var(--color-terracotta-light)',
        soil: 'var(--color-soil)',
        'soil-muted': 'var(--color-soil-muted)',
        clay: 'var(--color-clay)',
        'clay-light': 'var(--color-clay-light)',
      },
      fontFamily: {
        serif: ['Fraunces', 'Rozha One', 'serif'],
        sans: ['Instrument Sans', 'Noto Sans Devanagari', 'Mukta', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
        hindi: ['Noto Sans Devanagari', 'Mukta', 'sans-serif'],
      },
      boxShadow: {
        'stamp': '0 2px 0 0 rgba(43, 33, 24, 0.12), inset 0 0 0 1px rgba(43, 33, 24, 0.15)',
        'field': '0 4px 16px -2px rgba(31, 58, 43, 0.08), 0 1px 2px 0 rgba(31, 58, 43, 0.04)',
        'field-lg': '0 12px 32px -4px rgba(31, 58, 43, 0.12), 0 2px 6px 0 rgba(31, 58, 43, 0.06)',
      },
      borderRadius: {
        'stamp': '3px',
      }
    },
  },
  plugins: [],
}
