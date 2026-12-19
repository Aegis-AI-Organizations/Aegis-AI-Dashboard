import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ResetPassword } from "../pages/ResetPassword";
import { api } from "../api/Axios";

vi.mock("../api/Axios", () => ({
  api: { post: vi.fn() },
}));

describe("ResetPassword", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows a missing token message when the URL has no token", () => {
    render(
      <MemoryRouter initialEntries={["/reset-password"]}>
        <ResetPassword />
      </MemoryRouter>,
    );

    expect(
      screen.getByText("Lien de réinitialisation invalide ou incomplet."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Demander un nouveau lien" }),
    ).toHaveAttribute("href", "/forgot-password");
  });

  it("resets the password and redirects to login", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({ data: { success: true } });

    render(
      <MemoryRouter initialEntries={["/reset-password?token=reset_valid"]}>
        <Routes>
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/login" element={<div>login-page</div>} />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText("Nouveau mot de passe"), {
      target: { value: "NewStrongPassword123!" },
    });
    fireEvent.change(screen.getByLabelText("Confirmer le mot de passe"), {
      target: { value: "NewStrongPassword123!" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Réinitialiser le mot de passe" }),
    );

    await waitFor(() => {
      expect(
        screen.getByText("Votre mot de passe a été réinitialisé."),
      ).toBeInTheDocument();
    });

    expect(api.post).toHaveBeenCalledWith("/auth/reset-password", {
      token: "reset_valid",
      password: "NewStrongPassword123!",
    });

    fireEvent.click(screen.getByRole("button", { name: "Se connecter" }));
    expect(screen.getByText("login-page")).toBeInTheDocument();
  });

  it("shows an error when the reset token is rejected", async () => {
    vi.mocked(api.post).mockRejectedValueOnce({ response: { status: 401 } });

    render(
      <MemoryRouter initialEntries={["/reset-password?token=bad-token"]}>
        <ResetPassword />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText("Nouveau mot de passe"), {
      target: { value: "NewStrongPassword123!" },
    });
    fireEvent.change(screen.getByLabelText("Confirmer le mot de passe"), {
      target: { value: "NewStrongPassword123!" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Réinitialiser le mot de passe" }),
    );

    await waitFor(() => {
      expect(screen.getByText("Lien invalide ou expiré.")).toBeInTheDocument();
    });

    expect(
      screen.getByRole("link", { name: "Demander un nouveau lien" }),
    ).toHaveAttribute("href", "/forgot-password");
  });

  it("rejects mismatched password confirmation before calling the API", () => {
    render(
      <MemoryRouter initialEntries={["/reset-password?token=reset_valid"]}>
        <ResetPassword />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText("Nouveau mot de passe"), {
      target: { value: "NewStrongPassword123!" },
    });
    fireEvent.change(screen.getByLabelText("Confirmer le mot de passe"), {
      target: { value: "Mismatch123!" },
    });

    expect(
      screen.getByRole("button", { name: "Réinitialiser le mot de passe" }),
    ).toBeDisabled();
  });
});
