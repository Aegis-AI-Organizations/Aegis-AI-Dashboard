import React from "react";
import { css } from "styled-system/css";
import { Dialog } from "../ui/kit";
import { useOnboardingStore } from "../../store/OnboardingStore";

/**
 * Mounted once (AdminLayout) so both the post-registration sequence and the
 * "Revoir l'introduction" menu entry share the same full-screen overlay.
 */
export const OnboardingTrailer: React.FC = () => {
  const trailerOpen = useOnboardingStore((s) => s.trailerOpen);
  const closeTrailer = useOnboardingStore((s) => s.closeTrailer);

  return (
    <Dialog
      open={trailerOpen}
      onClose={closeTrailer}
      title="Bienvenue sur Aegis AI"
      size="full"
      closeLabel="Passer"
    >
      <video
        src="/onboarding-trailer.mp4"
        autoPlay
        muted
        playsInline
        onEnded={closeTrailer}
        onClick={closeTrailer}
        className={css({
          w: "full",
          h: "full",
          objectFit: "cover",
          bg: "black",
          cursor: "pointer",
        })}
      />
    </Dialog>
  );
};
