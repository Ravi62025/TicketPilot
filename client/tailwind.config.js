/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Core palette (classic professional: navy, ivory, serif headings, brass accent)
        "brand-navy": "#1E2A44",
        "brand-navy-hover": "#16203A",
        "brand-brass": "#B08D57",
        ivory: "#FAF8F4",
        ink: "#1F2430",
        "muted-ink": "#6E6A62",
        surface: "#FFFFFF",
        border: "#E7E2D9",
        // Status colours (darker text on soft tinted backgrounds)
        success: "#2F6B4F",
        warning: "#9A6B14",
        danger: "#9B2C2C",
        "danger-dark": "#7F2323",
        info: "#2F4F7F",
        // Soft tints, borders and text shades used by badges, toasts and alerts.
        "success-tint": "#E7F2EC",
        "success-border": "rgba(47, 107, 79, 0.35)",
        "warning-tint": "#FBF3E4",
        "warning-border": "rgba(154, 107, 20, 0.35)",
        "warning-text": "#8F620F",
        "danger-tint": "#FBEDED",
        "danger-border": "rgba(155, 44, 44, 0.35)",
        "info-tint": "#E8EEF7",
        "info-border": "rgba(47, 79, 127, 0.35)",
        // Legacy token remaps so existing pages keep rendering unchanged.
        brand: {
          primary: "#1E2A44",
          secondary: "#16203A",
          bg: "#FAF8F4",
          card: "#FFFFFF",
          text: "#1F2430",
        },
        indigo: {
          50: "#EEF1F6",
          100: "#E2E7F0",
          200: "#C7D0E3",
          500: "#1E2A44",
          600: "#1E2A44",
          700: "#16203A",
          800: "#16203A",
        },
        slate: {
          50: "#FAF8F4",
          100: "#F5F2EC",
          200: "#E7E2D9",
          300: "#D9D3C6",
          400: "#B8B2A6",
          500: "#6E6A62",
          600: "#6E6A62",
          700: "#4A463E",
        },
      },
      fontFamily: {
        serif: ['"Playfair Display"', "Georgia", "serif"],
        sans: ["Inter", "sans-serif"],
      },
      borderRadius: {
        xl: "8px",
        "2xl": "12px",
      },
      boxShadow: {
        soft: "0 4px 6px -1px rgba(30, 42, 68, 0.06), 0 2px 4px -1px rgba(30, 42, 68, 0.04)",
      },
      transitionDuration: {
        150: "150ms",
      },
    },
  },
  plugins: [],
}
