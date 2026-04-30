import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#1a2744',
          50: '#f0f3f9',
          100: '#d9e0ee',
          200: '#b3c1dd',
          300: '#8da2cc',
          400: '#6783bb',
          500: '#4164aa',
          600: '#334f88',
          700: '#263b66',
          800: '#1a2744',
          900: '#0d1322',
        },
        saffron: {
          DEFAULT: '#FF9933',
          50: '#fff5eb',
          100: '#ffe0c2',
          200: '#ffcc99',
          300: '#FFB870',
          400: '#FFA347',
          500: '#FF9933',
          600: '#e68a2e',
          700: '#cc7a29',
          800: '#b36b24',
          900: '#995c1f',
        },
        danger: {
          DEFAULT: '#DC2626',
          light: '#FEE2E2',
        },
        caution: {
          DEFAULT: '#D97706',
          light: '#FEF3C7',
        },
        safe: {
          DEFAULT: '#16A34A',
          light: '#DCFCE7',
        },
      },
      fontFamily: {
        heading: ['Crimson Pro', 'serif'],
        body: ['DM Sans', 'sans-serif'],
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "gradient-conic": "conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))",
        "hero-gradient": "linear-gradient(135deg, #1a2744 0%, #263b66 50%, #334f88 100%)",
      },
      animation: {
        'float': 'float 6s ease-in-out infinite',
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'slide-up': 'slideUp 0.5s ease-out',
        'fade-in': 'fadeIn 0.6s ease-out',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
};
export default config;
