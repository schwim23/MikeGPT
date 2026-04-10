export default {
  content: ['./index.html', './src/**/*.{jsx,js}'],
  theme: {
    extend: {
      colors: {
        sidebar: {
          bg: '#171717',
          hover: '#212121',
          active: '#2f2f2f',
          border: '#2f2f2f',
        },
        chat: {
          bg: '#212121',
          input: '#2f2f2f',
          'input-border': '#3f3f3f',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui'],
        mono: ['ui-monospace', 'monospace'],
      },
    },
  },
};
