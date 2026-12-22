import React, { useEffect, useState } from "react";
import type { ComponentType } from "react";
import { LayoutDashboard, Pause, Play, Radar, Server, Users } from "lucide-react";
import { css, cx } from "styled-system/css";
import { Badge, Button, Dialog, Dot, Kpi, Logo, text } from "../ui/kit";
import { useOnboardingStore } from "../../store/OnboardingStore";

const panelRow = (key: string, children: React.ReactNode) => (
  <div
    key={key}
    className={css({
      display: "flex",
      alignItems: "center",
      gap: "2.5",
      py: "2.5",
      borderBottom: "1px solid {colors.line}",
      _last: { borderBottom: "none" },
    })}
  >
    {children}
  </div>
);

type Slide = {
  icon: ComponentType<{ size?: number }>;
  eyebrow: string;
  headline: [string, string];
  description: string;
  navLabel: string;
  navSub: string;
  panelTitle: string;
  panelCaption: string;
  panelFooter: string;
  panel: React.ReactNode;
};

const SLIDES: Slide[] = [
  {
    icon: LayoutDashboard,
    eyebrow: "Bienvenue",
    headline: ["Votre copilote", "cybersécurité."],
    description:
      "Aegis AI centralise vos agents, vos scans et vos vulnérabilités dans un seul tableau de bord.",
    navLabel: "Bienvenue sur Aegis AI",
    navSub: "Une vue d'ensemble de votre sécurité",
    panelTitle: "Vue d'ensemble",
    panelCaption: "SE REMPLIT AU FIL DE VOTRE UTILISATION",
    panelFooter: "Aucune donnée pour l'instant",
    panel: (
      <div
        className={css({
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "2.5",
        })}
      >
        <Kpi label="Agents" value="0" />
        <Kpi label="Scans" value="0" />
        <Kpi label="Vulnérabilités" value="0" />
        <Kpi label="Membres" value="1" />
      </div>
    ),
  },
  {
    icon: Server,
    eyebrow: "Agents",
    headline: ["Déployez des", "agents."],
    description:
      "Un agent léger cartographie votre infrastructure et détecte ce qui peut être testé.",
    navLabel: "Vos agents",
    navSub: "Installés sur votre infrastructure",
    panelTitle: "Agents",
    panelCaption: "APPARAISSENT DÈS LEUR INSTALLATION",
    panelFooter: "Aucun agent installé",
    panel: (
      <div>
        {panelRow(
          "agent-prod",
          <>
            <Dot tone="off" />
            <span className={css({ fontSize: "sm", color: "fg2", flex: "1" })}>
              agent-prod-01
            </span>
            <span className={css({ fontSize: "xs", color: "faint" })}>
              En attente
            </span>
          </>,
        )}
        {panelRow(
          "agent-staging",
          <>
            <Dot tone="off" />
            <span className={css({ fontSize: "sm", color: "fg2", flex: "1" })}>
              agent-staging
            </span>
            <span className={css({ fontSize: "xs", color: "faint" })}>
              En attente
            </span>
          </>,
        )}
        {panelRow(
          "agent-vpc",
          <>
            <Dot tone="off" />
            <span className={css({ fontSize: "sm", color: "fg2", flex: "1" })}>
              agent-vpc-eu
            </span>
            <span className={css({ fontSize: "xs", color: "faint" })}>
              En attente
            </span>
          </>,
        )}
      </div>
    ),
  },
  {
    icon: Radar,
    eyebrow: "Pentests",
    headline: ["Lancez des tests", "en continu."],
    description:
      "Analysez vos composants et suivez les vulnérabilités détectées, avec leur criticité, en temps réel.",
    navLabel: "Vulnérabilités",
    navSub: "Classées par criticité",
    panelTitle: "Vulnérabilités",
    panelCaption: "TRIÉES PAR CRITICITÉ, EN TEMPS RÉEL",
    panelFooter: "Aucune vulnérabilité détectée",
    panel: (
      <div>
        {panelRow(
          "vuln-1",
          <>
            <span className={css({ fontSize: "sm", color: "fg2", flex: "1" })}>
              Injection SQL
            </span>
            <Badge tone="critical">Critique</Badge>
          </>,
        )}
        {panelRow(
          "vuln-2",
          <>
            <span className={css({ fontSize: "sm", color: "fg2", flex: "1" })}>
              En-têtes manquants
            </span>
            <Badge tone="medium">Moyenne</Badge>
          </>,
        )}
        {panelRow(
          "vuln-3",
          <>
            <span className={css({ fontSize: "sm", color: "fg2", flex: "1" })}>
              Certificat TLS expiré
            </span>
            <Badge tone="high">Élevée</Badge>
          </>,
        )}
      </div>
    ),
  },
  {
    icon: Users,
    eyebrow: "Workspace",
    headline: ["Travaillez par", "espace."],
    description:
      "Invitez vos collaborateurs et organisez-les par workspace, comme dans Notion.",
    navLabel: "Votre équipe",
    navSub: "Organisée par workspace",
    panelTitle: "Membres",
    panelCaption: "INVITÉS PAR EMAIL, PAR WORKSPACE",
    panelFooter: "1 membre pour l'instant : vous",
    panel: (
      <div>
        {panelRow(
          "member-you",
          <>
            <span className={css({ fontSize: "sm", color: "fg2", flex: "1" })}>
              Vous
            </span>
            <Badge tone="outline">Owner</Badge>
          </>,
        )}
        {panelRow(
          "member-invite-1",
          <>
            <span className={css({ fontSize: "sm", color: "faint", flex: "1" })}>
              Inviter par email…
            </span>
            <Badge tone="neutral">En attente</Badge>
          </>,
        )}
      </div>
    ),
  },
];

const SLIDE_DURATION_MS = 5000;

const navItemClass = css({
  display: "flex",
  alignItems: "center",
  gap: "3",
  p: "2.5",
  pl: "4",
  borderRadius: "sm",
  textAlign: "left",
  position: "relative",
  border: "1px solid transparent",
  transition: "background-color 0.2s, border-color 0.2s, transform 0.2s",
  _hover: { bg: "tint", transform: "translateX(2px)" },
});

const navItemActiveClass = css({ bg: "tint2", borderColor: "line2" });

/**
 * The current step's dot doubles as a 5s progress fill, so the carousel
 * visibly counts down instead of just jumping between static dots. Only
 * mounted while its slide is active, so it restarts from zero every time a
 * slide becomes current; pausing freezes it in place via
 * animation-play-state rather than resetting it.
 */
const StepIndicator: React.FC<{
  active: boolean;
  paused: boolean;
  onClick: () => void;
  label: string;
}> = ({ active, paused, onClick, label }) => (
  <button
    type="button"
    aria-label={label}
    aria-current={active ? "step" : undefined}
    onClick={onClick}
    className={css({
      display: "flex",
      alignItems: "center",
      w: active ? "28px" : "7px",
      h: "7px",
      borderRadius: "full",
      bg: "line2",
      overflow: "hidden",
      transition: "width 0.25s",
      flexShrink: "0",
    })}
  >
    {active && (
      <span
        className={css({
          display: "block",
          h: "full",
          w: "full",
          borderRadius: "full",
          bg: "accentInk",
          animation: "growWidth",
          animationPlayState: paused ? "paused" : "running",
        })}
      />
    )}
  </button>
);

const IntroCarousel: React.FC<{ onFinish: () => void }> = ({ onFinish }) => {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const isLast = index === SLIDES.length - 1;

  useEffect(() => {
    if (paused || isLast) return;
    const timer = window.setTimeout(
      () => setIndex((i) => i + 1),
      SLIDE_DURATION_MS,
    );
    return () => window.clearTimeout(timer);
  }, [index, paused, isLast]);

  const slide = SLIDES[index];

  return (
    <div
      role="group"
      aria-label="Introduction"
      aria-roledescription="carousel"
      className={css({
        position: "relative",
        display: "flex",
        flexDirection: "column",
        w: "full",
        h: "full",
        bg: "bg",
        overflowY: "auto",
        isolation: "isolate",
      })}
    >
      {/* Purely decorative: two soft, slowly-drifting glows so the empty
          black background doesn't read as dead space. */}
      <div
        aria-hidden="true"
        className={css({
          position: "absolute",
          inset: "0",
          zIndex: "0",
          overflow: "hidden",
          pointerEvents: "none",
        })}
      >
        <span
          className={css({
            position: "absolute",
            top: "-10%",
            right: "-5%",
            w: "520px",
            h: "520px",
            borderRadius: "full",
            bg: "accent",
            opacity: "0.16",
            filter: "blur(120px)",
            animation: "glow",
          })}
        />
        <span
          className={css({
            position: "absolute",
            bottom: "-15%",
            left: "-5%",
            w: "420px",
            h: "420px",
            borderRadius: "full",
            bg: "accentInk",
            opacity: "0.1",
            filter: "blur(120px)",
            animation: "glow",
            animationDelay: "-5s",
          })}
        />
      </div>

      {/* Top bar: wordmark, slide progress, and the manual pause toggle. */}
      <div
        className={css({
          position: "relative",
          zIndex: "1",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexShrink: "0",
          px: { base: "6", md: "10" },
          pt: "6",
          pb: "4",
        })}
      >
        <Logo size={28} />
        <div
          className={css({
            display: "flex",
            alignItems: "center",
            gap: "4",
            pr: "110px",
          })}
        >
          <div className={css({ display: "flex", gap: "6px" })}>
            {SLIDES.map((_, i) => (
              <StepIndicator
                key={i}
                active={i === index}
                paused={paused}
                onClick={() => setIndex(i)}
                label={`Aller à l'étape ${i + 1} sur ${SLIDES.length}`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className={css({
              display: "inline-flex",
              alignItems: "center",
              gap: "1.5",
              fontSize: "xs",
              color: "muted",
              px: "2.5",
              py: "1.5",
              borderRadius: "xs",
              transition: "background-color 0.2s, color 0.2s",
              _hover: { color: "fg2", bg: "tint" },
            })}
          >
            {paused ? <Play size={12} /> : <Pause size={12} />}
            {paused ? "Lecture" : "Pause"}
          </button>
        </div>
      </div>

      {/* Body: left column (copy + nav list), right column (live-looking
          preview panel for the current slide). Stacks on narrow windows
          instead of hiding either half. */}
      <div
        className={css({
          position: "relative",
          zIndex: "1",
          flex: "1",
          minH: "0",
          display: "grid",
          gridTemplateColumns: { base: "minmax(0, 1fr)", md: "1fr 1fr" },
          alignItems: "start",
          gap: { base: "8", md: "10" },
          px: { base: "6", md: "10" },
          pt: "2",
          pb: "10",
          maxW: "1200px",
          mx: "auto",
          w: "full",
        })}
      >
        <div
          key={`copy-${index}`}
          className={css({
            display: "grid",
            gap: "5",
            maxW: "520px",
            animation: "slideFadeIn",
          })}
        >
          <span
            className={css({
              fontSize: "xs",
              fontWeight: "600",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "faint",
            })}
          >
            {slide.eyebrow}
          </span>
          <h1
            className={css({
              fontFamily: "display",
              fontSize: "40px",
              lineHeight: "1.1",
              letterSpacing: "-0.02em",
              m: "0",
            })}
          >
            <span className={css({ display: "block", color: "fg", fontWeight: "500" })}>
              {slide.headline[0]}
            </span>
            <span
              className={css({ display: "block", color: "accentInk", fontWeight: "600" })}
            >
              {slide.headline[1]}
            </span>
          </h1>
          <p className={css({ fontSize: "md", color: "muted", lineHeight: "1.55", m: "0" })}>
            {slide.description}
          </p>

          <nav
            aria-label="Étapes de l'introduction"
            className={css({ display: "grid", gap: "0.5", mt: "2" })}
          >
            {SLIDES.map((s, i) => {
              const Icon = s.icon;
              const active = i === index;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-current={active ? "step" : undefined}
                  className={cx(navItemClass, active && navItemActiveClass)}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className={css({
                        position: "absolute",
                        left: "0",
                        top: "6px",
                        bottom: "6px",
                        w: "2px",
                        borderRadius: "full",
                        bg: "accentInk",
                      })}
                    />
                  )}
                  <span
                    className={css({
                      display: "grid",
                      placeItems: "center",
                      w: "8",
                      h: "8",
                      flexShrink: "0",
                      borderRadius: "sm",
                      bg: active ? "surface2" : "surface",
                      color: active ? "fg" : "muted",
                      transition: "background-color 0.2s, color 0.2s",
                    })}
                  >
                    <Icon size={15} />
                  </span>
                  <span className={css({ display: "grid", gap: "0.5", minW: "0" })}>
                    <span
                      className={css({
                        fontSize: "sm",
                        fontWeight: "500",
                        color: active ? "fg" : "fg2",
                      })}
                    >
                      {s.navLabel}
                    </span>
                    <span className={css({ fontSize: "xs", color: "faint" })}>
                      {s.navSub}
                    </span>
                  </span>
                </button>
              );
            })}
          </nav>

          {isLast && (
            <Button
              variant="primary"
              onClick={onFinish}
              className={css({ justifySelf: "start", mt: "1", animation: "slideFadeIn" })}
            >
              Commencer la visite guidée
            </Button>
          )}
        </div>

        <div
          key={`panel-${index}`}
          className={css({ animation: "slideFadeIn" })}
        >
          <div
            className={css({
              border: "1px solid {colors.line2}",
              borderRadius: "md",
              bg: "panel",
              overflow: "hidden",
              maxW: "440px",
              mx: "auto",
              boxShadow: "0 30px 80px -30px oklch(0% 0 0 / 0.6)",
            })}
          >
            <div
              className={css({
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "3",
                px: "4",
                py: "3",
                borderBottom: "1px solid {colors.line}",
              })}
            >
              <span className={text.card}>{slide.panelTitle}</span>
              <span
                className={css({
                  fontSize: "2xs",
                  fontWeight: "600",
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                  color: "faint",
                  textAlign: "right",
                })}
              >
                {slide.panelCaption}
              </span>
            </div>
            <div className={css({ p: "4" })}>{slide.panel}</div>
            <div
              className={css({
                px: "4",
                py: "2.5",
                borderTop: "1px solid {colors.line}",
                fontSize: "xs",
                color: "faint",
              })}
            >
              {slide.panelFooter}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Mounted once (AdminLayout) so both the post-trailer sequence and the
 * "Revoir l'introduction" menu entry share the same full-screen overlay.
 */
export const OnboardingIntro: React.FC = () => {
  const introOpen = useOnboardingStore((s) => s.introOpen);
  const closeIntro = useOnboardingStore((s) => s.closeIntro);

  return (
    <Dialog
      open={introOpen}
      onClose={closeIntro}
      title="Découvrez Aegis AI"
      size="full"
      closeLabel="Passer"
    >
      <IntroCarousel onFinish={closeIntro} />
    </Dialog>
  );
};
