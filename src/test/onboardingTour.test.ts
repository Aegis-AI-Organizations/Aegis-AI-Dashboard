import { beforeEach, describe, expect, it, vi } from "vitest";

const drive = vi.fn();
vi.mock("driver.js", () => ({
  driver: vi.fn(() => ({ drive })),
}));
vi.mock("driver.js/dist/driver.css", () => ({}));

import { driver } from "driver.js";
import { buildTourSteps, startOnboardingTour } from "../lib/onboardingTour";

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

describe("startOnboardingTour", () => {
  beforeEach(() => {
    vi.mocked(driver).mockClear();
    drive.mockClear();
    document.body.innerHTML = "";
  });

  const mountTargets = (names: string[]) => {
    document.body.innerHTML = names
      .map((n) => `<div data-tour="${n}"></div>`)
      .join("");
  };

  it("configures driver with role steps and progress, then drives", () => {
    mountTargets([
      "workspace-switcher",
      "search",
      "nav-agents",
      "new-scan",
      "recent-scans",
      "user-menu",
    ]);
    startOnboardingTour("admin");
    expect(driver).toHaveBeenCalledWith(
      expect.objectContaining({
        showProgress: true,
        steps: buildTourSteps("admin"),
      }),
    );
    expect(drive).toHaveBeenCalledTimes(1);
  });

  it("keeps only steps whose target exists in the DOM", () => {
    mountTargets(["workspace-switcher", "search", "recent-scans", "user-menu"]);
    startOnboardingTour("admin");
    const { steps } = vi.mocked(driver).mock.calls[0][0]!;
    expect(steps?.map((s) => s.element)).toEqual([
      "[data-tour='workspace-switcher']",
      "[data-tour='search']",
      "[data-tour='recent-scans']",
      "[data-tour='user-menu']",
    ]);
    expect(buildTourSteps("admin")).toHaveLength(6);
  });
});
