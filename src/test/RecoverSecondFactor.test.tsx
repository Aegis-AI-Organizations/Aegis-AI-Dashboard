import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RecoverSecondFactor } from "../pages/RecoverSecondFactor";
import { RecoverSecondFactorFinish } from "../pages/RecoverSecondFactorFinish";
import { api } from "../api/Axios";

vi.mock("../api/Axios", () => ({
  api: { get: vi.fn(), post: vi.fn() },
}));

const TOKEN = "aegis_rec_AbCdEf0123456789";

const renderFinish = (url = `/recover-2fa/finish?token=${TOKEN}`) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route
          path="/recover-2fa/finish"
          element={<RecoverSecondFactorFinish />}
        />
        <Route path="/login" element={<div>login-page</div>} />
      </Routes>
    </MemoryRouter>,
  );

const status = (s: string, extra = {}) =>
  vi.mocked(api.get).mockResolvedValueOnce({
    data: {
      status: s,
      executable_at: "2027-01-02T10:00:00Z",
      expires_at: "2027-01-06T10:00:00Z",
      ...extra,
    },
  });

describe("RecoverSecondFactor", () => {
  beforeEach(() => vi.clearAllMocks());

  const submit = async () => {
    render(
      <MemoryRouter>
        <RecoverSecondFactor />
      </MemoryRouter>,
    );
    fireEvent.change(screen.getByLabelText("Adresse e-mail"), {
      target: { value: "a@b.fr" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Demander/ }));
  };

  it("posts the email and shows the neutral message", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({ data: {} });
    await submit();
    await screen.findByText(/Si un compte éligible existe/);
    expect(api.post).toHaveBeenCalledWith("/auth/recovery/request", {
      email: "a@b.fr",
    });
  });

  it("shows a generic retry message on network error", async () => {
    vi.mocked(api.post).mockRejectedValueOnce(new Error("network"));
    await submit();
    await screen.findByText(/Veuillez réessayer dans quelques instants/);
    expect(screen.queryByText(/Si un compte éligible existe/)).toBeNull();
  });
});

describe("RecoverSecondFactorFinish", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows a terminal error without calling the API when the token is missing", () => {
    renderFinish("/recover-2fa/finish");
    expect(
      screen.getByText(/Lien de récupération invalide/),
    ).toBeInTheDocument();
    expect(api.get).not.toHaveBeenCalled();
  });

  it("shows a terminal error when the token is garbled", () => {
    renderFinish("/recover-2fa/finish?token=%E0%A4%A%20bad token");
    expect(
      screen.getByText(/Lien de récupération invalide/),
    ).toBeInTheDocument();
    expect(api.get).not.toHaveBeenCalled();
  });

  it("shows the availability date and a cancel button when pending", async () => {
    status("pending");
    renderFinish();
    await screen.findByText(/Disponible le/);
    expect(api.get).toHaveBeenCalledWith("/auth/recovery/status", {
      params: { token: TOKEN },
    });
    expect(screen.getByRole("button", { name: "Annuler" })).toBeInTheDocument();
  });

  it("shows the password form when ready, button disabled while empty", async () => {
    status("ready");
    renderFinish();
    const btn = await screen.findByRole("button", {
      name: "Réinitialiser mon second facteur",
    });
    expect(btn).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Mot de passe"), {
      target: { value: "pw" },
    });
    expect(btn).toBeEnabled();
    expect(screen.getByRole("button", { name: "Annuler" })).toBeInTheDocument();
  });

  const completeWith = async (err?: unknown) => {
    status("ready");
    renderFinish();
    await screen.findByLabelText("Mot de passe");
    fireEvent.change(screen.getByLabelText("Mot de passe"), {
      target: { value: "pw" },
    });
    if (err) vi.mocked(api.post).mockRejectedValueOnce(err);
    else vi.mocked(api.post).mockResolvedValueOnce({ data: {} });
    fireEvent.click(
      screen.getByRole("button", { name: "Réinitialiser mon second facteur" }),
    );
  };

  it("shows Mot de passe incorrect on 401 invalid_password", async () => {
    await completeWith({
      response: { status: 401, data: { error: "invalid_password" } },
    });
    await screen.findByText("Mot de passe incorrect.");
    expect(api.post).toHaveBeenCalledWith("/auth/recovery/complete", {
      token: TOKEN,
      password: "pw",
    });
  });

  it("shows too many attempts on 429", async () => {
    await completeWith({ response: { status: 429, data: {} } });
    await screen.findByText(/Trop de tentatives/);
  });

  it("shows a confirmation and a login link on success", async () => {
    await completeWith();
    await screen.findByText(/second facteur a été réinitialisé/);
    expect(screen.getByRole("link", { name: "Se connecter" })).toHaveAttribute(
      "href",
      "/login",
    );
  });

  it.each([
    ["cancelled", /a été annulée/],
    ["expired", /a expiré/],
    ["completed", /déjà été utilisée/],
  ])("shows a terminal message for %s", async (s, re) => {
    status(s);
    renderFinish();
    await screen.findByText(re);
    expect(screen.queryByLabelText("Mot de passe")).toBeNull();
  });

  it("shows invalid link on 404", async () => {
    vi.mocked(api.get).mockRejectedValueOnce({ response: { status: 404 } });
    renderFinish();
    await screen.findByText(/Lien de récupération invalide/);
  });

  it("cancels the request", async () => {
    status("pending");
    renderFinish();
    fireEvent.click(await screen.findByRole("button", { name: "Annuler" }));
    vi.mocked(api.post).mockResolvedValueOnce({ data: {} });
    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith("/auth/recovery/cancel", {
        token: TOKEN,
      }),
    );
    await screen.findByText(/a été annulée/);
  });
});
