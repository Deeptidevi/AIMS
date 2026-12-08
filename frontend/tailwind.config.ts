import type { Config } from "tailwindcss";

/**
 * Phase 1 Baseline Design Tokens
 * Exact hex values, spacing, and typography will be locked in after inspecting
 * the reference screenshots placed in /screenshots.
 */
const config: Config = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        aim: {
          navy: "#0F1E36",
          "navy-light": "#162A4A",
          "navy-border": "#22395E",
          teal: "#0D9488",
          "teal-hover": "#0F766E",
          "teal-soft": "#CCFBF1",
          surface: "#F4F6F9",
          card: "#FFFFFF",
          border: "#E2E8F0",
        },
      },
      fontFamily: {
        sans: [
          "Inter",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
      },
      boxShadow: {
        card: "0 1px 2px 0 rgba(15, 30, 54, 0.05)",
      },
    },
  },
  plugins: [],
};

export default config;
