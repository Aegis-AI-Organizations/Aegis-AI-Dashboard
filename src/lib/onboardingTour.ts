import { driver, type DriveStep } from "driver.js";
import "driver.js/dist/driver.css";
import "./onboardingTour.css";
import type { UserRole } from "../types/auth";

const AGENT_MANAGEMENT_ROLES: UserRole[] = ["superadmin", "admin", "owner"];
const SCAN_ROLES: UserRole[] = ["admin", "superadmin", "owner", "operateur"];

export const buildTourSteps = (role: UserRole): DriveStep[] => {
  const steps: DriveStep[] = [
    {
      element: "[data-tour='workspace-switcher']",
      popover: {
        title: "Votre espace de travail",
        description: "Changez d'entreprise ou d'espace à tout moment ici.",
      },
    },
    {
      element: "[data-tour='search']",
      popover: {
        title: "Recherche rapide",
        description: "Ouvrez la recherche avec ⌘K pour naviguer en un clic.",
      },
    },
  ];

  if (AGENT_MANAGEMENT_ROLES.includes(role)) {
    steps.push({
      element: "[data-tour='nav-agents']",
      popover: {
        title: "Vos agents",
        description: "Déployez et surveillez vos agents depuis cette page.",
      },
    });
  }

  if (SCAN_ROLES.includes(role)) {
    steps.push({
      element: "[data-tour='new-scan']",
      popover: {
        title: "Lancer une analyse",
        description: "Choisissez une cible et lancez votre premier scan ici.",
      },
    });
  }

  steps.push(
    {
      element: "[data-tour='recent-scans']",
      popover: {
        title: "Vos derniers pentests",
        description:
          "Retrouvez l'historique et les résultats de vos scans ici.",
      },
    },
    {
      element: "[data-tour='user-menu']",
      popover: {
        title: "Votre menu",
        description:
          "Revenez ici à tout moment pour relancer cette visite guidée.",
      },
    },
  );

  return steps;
};

/**
 * First match of `selector` that is actually rendered. Hidden copies (e.g. the
 * desktop sidebar below the md breakpoint) are mounted but display:none, so
 * they have no client rects and are skipped.
 */
export const findVisibleElement = (selector: string): Element | null => {
  for (const el of document.querySelectorAll(selector)) {
    if (el.getClientRects().length > 0) return el;
  }
  return null;
};

const stepKey = (step: DriveStep): string | undefined =>
  typeof step.element === "string"
    ? /data-tour='([^']+)'/.exec(step.element)?.[1]
    : undefined;

export const startOnboardingTour = (
  role: UserRole,
  options?: { startAt?: string },
) => {
  const resolved: Array<{ key: string | undefined; step: DriveStep }> = [];
  for (const step of buildTourSteps(role)) {
    if (typeof step.element !== "string") continue;
    const el = findVisibleElement(step.element);
    if (el)
      resolved.push({ key: stepKey(step), step: { ...step, element: el } });
  }

  const driverObj = driver({
    showProgress: true,
    nextBtnText: "Suivant",
    prevBtnText: "Précédent",
    doneBtnText: "Terminer",
    progressText: "{{current}} sur {{total}}",
    closeBtnLabel: "Fermer",
    // Matches the design tokens (theme/tokens.ts): radii.sm for the
    // spotlight corners, the scrim color/opacity for the dimmed backdrop.
    stageRadius: 9,
    stagePadding: 6,
    overlayColor: "oklch(5% 0.02 255)",
    overlayOpacity: 0.65,
    steps: resolved.map((r) => r.step),
  });

  const startIndex = options?.startAt
    ? resolved.findIndex((r) => r.key === options.startAt)
    : -1;
  if (startIndex >= 0) driverObj.drive(startIndex);
  else driverObj.drive();
};
