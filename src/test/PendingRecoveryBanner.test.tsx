import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { Settings } from "../pages/Settings";
import { api } from "../api/Axios";

vi.mock("../api/Axios", () => ({
  api: { put: vi.fn(), get: vi.fn(), post: vi.fn(), delete: vi.fn() },
}));

const mockSetAuth = vi.fn();
let mockState: any;

vi.mock("../store/AuthStore", () => ({
  useAuthStore: vi.fn((selector) =>
    selector ? selector(mockState) : mockState,
  ),
}));

const renderSecurity = () =>
  render(
    <MemoryRouter
      initialEntries={[{ pathname: "/settings", state: { tab: "securite" } }]}
    >
      <Settings />
    </MemoryRouter>,
  );

const setUser = (extra: object) => {
  mockState = {
    user: {
      id: "1",
      name: "Enzo",
      email: "enzo@aegis.ai",
      role: "admin",
      ...extra,
    },
    accessToken: "jwt",
    setAuth: mockSetAuth,
  };
};

describe("pending security recovery banner", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.get).mockImplementation((url: string) =>
      url === "/auth/sessions"
        ? Promise.resolve({ data: { sessions: [] } })
        : Promise.resolve({ data: { agents: [] } }),
    );
  });

  it("is hidden when no recovery is pending", () => {
    setUser({});
    renderSecurity();
    expect(screen.queryByText(/Une récupération/)).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Annuler la récupération" }),
    ).toBeNull();
  });

  it("shows the date and explanation, cancels once, then hides", async () => {
    setUser({ pending_security_recovery_at: "2027-01-02T10:00:00Z" });
    vi.mocked(api.post).mockResolvedValueOnce({ data: { cancelled_count: 1 } });
    renderSecurity();
    expect(screen.getByText(/Une récupération/)).toBeInTheDocument();
    expect(screen.getByText(/2 janvier 2027|02\/01\/2027/)).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Annuler la récupération" }),
    );
    await waitFor(() =>
      expect(screen.queryByText(/Une récupération/)).toBeNull(),
    );
    expect(api.post).toHaveBeenCalledTimes(1);
    expect(api.post).toHaveBeenCalledWith("/auth/recovery/cancel-mine");
    expect(mockSetAuth).toHaveBeenCalledWith(
      "jwt",
      expect.not.objectContaining({
        pending_security_recovery_at: expect.anything(),
      }),
    );
  });

  it("keeps the banner and shows an error when cancelling fails", async () => {
    setUser({ pending_security_recovery_at: "2027-01-02T10:00:00Z" });
    vi.mocked(api.post).mockRejectedValueOnce(new Error("boom"));
    renderSecurity();
    fireEvent.click(
      screen.getByRole("button", { name: "Annuler la récupération" }),
    );
    await screen.findByText(/Impossible d'annuler la récupération/);
    expect(screen.getByText(/Une récupération/)).toBeInTheDocument();
  });
});
