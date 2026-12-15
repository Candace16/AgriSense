/**
 * AgriSense Design System Tokens
 * "Field notebook meets satellite survey"
 * 
 * Palette:
 * - paper: #F4EFE4 (sunlit field notebook pages)
 * - forest: #1F3A2B (dense Himalayan deodar & pine canopy)
 * - moss: #5C7A3E (healthy terraced paddy & orchards)
 * - marigold: #E0A100 (auspicious Himalayan genda blossom, urgent actions)
 * - terracotta: #C4582F (Kumaoni earthenware, blight alert)
 * - soil: #2B2118 (rich mountain loam body text)
 * - clay: #8E7E70 / #D8CFC4 (stone bunds, field dividers)
 */

export const tokens = {
  colors: {
    light: {
      paper: '#F4EFE4',
      paperWarm: '#FAF6ED',
      paperMuted: '#EAE3D2',
      forest: '#1F3A2B',
      forestDark: '#14271C',
      forestLight: '#2C4E3B',
      moss: '#5C7A3E',
      mossLight: '#739651',
      marigold: '#E0A100',
      marigoldLight: '#F5B71A',
      terracotta: '#C4582F',
      terracottaLight: '#D86E45',
      soil: '#2B2118',
      soilMuted: '#584C42',
      clay: '#8E7E70',
      clayLight: '#D8CFC4',
      border: '#D3C8B8',
    },
    // "Night field": deep green-black earth, paper-toned text, tuned contrast
    night: {
      paper: '#0F1813',        // deep nocturnal terrace
      paperWarm: '#15221B',    // elevated card surface
      paperMuted: '#1A2A22',   // subtle interactive hover
      forest: '#EDE7DA',       // inverted high contrast headings
      forestDark: '#FFFFFF',
      forestLight: '#D3CBC0',
      moss: '#7BA458',         // lifted for nocturnal contrast
      mossLight: '#94BE6E',
      marigold: '#F2B31E',     // golden glow in darkness
      marigoldLight: '#FFCA47',
      terracotta: '#DF6D41',   // warm ember alert
      terracottaLight: '#E8845D',
      soil: '#EDE7DA',         // primary legible text
      soilMuted: '#A69E92',    // secondary metadata
      clay: '#415549',         // dark field dividers
      clayLight: '#2B3B31',
      border: '#27382F',
    },
  },
  typography: {
    fonts: {
      serif: 'Fraunces, Rozha One, Georgia, serif',
      sans: '"Instrument Sans", "Noto Sans Devanagari", Mukta, system-ui, sans-serif',
      mono: '"JetBrains Mono", Consolas, monospace',
      hindi: '"Noto Sans Devanagari", Mukta, sans-serif',
    },
    sizes: {
      xs: '0.75rem',    // 12px
      sm: '0.875rem',   // 14px
      base: '1rem',      // 16px
      lg: '1.125rem',   // 18px
      xl: '1.25rem',    // 20px
      '2xl': '1.5rem',  // 24px
      '3xl': '1.875rem',// 30px
      '4xl': '2.25rem', // 36px
      '5xl': '3rem',    // 48px
      '6xl': '3.75rem', // 60px
    },
    lineHeights: {
      tight: 1.15,
      snug: 1.25,
      normal: 1.45,
      relaxed: 1.65,
      loose: 1.85,
      hindi: 1.6,       // Ensures upper and lower Devanagari matras are never clipped
    },
  },
  spacing: {
    1: '0.25rem',  // 4px
    2: '0.5rem',   // 8px
    3: '0.75rem',  // 12px
    4: '1rem',     // 16px
    5: '1.25rem',  // 20px
    6: '1.5rem',   // 24px
    8: '2rem',     // 32px
    10: '2.5rem',  // 40px
    12: '3rem',    // 48px
    16: '4rem',    // 64px
    20: '5rem',    // 80px
  },
  radii: {
    none: '0',
    sm: '2px',
    base: '4px',
    md: '6px',
    lg: '8px',
    pill: '9999px',
    stamp: '3px',  // slightly irregular organic paper stamp
  },
  shadows: {
    stamp: '0 2px 0 0 rgba(43, 33, 24, 0.12), inset 0 0 0 1px rgba(43, 33, 24, 0.15)',
    field: '0 4px 16px -2px rgba(31, 58, 43, 0.08), 0 1px 2px 0 rgba(31, 58, 43, 0.04)',
    fieldLg: '0 12px 32px -4px rgba(31, 58, 43, 0.12), 0 2px 6px 0 rgba(31, 58, 43, 0.06)',
    innerNotebook: 'inset 0 1px 3px 0 rgba(0, 0, 0, 0.06)',
  },
  motion: {
    duration: {
      instant: '100ms',
      quick: '180ms',
      base: '280ms',
      deliberate: '450ms',
      sweep: '2200ms',   // Leaf scan sweep rate
    },
    easing: {
      natural: [0.22, 1, 0.36, 1] as const, // Calm human deceleration
      linear: 'linear' as const,
    },
  },
  targets: {
    minTapStandard: '44px',
    minTapSimpleMode: '56px',
  },
} as const;

export type DesignTokens = typeof tokens;
