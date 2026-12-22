import { defineConfig } from "@pandacss/dev";
import { recipes } from "./theme/recipes";
import { animations, colors, fonts, fontSizes, radii } from "./theme/tokens";

// Aegis design system (charter v1.0). Tokens live in theme/tokens.ts and
// component recipes in theme/recipes.ts; React wrappers in src/components/ui.
export default defineConfig({
  preflight: true,
  presets: ["@pandacss/dev/presets"],
  include: ["./src/**/*.{js,jsx,ts,tsx}"],
  exclude: [],
  theme: {
    extend: {
      tokens: { fonts, fontSizes, radii, animations },
      semanticTokens: { colors },
      recipes,
      keyframes: {
        spin: { to: { transform: "rotate(360deg)" } },
        fadeIn: { from: { opacity: "0" }, to: { opacity: "1" } },
        popIn: {
          from: { opacity: "0", transform: "scale(0.97)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
        drawerIn: {
          from: { opacity: "0", transform: "translateX(24px)" },
          to: { opacity: "1", transform: "translateX(0)" },
        },
        shimmer: {
          from: { backgroundPosition: "100% 0" },
          to: { backgroundPosition: "-200% 0" },
        },
        live: {
          "0%": { boxShadow: "0 0 0 0 oklch(58% 0.15 142 / 0.5)" },
          "80%, 100%": { boxShadow: "0 0 0 6px oklch(58% 0.15 142 / 0)" },
        },
        slideFadeIn: {
          from: { opacity: "0", transform: "translateY(10px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        growWidth: {
          from: { width: "0%" },
          to: { width: "100%" },
        },
        glow: {
          "0%, 100%": { transform: "translate(0, 0) scale(1)" },
          "50%": { transform: "translate(-3%, 2%) scale(1.08)" },
        },
      },
    },
  },
  outdir: "src/styled-system",
  jsxFramework: "react",
});
