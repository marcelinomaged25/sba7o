/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        cairo: ['Cairo', 'sans-serif'],
      },
      colors: {
        xmas: {
          paper: '#FFFDF9',
          muted: '#EEF3F0',
          surface: '#FFFFFF',
          inverse: '#0B2418',
          ink: '#0B1F14',
          red: '#D62828',
          'red-dark': '#991B1B',
          green: '#15803D',
          'green-bright': '#16A34A',
          'green-forest': '#14532D',
          'green-dark': '#0B2418',
          snow: '#FFFFFF',
          cream: '#FFFDF9',
          ice: '#EEF5F0',
          gold: '#FACC15',
        },
      },
    },
  },
  plugins: [],
};
