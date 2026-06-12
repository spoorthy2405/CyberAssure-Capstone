/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],
  theme: {
    extend: {
      colors: {
        slate: {
          950: '#ffffff', // Clean white background
          900: '#f9f8f6', // Soft warm white/light gray background (Hartford style)
          850: '#f3f1ed', // Light card background
          800: '#f3f1ed', // Light container background
          700: '#e5e2db', // Borders
          600: '#7c776e', // Medium muted text / secondary info
          500: '#666159', // Muted label text
          400: '#4a5568', // Slate grey body text
          300: '#2d3748', // Dark charcoal text
          200: '#1a202c', // Very dark charcoal
          100: '#002b49', // Hartford Deep Navy Blue
        },
        blue: {
          950: '#001b30',
          900: '#002b49', // Hartford Deep Navy Blue
          800: '#003a63',
          700: '#66001a', // Darker Burgundy for hover
          600: '#800020', // Hartford Burgundy/Maroon for CTAs
          500: '#002b49', // Navy for primary accents
          400: '#003a63',
          300: '#800020',
          200: '#f7dcd9',
          100: '#fbebe9',
          50: '#fef7f6',
        },
        indigo: {
          950: '#001b30',
          900: '#002b49',
          800: '#003a63',
          700: '#66001a',
          600: '#800020',
          500: '#002b49',
          400: '#800020',
        },
        teal: {
          950: '#001b30',
          900: '#002b49',
          800: '#003a63',
          700: '#002b49', // Navy secondary
          600: '#003a63', // Navy hover
          500: '#004c82',
          400: '#800020',
        }
      }
    },
  },
  plugins: [],
}