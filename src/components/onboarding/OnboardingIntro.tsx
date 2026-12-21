import React, { useEffect, useState } from "react";
import type { ComponentType } from "react";
import { LayoutDashboard, Radar, Server, Users } from "lucide-react";
import { css } from "styled-system/css";
import { Button, Dialog } from "../ui/kit";
import { useOnboardingStore } from "../../store/OnboardingStore";

const SLIDES: Array<{
  icon: ComponentType<{ className?: string }>;
  title: string;
  description: string;
}> = [
  {
    icon: LayoutDashboard,
    title: "Bienvenue sur Aegis AI",
    description:
      "Votre copilote de cybersécurité, prêt à sécuriser votre infrastructure.",
  },
  {
    icon: Server,
    title: "Déployez des agents",
    description:
      "Un agent léger cartographie votre infrastructure et détecte ce qui peut être testé.",
  },
  {
    icon: Radar,
    title: "Lancez des pentests en continu",
    description:
      "Analysez vos composants et suivez les vulnérabilités détectées, avec leur criticité, en temps réel.",
  },
  {
    icon: Users,
    title: "Travaillez par espace, comme dans Notion",
    description: "Invitez vos collaborateurs et organisez-les par workspace.",
  },
];

const SLIDE_DURATION_MS = 5000;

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

  const { icon: Icon, title, description } = SLIDES[index];

  return (
    <div
      role="group"
      aria-label="Introduction"
      aria-roledescription="carousel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className={css({
        w: "full",
        h: "full",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "6",
        px: "6",
        textAlign: "center",
        bg: "bg",
      })}
    >
      <div
        className={css({
          display: "grid",
          placeItems: "center",
          w: "16",
          h: "16",
          borderRadius: "full",
          bg: "tint",
          border: "1px solid {colors.line2}",
        })}
      >
        <Icon className={css({ w: "7", h: "7", color: "accentInk" })} />
      </div>

      <div className={css({ display: "grid", gap: "2", maxW: "480px" })}>
        <h3 className={css({ fontSize: "2xl", fontWeight: "600" })}>
          {title}
        </h3>
        <p className={css({ fontSize: "md", color: "muted" })}>
          {description}
        </p>
      </div>

      <div className={css({ display: "flex", gap: "2" })}>
        {SLIDES.map((_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Aller à l'étape ${i + 1} sur ${SLIDES.length}`}
            aria-current={i === index ? "step" : undefined}
            onClick={() => setIndex(i)}
            className={css({
              w: i === index ? "6" : "2",
              h: "2",
              borderRadius: "full",
              bg: i === index ? "accent" : "line2",
              transition: "width 0.2s, background-color 0.2s",
            })}
          />
        ))}
      </div>

      {isLast && (
        <Button variant="primary" onClick={onFinish}>
          Commencer la visite guidée
        </Button>
      )}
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
