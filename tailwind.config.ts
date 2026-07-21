import type { Config } from 'tailwindcss';

// Color tokens are pulled directly from Section 7 of the design spec
// ("Color Theme System"). Base (background/card/text) is fixed regardless
// of accent. Accent is exposed as a CSS variable (--accent) so it can be
// swapped at runtime from Settings → Appearance without a rebuild.
const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        base: {
          bg: '#0A0A0B', // near-black background
          card: '#18181B', // dark-grey cards / list rows
          'card-hover': '#212124',
          border: '#2A2A2E',
        },
        text: {
          primary: '#F5F5F4', // white/off-white
          secondary: '#9B9B9F', // muted grey (Recents label, subtitles)
        },
        warn: '#F0645A', // coral/red for Log out, destructive actions
        // Runtime-swappable accent (defaults to Signal Amber, spec's default)
        accent: {
          DEFAULT: 'var(--accent, #E8935A)',
          fg: 'var(--accent-fg, #1A1207)', // text/icon color drawn ON the accent
        },
      },
      fontFamily: {
        // Serif display face for headings ("What can we tackle together?",
        // Settings title, side-nav wordmark) per spec Section 2/4/6.
        serif: ['var(--font-serif)', 'Georgia', 'serif'],
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        pill: '999px',
      },
    },
  },
  plugins: [],
};

export default config;
