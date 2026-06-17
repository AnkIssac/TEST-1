/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        quipbg1: '#1a0533',
        quipbg2: '#2d0a6e',
        quipgold: '#ffd23f',
        quiporange: '#f97316',
        quippurple: '#a855f7',
      },
      fontFamily: {
        display: ['Lilita One', 'Boogaloo', 'system-ui', 'sans-serif'],
        body: ['system-ui', 'Avenir', 'Helvetica', 'Arial', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
