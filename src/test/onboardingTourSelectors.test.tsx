/**
 * Guard test: buildTourSteps() targets real markup via `[data-tour='...']`
 * selectors scattered across Sidebar/WorkspaceSwitcher/UserMenu/Dashboard.
 * Nothing ties those together at compile time, so a future redesign of any
 * of those components could silently drop an attribute and break the tour
 * in production without any test failing. This renders the real components
 * (not a synthetic DOM, unlike onboardingTour.test.ts) and fails loudly if a
 * selector referenced by the tour no longer resolves to anything.
 */
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { SidebarContent } from "../components/layout/Sidebar";
import { Dashboard } from "../pages/Dashboard";
import { buildTourSteps } from "../lib/onboardingTour";
import { useAuthStore } from "../store/AuthStore";
import type { UserRole } from "../types/auth";

const useScans = vi.fn();
const useAgentStatus = vi.fn();

vi.mock("../hooks/useScans", () => ({
  useScans: () => useScans(),
}));
vi.mock("../hooks/useAgentStatus", () => ({
  useAgentStatus: () => useAgentStatus(),
}));
vi.mock("../components/LaunchpadForm", () => ({
  LaunchpadForm: () => <div>launchpad-form</div>,
}));

const ROLES: UserRole[] = [
  "viewer",
  "operateur",
  "admin",
  "owner",
  "superadmin",
];

describe("onboarding tour selectors stay wired to real markup", () => {
  it.each(ROLES)(
    "every data-tour selector buildTourSteps references for %s exists in the real sidebar + dashboard",
    (role) => {
      useAuthStore
        .getState()
        .setAuth("token", { id: "1", name: "QA User", role } as any);
      useScans.mockReturnValue({
        scans: [],
        isLoading: false,
        error: null,
        refetch: vi.fn(),
      });
      // total_agents > 0 so the "new-scan" Card (gated on having an agent)
      // renders for the roles the tour expects to see it.
      useAgentStatus.mockReturnValue({
        summary: {
          total_agents: 1,
          active_agents: 1,
          inactive_agents: 0,
          last_seen: "2026-05-18T09:00:00.000Z",
        },
        isLoading: false,
        error: null,
        refetch: vi.fn(),
      });

      render(
        <MemoryRouter initialEntries={["/"]}>
          <SidebarContent />
          <Dashboard />
        </MemoryRouter>,
      );

      for (const step of buildTourSteps(role)) {
        expect(typeof step.element).toBe("string");
        expect(
          document.querySelector(step.element as string),
          `selector ${
            step.element as string
          } (role: ${role}) should match a real element`,
        ).not.toBeNull();
      }
    },
  );
});
