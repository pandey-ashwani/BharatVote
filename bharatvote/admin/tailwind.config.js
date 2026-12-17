/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: '#142B4A',
        saffron: '#FF9933',
        indiaGreen: '#138808',
        bgOffWhite: '#F7F9FC',
      },
    },
  },
  plugins: [],
};
