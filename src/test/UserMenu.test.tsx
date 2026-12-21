import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

const startOnboardingTour = vi.fn();
vi.mock("../lib/onboardingTour", () => ({
  startOnboardingTour: (...args: unknown[]) => startOnboardingTour(...args),
}));

const mockUser = { name: "Alice", role: "admin" };
vi.mock("../store/AuthStore", () => ({
  useAuthStore: (selector: (s: unknown) => unknown) =>
    selector({ user: mockUser, clearAuth: vi.fn() }),
}));

import { UserMenu } from "../components/layout/UserMenu";

const openMenu = () => {
  render(
    <MemoryRouter>
      <UserMenu />
    </MemoryRouter>,
  );
  fireEvent.click(screen.getByRole("button", { name: /Alice/ }));
};

describe("UserMenu - visite guidée", () => {
  beforeEach(() => startOnboardingTour.mockClear());

  it("places 'Visite guidée' between Documentation and Déconnexion", () => {
    openMenu();
    const items = screen.getAllByRole("menuitem");
    const labels = items.map((i) => i.textContent?.trim());
    const doc = labels.indexOf("Documentation");
    const tour = labels.indexOf("Visite guidée");
    const logout = labels.indexOf("Déconnexion");
    expect(tour).toBeGreaterThan(-1);
    expect(doc).toBeLessThan(tour);
    expect(tour).toBeLessThan(logout);
  });

  it("starts the tour with the user's role and closes the menu", () => {
    openMenu();
    fireEvent.click(screen.getByRole("menuitem", { name: "Visite guidée" }));
    expect(startOnboardingTour).toHaveBeenCalledTimes(1);
    expect(startOnboardingTour).toHaveBeenCalledWith("admin");
    expect(screen.queryByRole("menu")).toBeNull();
  });
});
