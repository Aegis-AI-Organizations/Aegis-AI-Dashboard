import { defineSemanticTokens, defineTokens } from "@pandacss/dev";

/** Colors copied from the Landing (charter v1.0). Dark first. */
export const colors = defineSemanticTokens.colors({
  bg: { value: "oklch(7% 0.025 255)" }, // page
  panel: { value: "oklch(10% 0.027 256)" }, // cards, dialogs, drawers
  surface: { value: "oklch(13% 0.03 258)" },
  surface2: { value: "oklch(16.5% 0 0)" }, // active items, avatars
  fg: { value: "oklch(94% 0.008 250)" },
  fg2: { value: "oklch(80% 0.014 252)" },
  muted: { value: "oklch(64% 0.02 255)" },
  faint: { value: "oklch(54% 0.02 255)" },
  accent: { value: "oklch(50% 0.27 270)" }, // at most twice per screen
  accentHi: { value: "oklch(56% 0.27 270)" },
  accentInk: { value: "oklch(72% 0.16 270)" },
  success: { value: "oklch(58% 0.15 142)" },
  successInk: { value: "oklch(76% 0.13 142)" },
  successBg: { value: "oklch(58% 0.15 142 / 0.14)" },
  warn: { value: "oklch(72% 0.17 65)" },
  warnBg: { value: "oklch(72% 0.17 65 / 0.12)" },
  danger: { value: "oklch(58% 0.18 25)" },
  dangerInk: { value: "oklch(72% 0.14 25)" },
  dangerBg: { value: "oklch(58% 0.18 25 / 0.14)" },
  medium: { value: "oklch(84% 0.14 95)" },
  mediumBg: { value: "oklch(84% 0.14 95 / 0.1)" },
  low: { value: "oklch(74% 0.09 230)" },
  lowBg: { value: "oklch(74% 0.09 230 / 0.12)" },
  line: { value: "oklch(94% 0.008 250 / 0.07)" },
  line2: { value: "oklch(94% 0.008 250 / 0.12)" },
  line3: { value: "oklch(94% 0.008 250 / 0.2)" },
  tint: { value: "oklch(94% 0.008 250 / 0.04)" }, // hover, field background
  tint2: { value: "oklch(94% 0.008 250 / 0.07)" },
  scrim: { value: "oklch(5% 0.02 255 / 0.65)" },
});

export const fonts = defineTokens.fonts({
  display: { value: '"Space Grotesk", system-ui, sans-serif' },
  sans: { value: '"Inter", system-ui, sans-serif' },
  mono: { value: '"JetBrains Mono", ui-monospace, Menlo, monospace' },
});

export const fontSizes = defineTokens.fontSizes({
  "2xs": { value: "11px" },
  xs: { value: "12px" },
  sm: { value: "13px" },
  md: { value: "14px" },
  lg: { value: "15px" },
  xl: { value: "18px" },
  "2xl": { value: "22px" },
  "3xl": { value: "30px" },
});

/** Four radii, not one more. */
export const radii = defineTokens.radii({
  xs: { value: "6px" }, // badges
  sm: { value: "9px" }, // buttons, fields, nav items
  md: { value: "12px" }, // cards
  lg: { value: "16px" }, // drawers, dialogs
});

export const animations = defineTokens.animations({
  spin: { value: "spin 0.8s linear infinite" },
  fadeIn: { value: "fadeIn 0.2s ease-out" },
  popIn: { value: "popIn 0.2s cubic-bezier(0.16, 1, 0.3, 1)" },
  drawerIn: { value: "drawerIn 0.3s cubic-bezier(0.16, 1, 0.3, 1)" },
  shimmer: { value: "shimmer 1.6s linear infinite" },
  live: { value: "live 2s cubic-bezier(0.16, 1, 0.3, 1) infinite" },
  slideFadeIn: { value: "slideFadeIn 0.4s cubic-bezier(0.16, 1, 0.3, 1)" },
  growWidth: { value: "growWidth 5000ms linear forwards" },
  glow: { value: "glow 10s ease-in-out infinite" },
});
