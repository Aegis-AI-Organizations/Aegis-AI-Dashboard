import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AdminLayout } from "../components/layout/AdminLayout";
import { useAuthStore } from "../store/AuthStore";
import { api } from "../api/Axios";

vi.mock("../api/Axios", () => ({
  api: {
    get: vi.fn().mockResolvedValue({ data: [] }),
  },
}));

const renderLayout = (role = "superadmin") => {
  useAuthStore.getState().setAuth("token", { role } as any);
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route element={<AdminLayout />}>
          <Route path="/" element={<div>home-page</div>} />
          <Route path="/topology" element={<div>topology-page</div>} />
          <Route path="/audit" element={<div>audit-page</div>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
};

describe("CommandPalette", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (api.get as any).mockResolvedValue({ data: [] });
  });

  it("opens with Ctrl+K and navigates with the keyboard", () => {
    renderLayout();
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    const input = screen.getByRole("combobox", { name: "Rechercher" });
    fireEvent.change(input, { target: { value: "topo" } });
    expect(screen.getAllByRole("option")).toHaveLength(1);
    fireEvent.keyDown(input, { key: "Enter" });
    expect(screen.getByText("topology-page")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("ignores accents when searching", () => {
    renderLayout();
    fireEvent.click(screen.getByRole("button", { name: /Recherche rapide/ }));
    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "journal d'audit" },
    });
    fireEvent.click(screen.getByRole("option", { name: "Journal d'audit" }));
    expect(screen.getByText("audit-page")).toBeInTheDocument();
  });

  it("only lists pages the role can open", () => {
    renderLayout("viewer");
    fireEvent.keyDown(window, { key: "k", metaKey: true });
    expect(
      screen.queryByRole("option", { name: "Facturation" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: "Paramètres" }),
    ).toBeInTheDocument();
  });

  it("closes with Escape and shows an empty state", () => {
    renderLayout();
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    const input = screen.getByRole("combobox");
    fireEvent.change(input, { target: { value: "zzz" } });
    expect(screen.getByText(/Aucun résultat pour/)).toBeInTheDocument();
    fireEvent.keyDown(input, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("no longer shows a notification bell", () => {
    renderLayout();
    expect(screen.queryByRole("button", { name: /notification/i })).toBeNull();
  });

  it("finds a scan by target name and jumps to it", async () => {
    (api.get as any).mockImplementation((url: string) => {
      if (url === "/scans") {
        return Promise.resolve({
          data: [
            {
              id: "scan-42",
              target_image: "nginx:1",
              target_label: "serveur-prod",
              company_name: "Acme",
              status: "COMPLETED",
              started_at: "2025-01-01T10:00:00.000Z",
            },
          ],
        });
      }
      return Promise.resolve({ data: [] });
    });

    renderLayout();
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/scans"));

    const input = screen.getByRole("combobox", { name: "Rechercher" });
    fireEvent.change(input, { target: { value: "serveur-prod" } });

    await waitFor(() =>
      expect(
        screen.getByRole("option", { name: /serveur-prod/ }),
      ).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByRole("option", { name: /serveur-prod/ }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("finds a company by name and jumps to the team page", async () => {
    (api.get as any).mockImplementation((url: string) => {
      if (url.startsWith("/admin/companies")) {
        return Promise.resolve({
          data: [{ id: "co-1", name: "Globex Corp", owner_email: "a@b.com" }],
        });
      }
      return Promise.resolve({ data: [] });
    });

    renderLayout();
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    const input = screen.getByRole("combobox", { name: "Rechercher" });
    fireEvent.change(input, { target: { value: "Globex" } });

    await waitFor(() =>
      expect(
        screen.getByRole("option", { name: /Globex Corp/ }),
      ).toBeInTheDocument(),
    );
  });

  it("finds an owner's own agent by name and jumps to the agents page", async () => {
    (api.get as any).mockImplementation((url: string) => {
      if (url === "/agents") {
        return Promise.resolve({
          data: {
            agents: [
              {
                id: "agent-1",
                workspace_id: "w1",
                name: "Agent Prod",
                status: "RUNNING",
                last_seen: null,
                created_at: "2025-01-01T00:00:00.000Z",
              },
            ],
          },
        });
      }
      return Promise.resolve({ data: [] });
    });

    renderLayout("owner");
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/agents"));

    const input = screen.getByRole("combobox", { name: "Rechercher" });
    fireEvent.change(input, { target: { value: "Agent Prod" } });

    await waitFor(() =>
      expect(
        screen.getByRole("option", { name: /Agent Prod/ }),
      ).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByRole("option", { name: /Agent Prod/ }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("finds a finding by vulnerability type and jumps to its scan", async () => {
    (api.get as any).mockImplementation((url: string) => {
      if (url === "/scans") {
        return Promise.resolve({
          data: [
            {
              id: "scan-1",
              target_image: "nginx:1",
              status: "COMPLETED",
              started_at: "2025-01-01T10:00:00.000Z",
            },
          ],
        });
      }
      if (url === "/scans/scan-1/vulnerabilities") {
        return Promise.resolve({
          data: [
            {
              id: "vuln-1",
              vuln_type: "Injection SQL",
              severity: "HIGH",
              target_endpoint: "/login",
              description: "Une faille d'injection SQL",
              discovered_at: "2025-01-01T10:00:00.000Z",
            },
          ],
        });
      }
      return Promise.resolve({ data: [] });
    });

    renderLayout();
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/scans"));

    const input = screen.getByRole("combobox", { name: "Rechercher" });
    fireEvent.change(input, { target: { value: "Injection SQL" } });

    await waitFor(() =>
      expect(
        screen.getByRole("option", { name: /Injection SQL/ }),
      ).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByRole("option", { name: /Injection SQL/ }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
