/**
 * Tracks the onboarding checklist steps that have no server-side signal of
 * their own (viewing a finding, downloading a report, generating a token).
 * Stored in localStorage, scoped per user so a shared browser doesn't leak
 * one account's progress into another's checklist.
 */
export type OnboardingFlag =
  | "tokenGenerated"
  | "viewedFinding"
  | "reportDownloaded";

const keyFor = (userId: string | undefined, flag: OnboardingFlag) =>
  `aegis.onboarding.${userId ?? "anon"}.${flag}`;

export const markOnboardingProgress = (
  userId: string | undefined,
  flag: OnboardingFlag,
) => {
  try {
    window.localStorage.setItem(keyFor(userId, flag), "1");
  } catch {
    // localStorage can be unavailable (private browsing, quota): the
    // checklist is a nice-to-have, never worth failing the real action for.
  }
};

export const hasOnboardingProgress = (
  userId: string | undefined,
  flag: OnboardingFlag,
) => {
  try {
    return window.localStorage.getItem(keyFor(userId, flag)) === "1";
  } catch {
    return false;
  }
};

const dismissKeyFor = (userId: string | undefined) =>
  `aegis.onboarding.${userId ?? "anon"}.checklistDismissed`;

export const dismissOnboardingChecklist = (userId: string | undefined) => {
  try {
    window.localStorage.setItem(dismissKeyFor(userId), "1");
  } catch {
    // Same as above: non-critical.
  }
};

export const isOnboardingChecklistDismissed = (userId: string | undefined) => {
  try {
    return window.localStorage.getItem(dismissKeyFor(userId)) === "1";
  } catch {
    return false;
  }
};
