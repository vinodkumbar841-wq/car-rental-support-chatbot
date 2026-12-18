/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        royalBlue: '#1D63FF',
        deepNavy: '#0A2252',
        skyAccent: '#3898FF',
        iceBg: '#F4F7FC',
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Space Grotesk', 'Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glass: '0 12px 35px rgba(8, 25, 66, 0.25)',
        glow: '0 8px 25px rgba(29, 99, 255, 0.35)',
      },
    },
  },
  plugins: [],
};
