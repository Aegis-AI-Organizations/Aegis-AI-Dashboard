import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const drive = vi.fn();
vi.mock("driver.js", () => ({
  driver: vi.fn(() => ({ drive })),
}));
vi.mock("driver.js/dist/driver.css", () => ({}));

import { driver } from "driver.js";
import {
  buildTourSteps,
  findVisibleElement,
  startOnboardingTour,
} from "../lib/onboardingTour";

const elements = (role: Parameters<typeof buildTourSteps>[0]) =>
  buildTourSteps(role).map((s) => s.element);

describe("buildTourSteps", () => {
  it("omits scan and agent steps for viewer", () => {
    const els = elements("viewer");
    expect(els).not.toContain("[data-tour='new-scan']");
    expect(els).not.toContain("[data-tour='nav-agents']");
    expect(els).toContain("[data-tour='workspace-switcher']");
    expect(els).toContain("[data-tour='user-menu']");
  });

  it("includes common, scan and agent steps for admin", () => {
    const els = elements("admin");
    expect(els).toEqual(
      expect.arrayContaining([
        "[data-tour='workspace-switcher']",
        "[data-tour='search']",
        "[data-tour='nav-agents']",
        "[data-tour='new-scan']",
        "[data-tour='recent-scans']",
        "[data-tour='user-menu']",
      ]),
    );
  });

  it("gives operateur scan but not agent management", () => {
    const els = elements("operateur");
    expect(els).toContain("[data-tour='new-scan']");
    expect(els).not.toContain("[data-tour='nav-agents']");
  });

  it("gives every step an element, title and description", () => {
    for (const role of ["viewer", "operateur", "admin"] as const) {
      for (const step of buildTourSteps(role)) {
        expect(step.element).toBeTruthy();
        expect(step.popover?.title).toBeTruthy();
        expect(step.popover?.description).toBeTruthy();
      }
    }
  });
});

// jsdom has no layout: getClientRects() is always empty. Emulate layout by
// treating every element as rendered unless it (or an ancestor) is display:none.
const hasLayout = (el: Element): boolean => {
  for (let n: Element | null = el; n; n = n.parentElement) {
    if ((n as HTMLElement).style?.display === "none") return false;
  }
  return true;
};

describe("findVisibleElement", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
    vi.spyOn(Element.prototype, "getClientRects").mockImplementation(function (
      this: Element,
    ) {
      return (hasLayout(this) ? [{}] : []) as unknown as DOMRectList;
    });
  });
  afterEach(() => vi.restoreAllMocks());

  it("skips a hidden first match and returns the visible one", () => {
    document.body.innerHTML = `
      <div id="hidden" data-tour="search" style="display:none"></div>
      <div id="shown" data-tour="search"></div>`;
    expect(findVisibleElement("[data-tour='search']")?.id).toBe("shown");
  });

  it("returns null when every match is hidden or none exists", () => {
    document.body.innerHTML = `<div data-tour="search" style="display:none"></div>`;
    expect(findVisibleElement("[data-tour='search']")).toBeNull();
    expect(findVisibleElement("[data-tour='nope']")).toBeNull();
  });
});

describe("startOnboardingTour", () => {
  beforeEach(() => {
    vi.mocked(driver).mockClear();
    drive.mockClear();
    document.body.innerHTML = "";
    vi.spyOn(Element.prototype, "getClientRects").mockImplementation(function (
      this: Element,
    ) {
      return (hasLayout(this) ? [{}] : []) as unknown as DOMRectList;
    });
  });
  afterEach(() => vi.restoreAllMocks());

  const mountTargets = (names: string[]) => {
    document.body.innerHTML = names
      .map((n) => `<div data-tour="${n}"></div>`)
      .join("");
  };

  const allTargets = [
    "workspace-switcher",
    "search",
    "nav-agents",
    "new-scan",
    "recent-scans",
    "user-menu",
  ];

  it("configures driver with role steps and progress, then drives", () => {
    mountTargets(allTargets);
    startOnboardingTour("admin");
    const config = vi.mocked(driver).mock.calls[0][0]!;
    expect(config.showProgress).toBe(true);
    expect(config.steps?.map((s) => s.popover)).toEqual(
      buildTourSteps("admin").map((s) => s.popover),
    );
    expect(drive).toHaveBeenCalledTimes(1);
    expect(drive).toHaveBeenCalledWith();
  });

  it("passes French UI strings to driver.js", () => {
    mountTargets(allTargets);
    startOnboardingTour("admin");
    expect(driver).toHaveBeenCalledWith(
      expect.objectContaining({
        nextBtnText: "Suivant",
        prevBtnText: "Précédent",
        doneBtnText: "Terminer",
        progressText: "{{current}} sur {{total}}",
        closeBtnLabel: "Fermer",
      }),
    );
  });

  it("keeps only steps whose target exists in the DOM", () => {
    mountTargets(["workspace-switcher", "search", "recent-scans", "user-menu"]);
    startOnboardingTour("admin");
    const { steps } = vi.mocked(driver).mock.calls[0][0]!;
    expect(steps?.map((s) => s.popover?.title)).toEqual([
      "Votre espace de travail",
      "Recherche rapide",
      "Vos derniers pentests",
      "Votre menu",
    ]);
    expect(buildTourSteps("admin")).toHaveLength(6);
  });

  it("anchors steps to the visible match, not a hidden desktop copy", () => {
    document.body.innerHTML = `
      <div id="desktop" data-tour="search" style="display:none"></div>
      <div id="mobile" data-tour="search"></div>`;
    startOnboardingTour("viewer");
    const { steps } = vi.mocked(driver).mock.calls[0][0]!;
    expect(steps).toHaveLength(1);
    expect((steps![0].element as Element).id).toBe("mobile");
  });

  it("starts at the requested step when it is visible", () => {
    mountTargets(allTargets);
    startOnboardingTour("admin", { startAt: "new-scan" });
    // workspace-switcher, search, nav-agents, new-scan -> index 3
    expect(drive).toHaveBeenCalledWith(3);
  });

  it("falls back to the full tour when the requested step is filtered out", () => {
    mountTargets(["workspace-switcher", "search", "recent-scans", "user-menu"]);
    startOnboardingTour("admin", { startAt: "new-scan" });
    expect(drive).toHaveBeenCalledTimes(1);
    expect(drive).toHaveBeenCalledWith();
  });
});
