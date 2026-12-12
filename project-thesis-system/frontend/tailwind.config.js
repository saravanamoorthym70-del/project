/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['"IBM Plex Sans"', 'system-ui', 'Segoe UI', 'sans-serif'] },
      colors: {
        ink: { 50: '#f4f6fa', 100: '#e8ecf3', 200: '#d3dae6', 300: '#aab5c8', 400: '#7c8aa3', 500: '#5a6a85', 600: '#44526b', 700: '#33405a', 800: '#1f2a44', 900: '#14213d' },
        brand: { 50: '#eef2ff', 100: '#dde5ff', 500: '#3b5bdb', 600: '#2447d6', 700: '#1c39ad' },
      },
    },
  },
  plugins: [],
};
