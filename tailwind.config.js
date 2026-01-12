/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Space Grotesk', 'sans-serif'],
        mono: ['Fira Code', 'monospace'],
      },
      colors: {
        'neo-bg': '#f0f0f0',
        'neo-black': '#1a1a1a',
        'neo-white': '#ffffff',
        'neo-purple': '#a78bfa',
        'neo-yellow': '#facc15',
        'neo-green': '#4ade80',
        'neo-red': '#f87171',
        'neo-blue': '#60a5fa',
        'neo-gray': '#94a3b8',
      },
      boxShadow: {
        neo: '4px 4px 0px 0px #000000',
        'neo-sm': '2px 2px 0px 0px #000000',
        'neo-lg': '8px 8px 0px 0px #000000',
      },
    },
  },
  plugins: [],
};
