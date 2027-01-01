import {
  act,
  render,
  screen,
  fireEvent,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Agents } from "../pages/Agents";
import { api } from "../api/Axios";
import { config } from "../config";

vi.mock("../api/Axios", () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

const mockSetAuth = vi.fn();
let mockState = {
  user: {
    id: "1",
    name: "Enzo Gaggiotti",
    email: "enzo@aegis.ai",
    role: "owner",
    avatar_url: "",
  },
  accessToken: "fake-jwt",
  setAuth: mockSetAuth,
};

vi.mock("../store/AuthStore", () => ({
  useAuthStore: vi.fn((selector) =>
    selector ? selector(mockState) : mockState,
  ),
}));

describe("Agents Page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.assign(navigator, {
      clipboard: {
        writeText: vi.fn(),
      },
    });
    mockState = {
      user: {
        id: "1",
        name: "Enzo Gaggiotti",
        email: "enzo@aegis.ai",
        role: "owner",
        avatar_url: "",
      },
      accessToken: "fake-jwt",
      setAuth: mockSetAuth,
    };
    vi.mocked(api.get).mockImplementation((url: string) => {
      if (url === "/agents") {
        return Promise.resolve({ data: { agents: [] } });
      }
      return Promise.reject(new Error("Not mocked"));
    });
  });

  it("renders the owner agent section", async () => {
    render(
      <MemoryRouter>
        <Agents />
      </MemoryRouter>,
    );

    expect(screen.getByText("Agents")).toBeInTheDocument();
    expect(screen.getByText("Agents déployés")).toBeInTheDocument();
    expect(
      screen.getByText("Commande de déploiement automatique"),
    ).toBeInTheDocument();
  });

  it("rotates the owner token", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({
      data: { agent_token: "ag_rotated-token" },
    });

    render(
      <MemoryRouter>
        <Agents />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Générer un token" }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith("/companies/me/agent-token/rotate");
      expect(screen.getByText("ag_rotated-token")).toBeInTheDocument();
    });
  });

  it("copies the deployment command and manages the owner token", async () => {
    vi.mocked(api.get).mockResolvedValueOnce({
      data: {
        agents: [
          {
            id: "agent-1",
            workspace_id: "company-1",
            name: "Production Agent",
            status: "RUNNING",
            last_seen: null,
            created_at: "2026-05-26T09:00:00Z",
          },
        ],
      },
    });
    vi.mocked(api.post)
      .mockResolvedValueOnce({ data: { agent_token: "ag_owner-token" } })
      .mockResolvedValueOnce({ data: {} });

    render(
      <MemoryRouter>
        <Agents />
      </MemoryRouter>,
    );

    expect(await screen.findByText("Production Agent")).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: "Générer un token" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Copier la commande/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Révoquer" }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Générer un token" }));
    expect(await screen.findByText("ag_owner-token")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /Copier la commande/i }),
    );
    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
        'curl -fsSL "https://api.aegis-ai.fr/install.sh?token=ag_owner-token" | sudo bash',
      );
    });

    fireEvent.click(screen.getByRole("button", { name: /Copier le token/i }));
    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
        "ag_owner-token",
      );
    });

    fireEvent.click(screen.getByRole("button", { name: "Révoquer" }));
    expect(api.post).toHaveBeenCalledTimes(1);
    fireEvent.click(
      screen.getByRole("button", { name: "Confirmer la révocation" }),
    );
    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith("/companies/me/agent-token/revoke");
      expect(screen.getByText("Token agent révoqué.")).toBeInTheDocument();
    });
  });

  it("shows a generic empty-state label when zero agents are deployed", async () => {
    render(
      <MemoryRouter>
        <Agents />
      </MemoryRouter>,
    );

    expect(await screen.findByText("Aucun agent déployé")).toBeInTheDocument();
    expect(screen.queryByText("Aucun agent actif")).not.toBeInTheDocument();
  });

  it("shows the copy confirmation inside the merged deploy command card", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({
      data: { agent_token: "ag_owner-token" },
    });

    render(
      <MemoryRouter>
        <Agents />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Générer un token" }));
    await screen.findByText("ag_owner-token");

    fireEvent.click(
      screen.getByRole("button", { name: /Copier la commande/i }),
    );

    const message = await screen.findByText(
      "Commande copiée dans le presse-papiers.",
    );
    const deployCard = screen
      .getByText("Commande de déploiement automatique")
      .closest("section");
    expect(deployCard?.contains(message)).toBe(true);
  });

  it("builds the Linux install command from the configured base URL", async () => {
    const original = config.installBaseUrl;
    config.installBaseUrl = "https://api.staging.example.test";
    try {
      vi.mocked(api.post).mockResolvedValueOnce({
        data: { agent_token: "ag_owner-token" },
      });
      render(
        <MemoryRouter>
          <Agents />
        </MemoryRouter>,
      );
      fireEvent.click(screen.getByRole("button", { name: "Générer un token" }));
      await screen.findByText("ag_owner-token");
      fireEvent.click(
        screen.getByRole("button", { name: /Copier la commande/i }),
      );
      await waitFor(() => {
        expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
          'curl -fsSL "https://api.staging.example.test/install.sh?token=ag_owner-token" | sudo bash',
        );
      });
    } finally {
      config.installBaseUrl = original;
    }
  });

  it("defaults the install base URL to the production API", () => {
    expect(config.installBaseUrl).toBe("https://api.aegis-ai.fr");
  });

  it("states that the Linux script requires systemd and only shows it on the Linux tab", () => {
    render(
      <MemoryRouter>
        <Agents />
      </MemoryRouter>,
    );
    expect(
      screen.getByText(/Linux avec systemd uniquement/i),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Docker" }));
    expect(
      screen.queryByText(/Linux avec systemd uniquement/i),
    ).not.toBeInTheDocument();
  });

  it("switches the deploy command between Linux, Docker and Kubernetes", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({
      data: { agent_token: "ag_owner-token" },
    });

    render(
      <MemoryRouter>
        <Agents />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Générer un token" }));
    await screen.findByText("ag_owner-token");

    fireEvent.click(screen.getByRole("tab", { name: "Docker" }));
    fireEvent.click(
      screen.getByRole("button", { name: /Copier la commande/i }),
    );
    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
        expect.stringContaining("docker run"),
      );
    });

    fireEvent.click(screen.getByRole("tab", { name: "Kubernetes" }));
    fireEvent.click(
      screen.getByRole("button", { name: /Copier la commande/i }),
    );
    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
        expect.stringContaining("helm install"),
      );
    });
  });

  it("shows a call-to-action instead of a placeholder token before any token has been generated", async () => {
    render(
      <MemoryRouter>
        <Agents />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("button", { name: "Générer un token" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Aucun token n'a encore été généré/),
    ).toBeInTheDocument();
    expect(screen.queryByText("VOTRE_TOKEN_AGENT")).not.toBeInTheDocument();
  });

  it("shows client agent management to admins", async () => {
    mockState.user.role = "admin";
    vi.mocked(api.get).mockImplementation((url: string) => {
      if (url === "/admin/companies?search=") {
        return Promise.resolve({
          data: [
            {
              id: "company-1",
              name: "Client One",
              owner_email: "owner@client.test",
            },
          ],
        });
      }
      if (url === "/agents?workspace_id=company-1") {
        return Promise.resolve({
          data: {
            agents: [
              {
                id: "agent-1",
                workspace_id: "company-1",
                name: "Production Agent",
                status: "RUNNING",
                last_seen: null,
                created_at: "2026-05-26T09:00:00Z",
              },
            ],
          },
        });
      }
      return Promise.reject(new Error("Not mocked"));
    });

    render(
      <MemoryRouter>
        <Agents />
      </MemoryRouter>,
    );

    expect(
      await screen.findByText("Agents des entreprises clientes"),
    ).toBeInTheDocument();
    expect(await screen.findByText("Production Agent")).toBeInTheDocument();
  });

  it("searches companies and manages a client token as admin", async () => {
    mockState.user.role = "admin";
    vi.mocked(api.get).mockImplementation((url: string) => {
      if (url === "/admin/companies?search=") {
        return Promise.resolve({
          data: [
            {
              id: "company-1",
              name: "Client One",
              owner_email: "owner@client-one.test",
            },
            {
              id: "company-2",
              name: "Client Two",
              owner_email: "owner@client-two.test",
            },
          ],
        });
      }
      if (url === "/admin/companies?search=Client%20Two") {
        return Promise.resolve({
          data: [
            {
              id: "company-2",
              name: "Client Two",
              owner_email: "owner@client-two.test",
            },
          ],
        });
      }
      if (url.startsWith("/agents?workspace_id=")) {
        return Promise.resolve({ data: { agents: [] } });
      }
      return Promise.reject(new Error("Not mocked"));
    });
    vi.mocked(api.post)
      .mockResolvedValueOnce({ data: { agent_token: "ag_client-token" } })
      .mockResolvedValueOnce({ data: {} });

    render(
      <MemoryRouter>
        <Agents />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole("button", { name: /Client Two/i }));
    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith("/agents?workspace_id=company-2");
    });

    fireEvent.change(
      screen.getByLabelText("Rechercher une entreprise cliente"),
      { target: { value: "Client Two" } },
    );
    fireEvent.click(screen.getByRole("button", { name: "Rechercher" }));
    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith(
        "/admin/companies?search=Client%20Two",
      );
    });

    fireEvent.click(screen.getByRole("button", { name: "Actualiser" }));
    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith("/agents?workspace_id=company-2");
    });

    fireEvent.click(
      screen.getByRole("button", { name: /Générer un token client/i }),
    );
    expect(await screen.findByText("ag_client-token")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /Copier token client/i }),
    );
    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
        "ag_client-token",
      );
    });

    fireEvent.click(screen.getByRole("button", { name: /Révoquer client/i }));
    expect(api.post).toHaveBeenCalledTimes(1);
    fireEvent.click(
      screen.getByRole("button", { name: "Confirmer la révocation" }),
    );
    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(
        "/admin/companies/company-2/agent-token/revoke",
      );
      expect(
        screen.getByText("Token agent client révoqué."),
      ).toBeInTheDocument();
    });
  });

  it("shows a live countdown and an expired state on the client token card", async () => {
    // shouldAdvanceTime keeps testing-library's findBy*/waitFor polling alive.
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date("2026-12-23T10:00:00Z"));
    vi.mocked(api.get).mockImplementation((url: string) => {
      if (url === "/agents") return Promise.resolve({ data: { agents: [] } });
      if (url.startsWith("/agents?workspace_id="))
        return Promise.resolve({ data: { agents: [] } });
      if (url.startsWith("/admin/companies"))
        return Promise.resolve({ data: [{ id: "c-1", name: "Client Co" }] });
      return Promise.reject(new Error("Not mocked"));
    });
    vi.mocked(api.post).mockResolvedValueOnce({
      data: {
        agent_token: "ag_client-token",
        agent_token_expires_at: "2026-12-23T10:20:00Z",
      },
    });

    mockState.user.role = "admin";
    render(
      <MemoryRouter>
        <Agents />
      </MemoryRouter>,
    );

    // Client Co is auto-selected and shown in several places, so wait on the button.
    fireEvent.click(
      await screen.findByRole("button", { name: "Générer un token client" }),
    );
    await screen.findByText("ag_client-token");

    expect(
      await screen.findByText(/Expire dans (20:00|19:5\d)/),
    ).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(20 * 60 * 1000);
    });
    expect(screen.getByText(/Token expiré/)).toBeInTheDocument();

    vi.useRealTimers();
  });

  it("shows a live countdown and an expired state on the owner's deploy command card", async () => {
    // shouldAdvanceTime keeps testing-library's findBy*/waitFor polling alive.
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date("2026-12-23T10:00:00Z"));
    vi.mocked(api.post).mockResolvedValueOnce({
      data: {
        agent_token: "ag_owner-token",
        agent_token_expires_at: "2026-12-23T10:20:00Z",
      },
    });

    render(
      <MemoryRouter>
        <Agents />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Générer un token" }));
    await screen.findByText("ag_owner-token");

    // The hook fills in the label from an effect, one render after the token
    // appears, so wait for it rather than asserting synchronously.
    expect(
      await screen.findByText(/Expire dans (20:00|19:5\d)/),
    ).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(20 * 60 * 1000);
    });
    expect(screen.getByText(/Token expiré/)).toBeInTheDocument();

    vi.useRealTimers();
  });
});
