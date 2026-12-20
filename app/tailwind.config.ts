import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          navy: '#1F3A5F',
          navyDark: '#16293F',
          navyMid: '#2C4E7A',
          navySoft: '#EEF2F8',
          gold: '#C9A063',
          goldLight: '#E3C48B',
          goldSoft: '#FBF5EA',
          bg: '#F5F6F8',
          line: '#E6E8EC',
          ink: '#1F2933',
          muted: '#6B7280',
        },
      },
      borderRadius: {
        card: '14px',
        soft: '12px',
      },
      boxShadow: {
        card: '0 1px 2px rgba(16,24,40,0.04), 0 1px 3px rgba(16,24,40,0.06)',
        pop: '0 8px 28px rgba(16,24,40,0.14)',
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          'PingFang SC',
          'Microsoft YaHei',
          'Helvetica Neue',
          'Arial',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
}

export default config
