import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Surfaces
        ink: "#08080A",
        asphalt: "#0E0E11",
        carbon: "#141418",
        panel: "#18181D",
        edge: "#26262D",
        // Brand
        brand: { DEFAULT: "#2F6BFF", soft: "#6C97FF", deep: "#1B3FA6" },
        // Restrained accent
        apex: { DEFAULT: "#E5383B", soft: "#FF6B6E" },
        // Podium
        gold: "#D9B25B",
        silver: "#B9C0CA",
        bronze: "#C2825A",
        go: "#3DD68C",
      },
      fontFamily: {
        sans: ["'Inter Variable'", "system-ui", "sans-serif"],
        display: ["'Barlow Condensed'", "'Inter Variable'", "sans-serif"],
        mono: ["'JetBrains Mono Variable'", "ui-monospace", "monospace"],
      },
      boxShadow: {
        card: "0 1px 0 0 rgba(255,255,255,0.04) inset, 0 12px 32px -16px rgba(0,0,0,0.8)",
        glow: "0 0 0 1px rgba(47,107,255,0.4), 0 8px 40px -12px rgba(47,107,255,0.45)",
      },
      keyframes: {
        rise: { "0%": { opacity: "0", transform: "translateY(8px)" }, "100%": { opacity: "1", transform: "none" } },
        shimmer: { "0%": { backgroundPosition: "-200% 0" }, "100%": { backgroundPosition: "200% 0" } },
      },
      animation: { rise: "rise .5s cubic-bezier(.2,.7,.2,1) both", shimmer: "shimmer 1.6s linear infinite" },
    },
  },
  plugins: [],
};
export default config;
