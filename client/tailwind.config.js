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
        clay: {
          cream: '#f4e9d8',
          text: '#2a1a0a',
          amber: '#c07a20',
          plate: '#1a2a6e',
          badge: '#1a1a2e',
        },
      },
      fontFamily: {
        heading: ['Luckiest Guy', 'Lilita One', 'system-ui', 'sans-serif'],
        display: ['Chewy', 'Fredoka One', 'Lilita One', 'system-ui', 'sans-serif'],
        body: ['Nunito', 'system-ui', 'Avenir', 'Helvetica', 'Arial', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
