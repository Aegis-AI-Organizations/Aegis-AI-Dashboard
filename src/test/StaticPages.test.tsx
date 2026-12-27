import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Settings } from "../pages/Settings";
import { MemoryRouter } from "react-router-dom";

// Mock the AuthStore to provide a default user for rendering
vi.mock("../store/AuthStore", () => ({
  useAuthStore: (fn?: any) => {
    const state = {
      user: { name: "Test User", email: "test@example.com", role: "admin" },
      accessToken: "fake-token",
    };
    return fn ? fn(state) : state;
  },
}));

describe("static pages", () => {
  it("renders settings page", () => {
    render(
      <MemoryRouter>
        <Settings />
      </MemoryRouter>,
    );
    expect(
      screen.getByText(
        "Gérez votre identité numérique, sécurisez votre accès et configurez vos préférences Aegis AI.",
      ),
    ).toBeInTheDocument();
  });
});
