import { defineRecipe } from "@pandacss/dev";

const inset = "inset 0 1px 0 oklch(100% 0 0 / 0.035)";

/** Three variants, two sizes. No red button: destructive actions go through a confirmation. */
const button = defineRecipe({
  className: "button",
  base: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "7px",
    flexShrink: 0,
    border: "1px solid transparent",
    fontFamily: "sans",
    fontWeight: "500",
    lineHeight: "1",
    letterSpacing: "-0.01em",
    whiteSpace: "nowrap",
    textDecoration: "none",
    cursor: "pointer",
    transition:
      "background 0.2s, border-color 0.2s, color 0.2s, transform 0.2s",
    _active: { transform: "scale(0.97)" },
    _disabled: { opacity: 0.5, cursor: "not-allowed", transform: "none" },
    "& svg": { w: "15px", h: "15px", flexShrink: 0, strokeWidth: 1.75 },
  },
  variants: {
    variant: {
      primary: {
        bg: "accent",
        color: "white",
        boxShadow:
          "inset 0 1px 0 oklch(100% 0 0 / 0.18), 0 1px 2px oklch(0% 0 0 / 0.4)",
        "&:hover:not(:disabled)": { bg: "accentHi" },
      },
      secondary: {
        color: "fg2",
        bg: "tint",
        borderColor: "line2",
        "&:hover:not(:disabled)": { color: "fg", bg: "tint2" },
      },
      ghost: {
        color: "muted",
        bg: "transparent",
        "&:hover:not(:disabled)": { color: "fg", bg: "tint" },
      },
    },
    size: {
      md: { h: "34px", px: "13px", fontSize: "13.5px", borderRadius: "sm" },
      sm: { h: "28px", px: "10px", fontSize: "12.5px", borderRadius: "7px" },
    },
    icon: { true: { px: "0", aspectRatio: "1" } },
    block: { true: { w: "full" } },
  },
  defaultVariants: { variant: "secondary", size: "md" },
  staticCss: ["*"],
});

const badge = defineRecipe({
  className: "badge",
  base: {
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    h: "22px",
    px: "8px",
    w: "max-content",
    borderRadius: "xs",
    fontSize: "11.5px",
    fontWeight: "500",
    lineHeight: "1",
    whiteSpace: "nowrap",
    "& svg": { w: "12px", h: "12px", flexShrink: 0 },
  },
  variants: {
    tone: {
      neutral: { color: "fg2", bg: "tint2" },
      critical: { color: "dangerInk", bg: "dangerBg" },
      high: { color: "warn", bg: "warnBg" },
      medium: { color: "medium", bg: "mediumBg" },
      low: { color: "low", bg: "lowBg" },
      info: { color: "muted", bg: "tint2" },
      success: { color: "successInk", bg: "successBg" },
      outline: { color: "fg", boxShadow: "inset 0 0 0 1px {colors.line3}" },
    },
    dot: {
      true: {
        _before: {
          content: '""',
          w: "6px",
          h: "6px",
          borderRadius: "2px",
          bg: "currentColor",
          flexShrink: 0,
        },
      },
    },
    live: {
      true: {
        _before: {
          content: '""',
          w: "6px",
          h: "6px",
          borderRadius: "50%",
          bg: "success",
          animation: "live",
          flexShrink: 0,
        },
      },
    },
  },
  defaultVariants: { tone: "neutral" },
  staticCss: ["*"],
});

/** The only card style: a thin outer edge so the block doesn't look like it
 * appears out of nowhere, but no internal divider lines. */
const card = defineRecipe({
  className: "card",
  base: {
    bg: "panel",
    border: "1px solid {colors.line}",
    borderRadius: "md",
    boxShadow: `${inset}, 0 12px 30px -16px oklch(0% 0 0 / 0.55)`,
    minW: "0",
    overflow: "hidden",
  },
});

const input = defineRecipe({
  className: "input",
  base: {
    w: "full",
    minW: "0",
    h: "34px",
    px: "11px",
    borderRadius: "sm",
    bg: "tint",
    border: "1px solid {colors.line2}",
    color: "fg",
    fontFamily: "sans",
    fontSize: "13.5px",
    transition: "border-color 0.15s, box-shadow 0.15s",
    _placeholder: { color: "faint" },
    _focus: {
      outline: "none",
      borderColor: "accentInk",
      boxShadow: "0 0 0 3px oklch(72% 0.16 270 / 0.18)",
    },
    _disabled: { opacity: 0.55, cursor: "not-allowed" },
    "&[aria-invalid=true]": { borderColor: "danger" },
    "&:is(textarea)": { h: "auto", minH: "84px", py: "9px", lineHeight: "1.5" },
    "&:is(select)": {
      appearance: "none",
      pr: "32px",
      cursor: "pointer",
      backgroundImage:
        "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' fill='none' stroke='%238a93a3' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' viewBox='0 0 24 24'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
      backgroundRepeat: "no-repeat",
      backgroundPosition: "right 10px center",
    },
    "& option": { bg: "#10131c", color: "fg" },
  },
});

/** The only table style. Put it inside <Table> so it scrolls sideways on mobile. */
const table = defineRecipe({
  className: "table",
  base: {
    w: "full",
    borderCollapse: "collapse",
    fontSize: "13.5px",
    textAlign: "left",
    fontVariantNumeric: "tabular-nums",
    "& th": {
      h: "36px",
      px: "16px",
      fontSize: "11px",
      fontWeight: "500",
      letterSpacing: "0.06em",
      textTransform: "uppercase",
      color: "faint",
      whiteSpace: "nowrap",
      bg: "tint",
      borderBottom: "1px solid {colors.line}",
    },
    "& td": {
      h: "48px",
      px: "16px",
      py: "8px",
      color: "fg2",
      borderBottom: "1px solid {colors.line}",
    },
    "& tbody tr:last-child td": { borderBottom: "0" },
    "& tbody tr": { transition: "background 0.15s" },
    "& tbody tr:hover": { bg: "tint" },
  },
});

export const recipes = { button, badge, card, input, table };
