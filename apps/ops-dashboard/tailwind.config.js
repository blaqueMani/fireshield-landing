/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        fire: {
          red: '#ef4444',
          orange: '#f97316',
          yellow: '#eab308',
        },
        tier: {
          critical: '#ef4444',
          high: '#f97316',
          standard: '#3b82f6',
          low: '#6b7280',
        },
      },
    },
  },
  plugins: [],
};
