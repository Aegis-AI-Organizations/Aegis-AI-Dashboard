import React, { useEffect, useState } from "react";
import type { ComponentType } from "react";
import {
  CheckCircle2,
  Database,
  Globe,
  LayoutDashboard,
  Lock,
  Pause,
  Play,
  Radar,
  Server,
  Users,
} from "lucide-react";
import { css, cx } from "styled-system/css";
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Dialog,
  Dot,
  Logo,
} from "../ui/kit";
import { ProfileCircle } from "../ui/ProfileCircle";
import { RoleBadge } from "../ui/RoleBadge";
import { SeverityBadge } from "../ui/SeverityBadge";
import { startOnboardingTour } from "../../lib/onboardingTour";
import { useAuthStore } from "../../store/AuthStore";
import { useOnboardingStore } from "../../store/OnboardingStore";

type Feature = { title: string; description: string };

type Slide = {
  icon: ComponentType<{ size?: number }>;
  eyebrow: string;
  headline: [string, string];
  description: string;
  navLabel: string;
  navSub: string;
  panelTitle: string;
  features: Feature[];
  /** A small mock preview of the real screen, shown above the feature list. */
  Visual: ComponentType;
};

/** Shared frame for every slide's preview: a strip of fake product UI,
 * visually distinct from the caption below it so it reads as a screenshot. */
const PreviewFrame: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (
  <div
    className={css({
      p: "5",
      bg: "surface",
      borderBottom: "1px solid {colors.line}",
    })}
  >
    {children}
  </div>
);

const nodeBoxClass = css({
  display: "flex",
  alignItems: "center",
  gap: "2",
  px: "3",
  py: "2",
  borderRadius: "sm",
  bg: "surface2",
  border: "1px solid {colors.line2}",
  fontSize: "xs",
  fontWeight: "600",
  color: "fg",
});

const DashboardPreview: React.FC = () => (
  <PreviewFrame>
    <div
      className={css({
        display: "grid",
        gridTemplateColumns: "repeat(3, 1fr)",
        gap: "2",
        mb: "4",
      })}
    >
      {[
        { label: "Agents actifs", value: "3" },
        { label: "Scans ce mois", value: "12" },
        { label: "Vulnérabilités", value: "7" },
      ].map((kpi) => (
        <div
          key={kpi.label}
          className={css({
            display: "grid",
            gap: "1",
            bg: "surface2",
            borderRadius: "sm",
            p: "2.5",
          })}
        >
          <span
            className={css({
              fontFamily: "display",
              fontSize: "xl",
              fontWeight: "600",
              color: "fg",
            })}
          >
            {kpi.value}
          </span>
          <span className={css({ fontSize: "2xs", color: "faint" })}>
            {kpi.label}
          </span>
        </div>
      ))}
    </div>
    <div className={css({ display: "grid", gap: "2.5" })}>
      {[
        {
          name: "api.aegis-corp.com",
          tone: "danger" as const,
          badge: "Critique",
          badgeTone: "critical" as const,
        },
        {
          name: "web-app.internal",
          tone: "success" as const,
          badge: "Résolu",
          badgeTone: "success" as const,
        },
      ].map((row) => (
        <div
          key={row.name}
          className={css({
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "2",
          })}
        >
          <span
            className={css({
              display: "flex",
              alignItems: "center",
              gap: "2",
              fontSize: "xs",
              color: "fg2",
            })}
          >
            <Dot tone={row.tone} live={row.tone === "success"} />
            {row.name}
          </span>
          <Badge tone={row.badgeTone}>{row.badge}</Badge>
        </div>
      ))}
    </div>
  </PreviewFrame>
);

const AgentMapPreview: React.FC = () => {
  const targets = [
    { icon: Globe, label: "Site web" },
    { icon: Database, label: "Base de données" },
    { icon: Lock, label: "API interne" },
  ];
  return (
    <PreviewFrame>
      <div className={css({ display: "grid", justifyItems: "center" })}>
        <div className={nodeBoxClass}>
          <Server size={15} />
          <span>Agent</span>
        </div>
        <div
          className={css({ position: "relative", w: "full", h: "26px" })}
          aria-hidden="true"
        >
          <span
            className={css({
              position: "absolute",
              left: "50%",
              top: "0",
              w: "2px",
              h: "12px",
              bg: "line2",
              transform: "translateX(-50%)",
            })}
          />
          <span
            className={css({
              position: "absolute",
              top: "12px",
              left: "16.6667%",
              right: "16.6667%",
              h: "2px",
              bg: "line2",
            })}
          />
          {/* Three literal css() calls, not a .map() over values: Panda's
              static extraction only generates a utility class per literal
              left% it sees written out, so a dynamic value here (e.g. one
              computed in a loop) silently renders with no left offset. */}
          <span
            className={css({
              position: "absolute",
              top: "12px",
              left: "16.6667%",
              w: "2px",
              h: "14px",
              bg: "line2",
              transform: "translateX(-50%)",
            })}
          />
          <span
            className={css({
              position: "absolute",
              top: "12px",
              left: "50%",
              w: "2px",
              h: "14px",
              bg: "line2",
              transform: "translateX(-50%)",
            })}
          />
          <span
            className={css({
              position: "absolute",
              top: "12px",
              left: "83.3333%",
              w: "2px",
              h: "14px",
              bg: "line2",
              transform: "translateX(-50%)",
            })}
          />
        </div>
        <div
          className={css({
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            w: "full",
          })}
        >
          {targets.map(({ icon: Icon, label }) => (
            <div
              key={label}
              className={css({
                display: "grid",
                justifyItems: "center",
                gap: "1.5",
              })}
            >
              <div
                className={css({
                  position: "relative",
                  display: "grid",
                  placeItems: "center",
                  w: "9",
                  h: "9",
                  borderRadius: "sm",
                  bg: "surface2",
                  border: "1px solid {colors.line2}",
                  color: "muted",
                })}
              >
                <Icon size={14} />
                <span
                  className={css({
                    position: "absolute",
                    top: "-2px",
                    right: "-2px",
                  })}
                >
                  <Dot tone="success" live />
                </span>
              </div>
              <span
                className={css({
                  fontSize: "2xs",
                  color: "faint",
                  textAlign: "center",
                })}
              >
                {label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </PreviewFrame>
  );
};

const VulnerabilityPreview: React.FC = () => {
  const rows = [
    { label: "Injection SQL", severity: "CRITICAL" },
    { label: "XSS stocké", severity: "HIGH" },
    { label: "Port 22 exposé", severity: "MEDIUM" },
    { label: "Certificat TLS expiré", severity: "LOW" },
  ];
  return (
    <PreviewFrame>
      <div className={css({ display: "grid", gap: "2.5" })}>
        {rows.map((row) => (
          <div
            key={row.label}
            className={css({
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "3",
            })}
          >
            <span className={css({ fontSize: "xs", color: "fg2" })}>
              {row.label}
            </span>
            <SeverityBadge severity={row.severity} />
          </div>
        ))}
      </div>
    </PreviewFrame>
  );
};

const TeamPreview: React.FC = () => {
  const members = [
    { name: "Marie Dubois", role: "owner" },
    { name: "Hugo Lefèvre", role: "operateur" },
    { name: "Sofia Martins", role: "viewer" },
  ];
  return (
    <PreviewFrame>
      <div className={css({ display: "flex", alignItems: "center", mb: "4" })}>
        {members.map((m, i) => (
          <ProfileCircle
            key={m.name}
            name={m.name}
            size="md"
            className={css({
              ml: i === 0 ? "0" : "-2.5",
              boxShadow: "0 0 0 2px {colors.surface}",
            })}
          />
        ))}
        <span className={css({ ml: "3", fontSize: "xs", color: "faint" })}>
          +2 autres
        </span>
      </div>
      <div className={css({ display: "flex", flexWrap: "wrap", gap: "2" })}>
        {members.map((m) => (
          <RoleBadge key={m.role} role={m.role} />
        ))}
      </div>
    </PreviewFrame>
  );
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
    panelTitle: "Ce que vous allez retrouver",
    Visual: DashboardPreview,
    features: [
      {
        title: "Une vue d'ensemble unique",
        description:
          "Agents, scans et vulnérabilités réunis sur un seul tableau de bord.",
      },
      {
        title: "Priorisé par criticité",
        description: "Repérez immédiatement ce qui compte avant le reste.",
      },
      {
        title: "Organisé par workspace",
        description: "Séparez vos équipes, vos clients ou vos environnements.",
      },
    ],
  },
  {
    icon: Server,
    eyebrow: "Agents",
    headline: ["Déployez des", "agents."],
    description:
      "Un agent léger cartographie votre infrastructure et détecte ce qui peut être testé.",
    navLabel: "Vos agents",
    navSub: "Installés sur votre infrastructure",
    panelTitle: "Ce que fait un agent",
    Visual: AgentMapPreview,
    features: [
      {
        title: "Installation en une commande",
        description:
          "Un script à exécuter sur la machine à surveiller, sans configuration réseau complexe.",
      },
      {
        title: "Cartographie automatique",
        description: "Détecte les services exposés et ce qui peut être testé.",
      },
      {
        title: "Supervision en direct",
        description: "Suivez l'état de chaque agent depuis le tableau de bord.",
      },
    ],
  },
  {
    icon: Radar,
    eyebrow: "Pentests",
    headline: ["Lancez des tests", "en continu."],
    description:
      "Analysez vos composants et suivez les vulnérabilités détectées, avec leur criticité, en temps réel.",
    navLabel: "Vulnérabilités",
    navSub: "Classées par criticité",
    panelTitle: "Comment ça fonctionne",
    Visual: VulnerabilityPreview,
    features: [
      {
        title: "Scan en un clic",
        description:
          "Lancez un pentest complet sans expertise technique requise.",
      },
      {
        title: "Criticité claire",
        description:
          "Chaque faille est classée (critique, élevée, moyenne, faible) pour prioriser.",
      },
      {
        title: "Recommandations concrètes",
        description:
          "Chaque vulnérabilité est accompagnée d'explications et de correctifs.",
      },
    ],
  },
  {
    icon: Users,
    eyebrow: "Workspace",
    headline: ["Travaillez par", "espace."],
    description:
      "Invitez vos collaborateurs et organisez-les par workspace, comme dans Notion.",
    navLabel: "Votre équipe",
    navSub: "Organisée par workspace",
    panelTitle: "Travailler à plusieurs",
    Visual: TeamPreview,
    features: [
      {
        title: "Invitation par email",
        description:
          "Ajoutez vos collaborateurs sans gestion de comptes complexe.",
      },
      {
        title: "Rôles et permissions",
        description: "Chacun accède à ce dont il a besoin, ni plus ni moins.",
      },
      {
        title: "Plusieurs workspaces",
        description:
          "Séparez vos clients ou vos environnements dans des espaces distincts.",
      },
    ],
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

const FeatureList: React.FC<{ features: Feature[] }> = ({ features }) => (
  <div className={css({ display: "grid", gap: "4" })}>
    {features.map((feature) => (
      <div
        key={feature.title}
        className={css({ display: "flex", gap: "3", alignItems: "flex-start" })}
      >
        <span
          className={css({
            display: "grid",
            placeItems: "center",
            w: "7",
            h: "7",
            mt: "0.5",
            flexShrink: "0",
            borderRadius: "full",
            bg: "tint",
            color: "accentInk",
          })}
        >
          <CheckCircle2 size={15} />
        </span>
        <div className={css({ display: "grid", gap: "0.5" })}>
          <span
            className={css({ fontSize: "sm", fontWeight: "600", color: "fg" })}
          >
            {feature.title}
          </span>
          <span
            className={css({
              fontSize: "sm",
              color: "muted",
              lineHeight: "1.5",
            })}
          >
            {feature.description}
          </span>
        </div>
      </div>
    ))}
  </div>
);

const IntroCarousel: React.FC<{
  /** Dismiss with no guided tour: top-bar "Passer" and the last slide's secondary button. */
  onSkip: () => void;
  /** Last slide's primary button only: always starts the guided tour, regardless of how the intro was opened. */
  onStartTour: () => void;
}> = ({ onSkip, onStartTour }) => {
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
        display: "flex",
        flexDirection: "column",
        w: "full",
        h: "full",
        bg: "bg",
        overflowY: "auto",
      })}
    >
      {/* Top bar: wordmark, slide progress, and the manual pause toggle. */}
      <div
        className={css({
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
          className={css({ display: "flex", alignItems: "center", gap: "4" })}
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
          <Button variant="secondary" size="sm" onClick={onSkip}>
            Passer
          </Button>
        </div>
      </div>

      {/* Body: left column (copy + nav list), right column (a real feature
          list for the current slide, no fake live-data UI). Stacks on
          narrow windows, and the whole block is centered in the viewport so
          leftover space stays symmetric on large monitors. */}
      <div
        className={css({
          flex: "1",
          minH: "0",
          display: "flex",
          justifyContent: "center",
          overflowY: "auto",
          px: { base: "6", md: "10" },
          py: "6",
        })}
      >
        {/* my:"auto" centers vertically like align-items:center would, but
            without its overflow-clipping bug: on short viewports the extra
            content stays reachable by scrolling instead of being cut off
            above the fold with no way to scroll up to it. */}
        <div
          className={css({
            display: "grid",
            gridTemplateColumns: { base: "minmax(0, 1fr)", md: "1fr 1fr" },
            alignItems: "center",
            gap: { base: "10", md: "16" },
            maxW: "1200px",
            w: "full",
            my: "auto",
          })}
        >
          <div
            key={`copy-${index}`}
            className={css({
              display: "grid",
              gap: "6",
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
                fontSize: { base: "32px", md: "44px" },
                lineHeight: "1.1",
                letterSpacing: "-0.02em",
                m: "0",
              })}
            >
              <span
                className={css({
                  display: "block",
                  color: "fg",
                  fontWeight: "500",
                })}
              >
                {slide.headline[0]}
              </span>
              <span
                className={css({
                  display: "block",
                  color: "accentInk",
                  fontWeight: "600",
                })}
              >
                {slide.headline[1]}
              </span>
            </h1>
            <p
              className={css({
                fontSize: "md",
                color: "muted",
                lineHeight: "1.55",
                m: "0",
              })}
            >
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
                    <span
                      className={css({
                        display: "grid",
                        gap: "0.5",
                        minW: "0",
                      })}
                    >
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
              <div
                className={css({
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "3",
                  mt: "1",
                  animation: "slideFadeIn",
                })}
              >
                <Button variant="primary" onClick={onStartTour}>
                  Commencer la visite guidée
                </Button>
                <Button variant="secondary" onClick={onSkip}>
                  Explorer par moi-même
                </Button>
              </div>
            )}
          </div>

          <div
            key={`panel-${index}`}
            className={css({ animation: "slideFadeIn" })}
          >
            <Card className={css({ maxW: "440px", mx: "auto" })}>
              <slide.Visual />
              <CardHeader title={slide.panelTitle} />
              <CardBody>
                <FeatureList features={slide.features} />
              </CardBody>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Mounted once (AdminLayout) so both the post-trailer sequence and the
 * "Revoir l'introduction" menu entry share the same full-screen overlay.
 *
 * The guided tour is only ever started from here, by the last slide's
 * primary button: dismissing the intro any other way (top-bar "Passer",
 * the secondary "Explorer par moi-même", or Escape) never starts it, no
 * matter how the intro itself was opened.
 */
export const OnboardingIntro: React.FC = () => {
  const introOpen = useOnboardingStore((s) => s.introOpen);
  const closeIntro = useOnboardingStore((s) => s.closeIntro);
  const role = useAuthStore((s) => s.user?.role ?? "viewer");

  const handleStartTour = () => {
    closeIntro();
    startOnboardingTour(role);
  };

  return (
    <Dialog
      open={introOpen}
      onClose={closeIntro}
      title="Découvrez Aegis AI"
      size="full"
      hideCloseButton
    >
      <IntroCarousel onSkip={closeIntro} onStartTour={handleStartTour} />
    </Dialog>
  );
};
