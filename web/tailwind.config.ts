import type { Config } from 'tailwindcss';

const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: v('bg'),
        surface: v('surface'),
        border: v('border'),
        fg: v('fg'),
        muted: v('muted'),
        primary: v('primary'),
        'primary-fg': v('primary-fg'),
        positive: v('positive'),
        negative: v('negative'),
      },
      // System stack with Arabic coverage: no network font download, so builds work offline.
      fontFamily: {
        sans: [
          '"Segoe UI"',
          'Tahoma',
          '"Noto Sans Arabic"',
          '"Geeza Pro"',
          'system-ui',
          '-apple-system',
          'Roboto',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
};

export default config;
