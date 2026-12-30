import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { AccountActivity } from "../components/AccountActivity";
import { getMyActivity } from "../api/Activity";
import type { ActivityEntry } from "../types/auth";

vi.mock("../api/Activity", () => ({ getMyActivity: vi.fn() }));

const entry = (over: Partial<ActivityEntry>): ActivityEntry => ({
  id: "1",
  action: "login.success",
  ip_address: "ipv4:192.168.1.10:54558",
  timestamp: "2026-12-30T10:15:00Z",
  actor_is_me: false,
  ...over,
});

describe("AccountActivity", () => {
  beforeEach(() => vi.clearAllMocks());

  it("renders entries with label, date and IP", async () => {
    vi.mocked(getMyActivity).mockResolvedValue({
      entries: [entry({})],
      total: 1,
    });
    render(<AccountActivity />);
    expect(await screen.findByText("Connexion réussie")).toBeInTheDocument();
    expect(screen.getByText(/192\.168\.1\.10/)).toBeInTheDocument();
    expect(screen.getByText(/30 déc\.? 2026/)).toBeInTheDocument();
    expect(getMyActivity).toHaveBeenCalledWith(20, 0);
    expect(screen.queryByText("Voir plus")).not.toBeInTheDocument();
  });

  it("marks failure rows with a warning", async () => {
    vi.mocked(getMyActivity).mockResolvedValue({
      entries: [
        entry({ id: "1", action: "login.failed" }),
        entry({ id: "2", action: "login.success" }),
      ],
      total: 2,
    });
    render(<AccountActivity />);
    await screen.findByText("Échec de connexion");
    expect(screen.getAllByLabelText("Avertissement")).toHaveLength(1);
  });

  it("shows an empty message", async () => {
    vi.mocked(getMyActivity).mockResolvedValue({ entries: [], total: 0 });
    render(<AccountActivity />);
    expect(
      await screen.findByText("Aucune activité récente."),
    ).toBeInTheDocument();
  });

  it("renders an unknown action and a missing IP", async () => {
    vi.mocked(getMyActivity).mockResolvedValue({
      entries: [entry({ action: "login.weird_thing", ip_address: "" })],
      total: 1,
    });
    render(<AccountActivity />);
    expect(await screen.findByText("Login weird thing")).toBeInTheDocument();
    expect(screen.getByText(/—/)).toBeInTheDocument();
  });

  it("loads the next page and hides the button when done", async () => {
    vi.mocked(getMyActivity)
      .mockResolvedValueOnce({
        entries: Array.from({ length: 20 }, (_, i) =>
          entry({ id: `a${i}`, action: "login.success" }),
        ),
        total: 21,
      })
      .mockResolvedValueOnce({
        entries: [entry({ id: "b0", action: "password.changed" })],
        total: 21,
      });
    render(<AccountActivity />);
    fireEvent.click(await screen.findByText("Voir plus"));
    expect(await screen.findByText("Mot de passe modifié")).toBeInTheDocument();
    expect(getMyActivity).toHaveBeenLastCalledWith(20, 20);
    await waitFor(() =>
      expect(screen.queryByText("Voir plus")).not.toBeInTheDocument(),
    );
    expect(screen.getAllByText("Connexion réussie")).toHaveLength(20);
  });

  it("shows an error banner when the API fails", async () => {
    vi.mocked(getMyActivity).mockRejectedValue(new Error("boom"));
    render(<AccountActivity />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Impossible de charger l'activité du compte.",
    );
  });
});
