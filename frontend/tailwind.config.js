export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}'
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['TT Hoves Pro', 'Segoe UI', 'Tahoma', 'Arial', 'sans-serif'],
        display: ['TT Hoves Pro', 'Segoe UI', 'Tahoma', 'Arial', 'sans-serif']
      },
      colors: {
        blue: {
          50: '#f2f6ff',
          100: '#e6edff',
          200: '#c9d8f8',
          300: '#a6beee',
          400: '#6e90d6',
          500: '#3f66bb',
          600: '#2b509f',
          700: '#1B3F92',
          800: '#17357a',
          900: '#132d67'
        },
        ink: {
          50: '#f7f8fb',
          100: '#eef2f8',
          200: '#dce4ef',
          300: '#c4d0e0',
          400: '#9caec8',
          500: '#6f88ad',
          600: '#4d678f',
          700: '#39506f',
          800: '#23344b',
          900: '#0f1727'
        },
        canvas: '#f3efe8',
        paper: '#fffaf3',
        teal: {
          50: '#effcf9',
          100: '#d8f6ef',
          200: '#b3eadf',
          300: '#82dbc8',
          400: '#4cc7b0',
          500: '#23af98',
          600: '#168b79',
          700: '#126a5e',
          800: '#10554d',
          900: '#0d443e'
        },
        amber: {
          50: '#fff8e7',
          100: '#ffefc2',
          200: '#ffd97a',
          300: '#ffc64e',
          400: '#ffb11f',
          500: '#f09308',
          600: '#c96f06',
          700: '#9f5309',
          800: '#7f400d',
          900: '#682f0c'
        },
        primary: {
          50: '#f0f9ff',
          100: '#e0f2fe',
          200: '#bae6fd',
          300: '#7dd3fc',
          400: '#38bdf8',
          500: '#0ea5e9',
          600: '#0284c7',
          700: '#0369a1',
          800: '#075985',
          900: '#0c3d66'
        }
      }
    }
  },
  plugins: []
}
