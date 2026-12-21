import { driver, type DriveStep } from "driver.js";
import "driver.js/dist/driver.css";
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
        description: "Retrouvez l'historique et les résultats de vos scans ici.",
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

export const startOnboardingTour = (role: UserRole) => {
  const driverObj = driver({
    showProgress: true,
    steps: buildTourSteps(role).filter(
      (step) =>
        typeof step.element === "string" &&
        document.querySelector(step.element) !== null,
    ),
  });
  driverObj.drive();
};
