/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      colors: {
        plc: {
          bg: "#0b1020",
          panel: "#111a33",
          rail: "#1f2a4a",
          accent: "#22d3ee",
          warn: "#facc15",
          danger: "#ef4444",
          ok: "#22c55e",
        },
      },
    },
  },
  plugins: [],
};
