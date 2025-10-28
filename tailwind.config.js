/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Grahm Bell dark theme
        dark: {
          bg: '#050505',
          bgAlt: '#0a0a0a',
          border: '#1a1a1a',
          text: '#ffffff',
          textSecondary: '#b0b0b0',
        },
        // Blue accents (fin.ai primary)
        blue: {
          primary: '#1e40af',
          light: '#3b82f6',
          lighter: '#60a5fa',
          accent: '#0ea5e9',
        },
        // Dashboard palette derived from Next design
        'background-primary': '#050505',
        'background-secondary': '#0a0a0a',
        'text-primary': '#f5f5f5',
        'text-secondary': 'rgba(245, 245, 245, 0.65)',
        'accent-primary': '#ff4f00',
        'accent-secondary': '#f8a145',
        'accent-tertiary': '#ffd9a0',
        'border-default': 'rgba(255, 255, 255, 0.08)',
      },
      backgroundImage: {
        'gradient-fin': 'linear-gradient(135deg, #050505 0%, #0a0a0a 100%)',
        'gradient-blue': 'linear-gradient(135deg, #1e40af 0%, #3b82f6 100%)',
      },
      backdropBlur: {
        xs: '2px',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        button: '8px',
        container: '16px',
      },
      boxShadow: {
        'fin-soft': '0 4px 12px rgba(0, 0, 0, 0.3)',
        'fin-medium': '0 8px 24px rgba(0, 0, 0, 0.4)',
        'blue-glow': '0 0 20px rgba(30, 64, 175, 0.3)',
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
}
