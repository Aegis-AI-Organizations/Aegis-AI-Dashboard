import { create } from "zustand";

interface OnboardingState {
  trailerOpen: boolean;
  onTrailerClose: (() => void) | null;
  /**
   * `onClose` runs once, when the trailer closes (video end, skip, or
   * Escape). Omit it for a standalone replay that should not chain into
   * the intro afterward.
   */
  openTrailer: (onClose?: () => void) => void;
  closeTrailer: () => void;

  introOpen: boolean;
  /**
   * Nothing chains off the intro closing: the guided tour is only ever
   * started explicitly, by its own "Commencer la visite guidée" button
   * (see OnboardingIntro), regardless of how the intro was opened.
   */
  openIntro: () => void;
  closeIntro: () => void;
}

/**
 * Shared by the post-registration sequence (trailer, then intro, then the
 * tour) and the "Revoir l'introduction" menu entry (mounted on every
 * authenticated page), so both full-screen overlays only need to be
 * rendered once, in AdminLayout.
 */
export const useOnboardingStore = create<OnboardingState>((set, get) => ({
  trailerOpen: false,
  onTrailerClose: null,
  openTrailer: (onClose) =>
    set({ trailerOpen: true, onTrailerClose: onClose ?? null }),
  closeTrailer: () => {
    const { onTrailerClose } = get();
    set({ trailerOpen: false, onTrailerClose: null });
    onTrailerClose?.();
  },

  introOpen: false,
  openIntro: () => set({ introOpen: true }),
  closeIntro: () => set({ introOpen: false }),
}));
