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
  onIntroClose: (() => void) | null;
  /**
   * `onClose` runs once, when the intro closes (skip, finish, or Escape).
   * Omit it for a standalone relaunch (e.g. from the user menu) that should
   * not chain into anything else.
   */
  openIntro: (onClose?: () => void) => void;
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
  onIntroClose: null,
  openIntro: (onClose) => set({ introOpen: true, onIntroClose: onClose ?? null }),
  closeIntro: () => {
    const { onIntroClose } = get();
    set({ introOpen: false, onIntroClose: null });
    onIntroClose?.();
  },
}));
