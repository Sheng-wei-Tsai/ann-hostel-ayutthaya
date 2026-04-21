import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/**/*.{ts,tsx}',
    './src/app/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        cream: 'var(--color-cream)',
        brown: 'var(--color-brown)',
        sand: 'var(--color-sand)',
        charcoal: 'var(--color-charcoal)',
        celadon: 'var(--color-celadon)',
        gold: 'var(--color-gold)',
        terracotta: 'var(--color-terracotta)',
        error: 'var(--color-error)',
        success: 'var(--color-success)',
        pending: 'var(--color-pending)',
      },
      fontFamily: {
        display: 'var(--font-display)',
        body: 'var(--font-body)',
        mono: 'var(--font-mono)',
      },
      boxShadow: {
        card: '0 2px 16px rgb(108 82 66 / 0.08)',
        float: '0 8px 40px rgb(108 82 66 / 0.14)',
        modal: '0 24px 80px rgb(43 36 32 / 0.20)',
      },
      transitionDuration: {
        fast: '160ms',
        base: '240ms',
        slow: '360ms',
        crawl: '2400ms',
      },
      transitionTimingFunction: {
        standard: 'cubic-bezier(0.2, 0.7, 0.2, 1)',
        spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      },
      maxWidth: {
        content: '1120px',
        wide: '1440px',
        mobile: '640px',
      },
      screens: {
        sm: '640px',
        md: '768px',
        lg: '1024px',
        xl: '1280px',
        '2xl': '1536px',
      },
    },
  },
  plugins: [],
}

export default config
