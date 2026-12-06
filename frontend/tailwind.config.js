/** Design tokens live in src/index.css as CSS variables; dark mode flips them (class strategy). */
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export const darkMode = 'class';
export const content = ['./index.html', './src/**/*.{js,jsx,ts,tsx}'];
export const theme = {
  extend: {
    colors: {
      bg: token('bg'),
      soft: token('soft'),
      ink: token('ink'),
      muted: token('muted'),
      line: token('line'),
      brand: token('brand'),
      'brand-fg': token('brand-fg'),
      accent: token('accent'),
      danger: token('danger'),
      success: token('success'),
    },
    borderColor: { DEFAULT: token('line') },
    boxShadow: { card: '0 1px 2px rgb(0 0 0 / 0.04), 0 8px 24px -12px rgb(0 0 0 / 0.18)' },
    keyframes: { pulseSoft: { '0%,100%': { opacity: 1 }, '50%': { opacity: 0.45 } } },
    animation: { skeleton: 'pulseSoft 1.4s ease-in-out infinite' },
  },
};
export const plugins = [];
