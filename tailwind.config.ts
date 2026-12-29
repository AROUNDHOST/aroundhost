import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F4F3EF",
        concrete: "#EAE8E1",
        carbon: "#0D0D0D",
        ink: "#111111",
        graphite: "#666560",
        signal: "#FF3B00",
        cyan: "#00E5FF",
      },
      fontFamily: {
        display: ["var(--font-display)"],
        body: ["var(--font-body)"],
        mono: ["var(--font-mono)"],
      },
    },
  },
  plugins: [],
} satisfies Config;
