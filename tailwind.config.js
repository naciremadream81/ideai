/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // IDE-like dark theme colors
        'ide-bg': '#1e1e1e',
        'ide-sidebar': '#252526',
        'ide-editor': '#1e1e1e',
        'ide-border': '#3e3e42',
        'ide-text': '#cccccc',
        'ide-text-dim': '#858585',
        'ide-accent': '#007acc',
        'ide-accent-hover': '#1a8cd8',
      },
    },
  },
  plugins: [],
}
