import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        'background-primary': '#0D0D1A',
        'background-secondary': '#1A1A2E',
        'text-primary': '#E0E0E0',
        'text-secondary': '#A0A0B0',
        'accent-primary': '#4D4DFF',
        'accent-secondary': '#FF00FF',
        'accent-tertiary': '#8A2BE2',
        'border-default': 'rgba(255, 255, 255, 0.1)',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      borderRadius: {
        button: '8px',
        container: '16px',
      },
      boxShadow: {
        glow: '0 0 15px rgba(77, 77, 255, 0.5), 0 0 25px rgba(77, 77, 255, 0.3)',
      },
      animation: {
        'pulse-slow': 'pulse 2.5s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        pulse: {
          '0%, 100%': { opacity: '0.75', transform: 'scale(1)' },
          '50%': { opacity: '1', transform: 'scale(1.05)' },
        },
      },
    },
  },
  plugins: [],
};

export default config;
