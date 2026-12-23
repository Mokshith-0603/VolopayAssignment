import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          orange: '#FF6B00',
          'orange-light': '#FF8A24',
          'orange-deep': '#E85D00',
          'orange-tint': '#FFF1E5',
          navy: '#081521',
          'navy-soft': '#10202E',
          'dark-bg': '#07111B',
          'dark-card': '#101B26',
          'dark-elevated': '#172534',
          'dark-border': '#263747',
          'dark-accent': '#FF7A00',
        },
        surface: {
          page: '#F8F9FB',
          card: '#FFFFFF',
          border: '#E4E7EC',
        },
        ink: {
          primary: '#101828',
          secondary: '#667085',
          dark: '#F8FAFC',
          'dark-muted': '#A5B4C5',
        },
      },
      fontFamily: {
        heading: ['var(--font-plus-jakarta)', 'system-ui', 'sans-serif'],
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 2px 12px -2px rgba(8, 21, 33, 0.06), 0 1px 3px rgba(8, 21, 33, 0.04)',
        elevated: '0 12px 32px -8px rgba(8, 21, 33, 0.12), 0 4px 12px -2px rgba(8, 21, 33, 0.06)',
        glow: '0 8px 24px -6px rgba(255, 107, 0, 0.35)',
      },
      borderRadius: {
        xl: '0.875rem',
        '2xl': '1.125rem',
      },
    },
  },
  plugins: [],
};

export default config;
