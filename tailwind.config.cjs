/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        // Big blocky titles + key numbers
        display: ['"Press Start 2P"', 'monospace'],
        // UI labels, buttons, small chips
        ui: ['"Silkscreen"', 'monospace'],
        // Long-form readable body text
        body: ['"VT323"', 'monospace'],
      },
      colors: {
        // Core 16-bit fantasy palette (warm parchment + wood + ink)
        ink: '#241c14',
        parchment: {
          DEFAULT: '#efdcab',
          light: '#f7ecc9',
          dark: '#d8c08a',
        },
        wood: {
          light: '#7a5230',
          DEFAULT: '#5a3a20',
          dark: '#3a2414',
        },
        // Resource bars
        hp: '#d4504e',
        xp: '#4a90d9',
        energy: '#6cae5a',
        gold: '#f2c14e',
        mana: '#8a6fb0',
        // Category / stat accents
        str: '#c0392b', // Sports / Strength
        int: '#2e6fb0', // Academics / Intellect
        focus: '#d98e2b', // Work / Focus
        fortune: '#2e9e5b', // Finances / Fortune
        spirit: '#7e57c2', // Others / Spirit
        // UI states
        panel: '#2b2118',
        'panel-light': '#3c2e20',
        danger: '#b3403e',
        success: '#3f9e57',
      },
      boxShadow: {
        pixel: '0 4px 0 0 rgba(0,0,0,0.45)',
        'pixel-sm': '0 2px 0 0 rgba(0,0,0,0.4)',
        'pixel-inset': 'inset 0 0 0 2px rgba(0,0,0,0.25)',
      },
      keyframes: {
        'pop-in': {
          '0%': { transform: 'scale(0.85)', opacity: '0' },
          '70%': { transform: 'scale(1.04)', opacity: '1' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        'float-up': {
          '0%': { transform: 'translateY(0)', opacity: '1' },
          '100%': { transform: 'translateY(-32px)', opacity: '0' },
        },
        'shake': {
          '0%,100%': { transform: 'translateX(0)' },
          '20%': { transform: 'translateX(-4px)' },
          '40%': { transform: 'translateX(4px)' },
          '60%': { transform: 'translateX(-3px)' },
          '80%': { transform: 'translateX(3px)' },
        },
        'bob': {
          '0%,100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-4px)' },
        },
        'pulse-soft': {
          '0%,100%': { opacity: '1' },
          '50%': { opacity: '0.55' },
        },
        'sheen': {
          '0%': { backgroundPosition: '-150% 0' },
          '100%': { backgroundPosition: '250% 0' },
        },
      },
      animation: {
        'pop-in': 'pop-in 0.22s ease-out',
        'float-up': 'float-up 0.9s ease-out forwards',
        shake: 'shake 0.3s ease-in-out',
        bob: 'bob 1.6s ease-in-out infinite',
        'pulse-soft': 'pulse-soft 1.4s ease-in-out infinite',
        sheen: 'sheen 2.5s linear infinite',
      },
    },
  },
  plugins: [],
};
