import React from "react";
import { css } from "styled-system/css";
import { Logo } from "./ui/kit";

/**
 * Full-height frame shared by the pages reachable without a session
 * (sign-in, account activation). Brand pane on the left from `lg` up,
 * a compact brand header above the form below that, so the form is always
 * in view. The only accent on screen is
 * the form's primary button.
 */
export const AuthShell: React.FC<{
  title: string;
  description: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}> = ({ title, description, children, footer }) => (
  <div
    className={css({
      minH: "100dvh",
      display: "grid",
      gridTemplateColumns: {
        base: "minmax(0, 1fr)",
        lg: "minmax(0, 1fr) minmax(0, 1fr)",
      },
      gridTemplateRows: { base: "auto 1fr", lg: "minmax(0, 1fr)" },
      bg: "bg",
      color: "fg",
    })}
  >
    <BrandPane />

    <main
      className={css({
        display: "grid",
        placeItems: { base: "start center", lg: "center" },
        px: { base: "5", md: "10" },
        pt: { base: "8", md: "12" },
        pb: { base: "10", md: "12" },
      })}
    >
      <div
        className={css({
          w: "full",
          maxW: "380px",
          display: "grid",
          gap: "7",
          animation: "fadeIn",
        })}
      >
        <header className={css({ display: "grid", gap: "2" })}>
          <h1
            className={css({
              fontFamily: "display",
              fontSize: { base: "2xl", md: "3xl" },
              fontWeight: "500",
              lineHeight: "1.15",
              letterSpacing: "-0.028em",
            })}
          >
            {title}
          </h1>
          <p className={css({ fontSize: "md", color: "muted" })}>
            {description}
          </p>
        </header>

        {children}

        {footer && (
          <div
            className={css({
              pt: "5",
              borderTop: "1px solid",
              borderColor: "line",
              fontSize: "sm",
              color: "muted",
            })}
          >
            {footer}
          </div>
        )}

        <p
          className={css({
            display: { base: "block", lg: "none" },
            fontFamily: "mono",
            fontSize: "2xs",
            color: "faint",
          })}
        >
          &copy; 2026 Aegis AI · Tous droits réservés
        </p>
      </div>
    </main>
  </div>
);

/** Brand side: logo and name only. This is a console, not a landing page. */
const BrandPane: React.FC = () => (
  <aside
    className={css({
      position: "relative",
      overflow: "hidden",
      isolation: "isolate",
      display: "flex",
      flexDirection: "column",
      justifyContent: { base: "flex-start", lg: "center" },
      px: { base: "5", md: "10", lg: "16" },
      py: { base: "6", lg: "12" },
      bg: "panel",
      borderStyle: "solid",
      borderColor: "line",
      borderBottomWidth: { base: "1px", lg: "0" },
      borderRightWidth: { base: "0", lg: "1px" },
    })}
  >
    {/* Decorative grid, faded out from the brand block. */}
    <div
      aria-hidden="true"
      className={css({
        position: "absolute",
        inset: "0",
        zIndex: "-1",
        backgroundImage:
          "linear-gradient(to right, token(colors.line) 1px, transparent 1px), linear-gradient(to bottom, token(colors.line) 1px, transparent 1px)",
        backgroundSize: "48px 48px",
        maskImage:
          "radial-gradient(ellipse 70% 60% at 30% 50%, black, transparent)",
      })}
    />
    {/* Oversized mark bleeding off the corner. */}
    <img
      src="/logo.png"
      alt=""
      aria-hidden="true"
      className={css({
        display: { base: "none", lg: "block" },
        position: "absolute",
        zIndex: "-1",
        right: "-16%",
        bottom: "-20%",
        w: "min(620px, 80%)",
        opacity: "0.07",
        filter: "saturate(0.4)",
        pointerEvents: "none",
        userSelect: "none",
      })}
    />

    <div
      className={css({
        display: "flex",
        flexDirection: { base: "row", lg: "column" },
        alignItems: { base: "center", lg: "flex-start" },
        gap: { base: "4", lg: "7" },
      })}
    >
      <span
        className={css({
          display: "grid",
          placeItems: "center",
          flexShrink: 0,
          w: { base: "60px", lg: "128px" },
          h: { base: "60px", lg: "128px" },
          rounded: { base: "md", lg: "lg" },
          bg: "surface",
          border: "1px solid",
          borderColor: "line2",
          boxShadow: "0 16px 40px -16px oklch(0% 0 0 / 0.7)",
          "& img": {
            w: { base: "52px", lg: "112px" },
            h: { base: "52px", lg: "112px" },
          },
        })}
      >
        <Logo size={112} />
      </span>
      <span className={css({ display: "grid", gap: { base: "1.5", lg: "3" } })}>
        <span
          className={css({
            fontFamily: "display",
            fontWeight: "700",
            fontSize: { base: "xl", lg: "48px" },
            lineHeight: "1",
            letterSpacing: "0.06em",
          })}
        >
          AEGIS AI
        </span>
        <span
          className={css({
            fontFamily: "mono",
            fontSize: { base: "2xs", lg: "xs" },
            color: "muted",
            letterSpacing: "0.08em",
            textTransform: "uppercase",
          })}
        >
          Console client
        </span>
      </span>
    </div>

    <p
      className={css({
        display: { base: "none", lg: "block" },
        position: "absolute",
        left: "16",
        bottom: "12",
        fontFamily: "mono",
        fontSize: "2xs",
        color: "faint",
      })}
    >
      &copy; 2026 Aegis AI · Tous droits réservés
    </p>
  </aside>
);
