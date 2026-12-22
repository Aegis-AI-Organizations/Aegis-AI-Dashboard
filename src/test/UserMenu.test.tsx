import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

const startOnboardingTour = vi.fn();
vi.mock("../lib/onboardingTour", () => ({
  startOnboardingTour: (...args: unknown[]) => startOnboardingTour(...args),
}));

const openIntro = vi.fn();
const openTrailer = vi.fn();
vi.mock("../store/OnboardingStore", () => ({
  useOnboardingStore: { getState: () => ({ openIntro, openTrailer }) },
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

describe("UserMenu - revoir l'introduction", () => {
  beforeEach(() => openIntro.mockClear());

  it("places 'Revoir l'introduction' between Documentation and Visite guidée", () => {
    openMenu();
    const items = screen.getAllByRole("menuitem");
    const labels = items.map((i) => i.textContent?.trim());
    const doc = labels.indexOf("Documentation");
    const intro = labels.indexOf("Revoir l'introduction");
    const tour = labels.indexOf("Visite guidée");
    expect(intro).toBeGreaterThan(-1);
    expect(doc).toBeLessThan(intro);
    expect(intro).toBeLessThan(tour);
  });

  it("opens the trailer, which chains into the standalone intro, and closes the menu", () => {
    openMenu();
    fireEvent.click(
      screen.getByRole("menuitem", { name: "Revoir l'introduction" }),
    );
    expect(openTrailer).toHaveBeenCalledTimes(1);
    expect(openIntro).not.toHaveBeenCalled();
    expect(screen.queryByRole("menu")).toBeNull();

    // The trailer closing hands off to the intro standalone (no tour
    // chained afterward).
    const onTrailerClose = openTrailer.mock.calls[0][0];
    onTrailerClose();
    expect(openIntro).toHaveBeenCalledTimes(1);
    expect(openIntro).toHaveBeenCalledWith();
  });
});
