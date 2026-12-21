import { create } from "zustand";

interface OnboardingState {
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
 * Shared by the post-registration sequence (Dashboard opens it after the
 * trailer) and the "Revoir l'introduction" menu entry (mounted on every
 * authenticated page), so the full-screen overlay itself only needs to be
 * rendered once, in AdminLayout.
 */
export const useOnboardingStore = create<OnboardingState>((set, get) => ({
  introOpen: false,
  onIntroClose: null,
  openIntro: (onClose) => set({ introOpen: true, onIntroClose: onClose ?? null }),
  closeIntro: () => {
    const { onIntroClose } = get();
    set({ introOpen: false, onIntroClose: null });
    onIntroClose?.();
  },
}));
