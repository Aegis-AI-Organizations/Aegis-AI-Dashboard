import React from "react";
import { css } from "styled-system/css";
import { Logo } from "./ui/kit";

/**
 * Full-height frame shared by the pages reachable without a session
 * (sign-in, account activation). Brand pane on the left from `md` up,
 * stacked above the form on small screens. The only accent on screen is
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
        md: "minmax(0, 1.05fr) minmax(0, 1fr)",
      },
      gridTemplateRows: { base: "auto 1fr", md: "minmax(0, 1fr)" },
      bg: "bg",
      color: "fg",
    })}
  >
    <BrandPane />

    <main
      className={css({
        display: "grid",
        placeItems: { base: "start center", md: "center" },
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
            display: { base: "block", md: "none" },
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

/** Brand side: logo, wordmark and the product promise from the Landing. */
const BrandPane: React.FC = () => (
  <aside
    className={css({
      position: "relative",
      overflow: "hidden",
      isolation: "isolate",
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between",
      gap: { base: "6", md: "10" },
      px: { base: "5", md: "12", lg: "16" },
      pt: { base: "6", md: "12" },
      pb: { base: "7", md: "12" },
      bg: "panel",
      borderStyle: "solid",
      borderColor: "line",
      borderBottomWidth: { base: "1px", md: "0" },
      borderRightWidth: { base: "0", md: "1px" },
    })}
  >
    {/* Decorative grid, faded out from the top left. */}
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
          "radial-gradient(ellipse 80% 70% at 20% 30%, black, transparent)",
      })}
    />
    {/* Soft light, as on the Landing hero. */}
    <div
      aria-hidden="true"
      className={css({
        position: "absolute",
        zIndex: "-1",
        top: "-30%",
        left: "-20%",
        w: "120%",
        h: "110%",
        background:
          "radial-gradient(closest-side, oklch(94% 0.008 250 / 0.06), transparent)",
      })}
    />
    {/* Oversized mark bleeding off the corner. */}
    <img
      src="/logo.png"
      alt=""
      aria-hidden="true"
      className={css({
        display: { base: "none", md: "block" },
        position: "absolute",
        zIndex: "-1",
        right: "-18%",
        bottom: "-22%",
        w: "min(620px, 78%)",
        opacity: "0.07",
        filter: "saturate(0.4)",
        pointerEvents: "none",
        userSelect: "none",
      })}
    />

    <div
      className={css({
        display: "flex",
        alignItems: "center",
        gap: { base: "3", md: "4" },
      })}
    >
      <span
        className={css({
          display: "grid",
          placeItems: "center",
          w: { base: "60px", md: "88px" },
          h: { base: "60px", md: "88px" },
          rounded: "md",
          bg: "surface",
          border: "1px solid",
          borderColor: "line2",
          boxShadow: "0 12px 32px -12px oklch(0% 0 0 / 0.6)",
          "& img": {
            w: { base: "52px", md: "76px" },
            h: { base: "52px", md: "76px" },
          },
        })}
      >
        <Logo size={76} />
      </span>
      <span className={css({ display: "grid", gap: "1.5" })}>
        <span
          className={css({
            fontFamily: "display",
            fontWeight: "700",
            fontSize: { base: "xl", md: "3xl" },
            lineHeight: "1",
            letterSpacing: "0.07em",
          })}
        >
          AEGIS AI
        </span>
        <span
          className={css({
            fontFamily: "mono",
            fontSize: "2xs",
            color: "muted",
            letterSpacing: "0.08em",
            textTransform: "uppercase",
          })}
        >
          Console client
        </span>
      </span>
    </div>

    <div
      className={css({
        display: "grid",
        gap: { base: "2", md: "5" },
        maxW: "520px",
      })}
    >
      <p
        className={css({
          fontFamily: "display",
          fontWeight: "500",
          fontSize: { base: "2xl", md: "40px", lg: "48px" },
          lineHeight: "1.05",
          letterSpacing: "-0.035em",
          textWrap: "balance",
        })}
      >
        Attaquez le clone.{" "}
        <span className={css({ color: "muted" })}>Jamais la production.</span>
      </p>
      <p
        className={css({
          display: { base: "none", md: "block" },
          fontSize: "lg",
          lineHeight: "1.6",
          color: "fg2",
          maxW: "440px",
        })}
      >
        Des agents IA testent votre infrastructure en continu, sur une copie
        isolée. Vous découvrez vos failles avant les attaquants, avec la
        solution pour les corriger.
      </p>
    </div>

    <p
      className={css({
        display: { base: "none", md: "block" },
        fontFamily: "mono",
        fontSize: "2xs",
        color: "faint",
      })}
    >
      &copy; 2026 Aegis AI · Tous droits réservés
    </p>
  </aside>
);
