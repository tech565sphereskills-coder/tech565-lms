/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: '#0056A6',
          primaryHover: '#004488',
          secondary: '#0099D6',
          accent: '#00BFEA',
          dark: '#081B33',
          ink: '#0F2540',
          muted: '#52657D',
          light: '#F3FAFE',
          tint: '#E6F5FC',
          border: '#DCEBF5',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Manrope', 'system-ui', 'sans-serif'],
        display: ['Manrope', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 2px 12px -2px rgba(8, 27, 51, 0.06), 0 1px 4px -1px rgba(8, 27, 51, 0.04)',
        cardHover: '0 14px 30px -8px rgba(0, 86, 166, 0.14), 0 4px 12px -2px rgba(8, 27, 51, 0.05)',
        soft: '0 4px 24px -4px rgba(0, 153, 214, 0.12)',
      },
      borderRadius: {
        xl: '0.875rem',
        '2xl': '1.25rem',
      },
    },
  },
  plugins: [],
}
