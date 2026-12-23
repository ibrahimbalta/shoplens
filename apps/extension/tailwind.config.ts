import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './sidepanel.html',
    './src/**/*.{ts,tsx}',
    '../../packages/ui/src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {},
  },
  plugins: [],
};

export default config;
