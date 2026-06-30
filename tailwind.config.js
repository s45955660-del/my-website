/** @type {import('tailwindcss').Config} */

export default {

  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],

  theme: {

    extend: {

      colors: {

        brand: {

          50: '#FFF8F2',

          100: '#FFEAD6',

          200: '#FFD4AD',

          300: '#FFB87A',

          400: '#FF943D',

          500: '#FF7020',

          600: '#E85A0E',

        },

        ink: {

          DEFAULT: '#5C4A3A',

          soft: '#7A6654',

          muted: '#9A8572',

        },

        cream: '#FFF8F0',

        peach: '#FFE4CC',

        warm: '#FF7020',

        softpink: '#FFD6E0',

        mint: '#C8F0D8',

      },

      animation: {

        'bounce-soft': 'bounce-soft 0.6s ease-out',

        'pulse-glow': 'pulse-glow 1.5s ease-in-out infinite',

        unlock: 'unlock 0.5s ease-out',

      },

      keyframes: {

        'bounce-soft': {

          '0%, 100%': { transform: 'scale(1)' },

          '50%': { transform: 'scale(1.08)' },

        },

        'pulse-glow': {

          '0%, 100%': { boxShadow: '0 0 0 0 rgba(255, 112, 32, 0.35)' },

          '50%': { boxShadow: '0 0 20px 8px rgba(255, 112, 32, 0.15)' },

        },

        unlock: {

          '0%': { transform: 'scale(0.8)', opacity: '0.5' },

          '50%': { transform: 'scale(1.15)' },

          '100%': { transform: 'scale(1)', opacity: '1' },

        },

      },

    },

  },

  plugins: [],

}

