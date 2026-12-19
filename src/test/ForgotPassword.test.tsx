import {
  render,
  screen,
  fireEvent,
  waitFor,
  act,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { ForgotPassword } from "../pages/ForgotPassword";
import { api } from "../api/Axios";

vi.mock("../api/Axios", () => ({
  api: { post: vi.fn() },
}));

describe("ForgotPassword", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders an email field and submit button", () => {
    render(
      <MemoryRouter>
        <ForgotPassword />
      </MemoryRouter>,
    );
    expect(screen.getByLabelText("Adresse e-mail")).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "Envoyer le lien de réinitialisation",
      }),
    ).toBeInTheDocument();
  });

  it("shows the same generic confirmation when the email exists", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({
      data: { message: "Si ce compte existe, un email a été envoyé." },
    });

    render(
      <MemoryRouter>
        <ForgotPassword />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText("Adresse e-mail"), {
      target: { value: "owner@acme.test" },
    });
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", {
          name: "Envoyer le lien de réinitialisation",
        }),
      );
    });

    await waitFor(() => {
      expect(
        screen.getByText(
          "Si un compte existe avec cette adresse, un email de réinitialisation a été envoyé.",
        ),
      ).toBeInTheDocument();
    });
    expect(api.post).toHaveBeenCalledWith("/auth/forgot-password", {
      email: "owner@acme.test",
    });
  });

  it("shows the exact same generic confirmation when the request fails", async () => {
    vi.mocked(api.post).mockRejectedValueOnce(new Error("Network Error"));

    render(
      <MemoryRouter>
        <ForgotPassword />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText("Adresse e-mail"), {
      target: { value: "unknown@acme.test" },
    });
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", {
          name: "Envoyer le lien de réinitialisation",
        }),
      );
    });

    await waitFor(() => {
      expect(
        screen.getByText(
          "Si un compte existe avec cette adresse, un email de réinitialisation a été envoyé.",
        ),
      ).toBeInTheDocument();
    });
  });

  it("has a link back to the login page", () => {
    render(
      <MemoryRouter>
        <ForgotPassword />
      </MemoryRouter>,
    );
    expect(screen.getByText("Retour à la connexion")).toHaveAttribute(
      "href",
      "/login",
    );
  });
});
