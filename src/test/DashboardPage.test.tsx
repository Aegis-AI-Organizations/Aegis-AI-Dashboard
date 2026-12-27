import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Dashboard } from "../pages/Dashboard";
import {
  dismissOnboardingChecklist,
  hasOnboardingProgress,
  isOnboardingChecklistDismissed,
} from "../lib/onboardingProgress";

vi.mock("../lib/onboardingProgress", () => ({
  hasOnboardingProgress: vi.fn(),
  isOnboardingChecklistDismissed: vi.fn(),
  dismissOnboardingChecklist: vi.fn(),
}));

const navigate = vi.fn();
const useScans = vi.fn();
const useAgentStatus = vi.fn();
const useWorkspaces = vi.fn();
let mockAuthState = { user: { id: "1", role: "admin" } };

vi.mock("react-router-dom", async () => {
  const actual =
    await vi.importActual<typeof import("react-router-dom")>(
      "react-router-dom",
    );
  return {
    ...actual,
    useNavigate: () => navigate,
  };
});

const startOnboardingTour = vi.fn();
vi.mock("../lib/onboardingTour", () => ({
  startOnboardingTour: (...args: unknown[]) => startOnboardingTour(...args),
}));

const openIntro = vi.fn();
const openTrailer = vi.fn();
vi.mock("../store/OnboardingStore", () => ({
  useOnboardingStore: { getState: () => ({ openIntro, openTrailer }) },
}));

vi.mock("../hooks/useScans", () => ({
  useScans: () => useScans(),
}));

vi.mock("../hooks/useAgentStatus", () => ({
  useAgentStatus: () => useAgentStatus(),
}));

vi.mock("../hooks/useWorkspaces", () => ({
  useWorkspaces: () => useWorkspaces(),
}));

vi.mock("../hooks/useScanStream", () => ({
  useScanStream: vi.fn(),
}));

vi.mock("../components/LaunchpadForm", () => ({
  LaunchpadForm: () => <div>launchpad-form</div>,
}));

vi.mock("../store/AuthStore", () => ({
  useAuthStore: vi.fn((selector) =>
    selector ? selector(mockAuthState) : mockAuthState,
  ),
}));

describe("Dashboard page", () => {
  beforeEach(() => {
    vi.mocked(hasOnboardingProgress).mockReset().mockReturnValue(false);
    vi.mocked(isOnboardingChecklistDismissed)
      .mockReset()
      .mockReturnValue(false);
    vi.mocked(dismissOnboardingChecklist).mockReset();
    mockAuthState = { user: { id: "1", role: "admin" } };
    useWorkspaces.mockReturnValue({ workspaces: [], isLoading: false });
    useAgentStatus.mockReturnValue({
      summary: {
        total_agents: 3,
        active_agents: 2,
        inactive_agents: 1,
        last_seen: "2026-05-18T09:00:00.000Z",
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });
  });

  it("renders empty and populated recent scans states", () => {
    useScans.mockReturnValueOnce({
      scans: [],
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });

    const { rerender } = render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>,
    );

    expect(screen.getByText("Aucun scan récent trouvé.")).toBeInTheDocument();
    expect(screen.getByText("État des agents")).toBeInTheDocument();
    expect(screen.getByText("Agents déployés")).toBeInTheDocument();
    expect(screen.getByText("Actifs")).toBeInTheDocument();
    expect(screen.getByText("Inactifs")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument();

    useScans.mockReturnValueOnce({
      scans: [
        {
          id: "scan-1",
          temporal_workflow_id: "wf-1",
          target_image: "nginx:latest",
          status: "RUNNING",
          started_at: "2025-01-01T00:00:00.000Z",
        },
      ],
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });

    rerender(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByText("nginx:latest"));
    expect(navigate).toHaveBeenCalledWith("/vulnerabilities", {
      state: { openScanId: "scan-1" },
    });

    fireEvent.click(screen.getByText(/Voir tout l'historique/i));
    expect(navigate).toHaveBeenCalledWith("/vulnerabilities");
  });

  it("shows the first agent deployment CTA when no agent is deployed", () => {
    useAgentStatus.mockReturnValue({
      summary: {
        total_agents: 0,
        active_agents: 0,
        inactive_agents: 0,
        last_seen: null,
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });
    useScans.mockReturnValue({
      scans: [],
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>,
    );

    expect(screen.getByText("Aucun agent connecté")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /Déployer son premier agent/i }),
    );
    expect(navigate).toHaveBeenCalledWith("/agents");
  });

  it("hides the agent status card entirely for roles that can't manage agents", () => {
    mockAuthState = { user: { id: "1", role: "operateur" } };
    useScans.mockReturnValue({
      scans: [],
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>,
    );

    expect(screen.queryByText("État des agents")).not.toBeInTheDocument();
    expect(screen.queryByText("Aucun agent connecté")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Déployer son premier agent/i }),
    ).not.toBeInTheDocument();
  });

  it("hides the new-analysis card when zero agents are connected", () => {
    useAgentStatus.mockReturnValue({
      summary: {
        total_agents: 0,
        active_agents: 0,
        inactive_agents: 0,
        last_seen: null,
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });
    useScans.mockReturnValue({
      scans: [],
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>,
    );

    expect(screen.queryByText("launchpad-form")).not.toBeInTheDocument();
  });

  it("shows the new-analysis card once at least one agent is connected", () => {
    useAgentStatus.mockReturnValue({
      summary: {
        total_agents: 1,
        active_agents: 1,
        inactive_agents: 0,
        last_seen: "2026-05-18T09:00:00.000Z",
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });
    useScans.mockReturnValue({
      scans: [],
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>,
    );

    expect(screen.getByText("launchpad-form")).toBeInTheDocument();
  });

  it("hides the new-analysis card while agent status is still loading", () => {
    useAgentStatus.mockReturnValue({
      summary: {
        total_agents: 0,
        active_agents: 0,
        inactive_agents: 0,
        last_seen: null,
      },
      isLoading: true,
      error: null,
      refetch: vi.fn(),
    });
    useScans.mockReturnValue({
      scans: [],
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>,
    );

    expect(screen.queryByText("launchpad-form")).not.toBeInTheDocument();
  });

  it("hides the new-analysis card for a role without scan rights, even with agents connected", () => {
    mockAuthState = { user: { id: "1", role: "lecteur" } };
    useAgentStatus.mockReturnValue({
      summary: {
        total_agents: 1,
        active_agents: 1,
        inactive_agents: 0,
        last_seen: "2026-05-18T09:00:00.000Z",
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });
    useScans.mockReturnValue({
      scans: [],
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>,
    );

    expect(screen.queryByText("launchpad-form")).not.toBeInTheDocument();
  });

  describe("getting-started checklist", () => {
    const aScan = {
      id: "scan-1",
      temporal_workflow_id: "wf-1",
      target_image: "nginx:latest",
      status: "RUNNING",
      started_at: "2025-01-01T00:00:00.000Z",
    };

    const setup = (
      role: string,
      totalAgents: number,
      scans: Array<Record<string, unknown>>,
      overrides: { workspaces?: unknown[]; activeAgents?: number } = {},
    ) => {
      mockAuthState = { user: { id: "1", role } };
      useWorkspaces.mockReturnValue({
        workspaces: overrides.workspaces ?? [{ id: "w1" }],
        isLoading: false,
      });
      useAgentStatus.mockReturnValue({
        summary: {
          total_agents: totalAgents,
          active_agents: overrides.activeAgents ?? totalAgents,
          inactive_agents: 0,
          last_seen: null,
        },
        isLoading: false,
        error: null,
        refetch: vi.fn(),
      });
      useScans.mockReturnValue({
        scans,
        isLoading: false,
        error: null,
        refetch: vi.fn(),
      });
      render(
        <MemoryRouter>
          <Dashboard />
        </MemoryRouter>,
      );
    };

    it("hides the card for non-owner roles (they manage client companies, not their own onboarding)", () => {
      setup("admin", 0, []);
      expect(screen.queryByText("Pour bien démarrer")).not.toBeInTheDocument();
    });

    it("hides the card for a viewer", () => {
      setup("viewer", 0, []);
      expect(screen.queryByText("Pour bien démarrer")).not.toBeInTheDocument();
    });

    it("shows all 7 steps for a fresh owner", () => {
      setup("owner", 0, [], { workspaces: [] });
      expect(screen.getByText("Pour bien démarrer")).toBeInTheDocument();
      expect(screen.getByText("0/7 étapes complétées")).toBeInTheDocument();
      expect(
        screen.getByText("Créer ou sélectionner une équipe"),
      ).toBeInTheDocument();
      expect(
        screen.getByText("Récupérer un token d'installation"),
      ).toBeInTheDocument();
      expect(
        screen.getByText("Installer le premier agent"),
      ).toBeInTheDocument();
      expect(
        screen.getByText("Vérifier la connexion de l'agent"),
      ).toBeInTheDocument();
      expect(screen.getByText("Lancer un premier scan")).toBeInTheDocument();
      expect(
        screen.getByText("Consulter une faille détectée"),
      ).toBeInTheDocument();
      expect(screen.getByText("Générer un rapport PDF")).toBeInTheDocument();
    });

    it("marks a step done as soon as its server-tracked condition is met", () => {
      setup("owner", 0, [], { workspaces: [{ id: "w1" }] });
      expect(
        screen.getByText("Créer ou sélectionner une équipe"),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Paramètres de l'entreprise" }),
      ).not.toBeInTheDocument();
      expect(screen.getByText("1/7 étapes complétées")).toBeInTheDocument();
    });

    it("tracks local-only steps (finding viewed, report downloaded) via localStorage", () => {
      vi.mocked(hasOnboardingProgress).mockImplementation(
        (_userId, flag) => flag === "viewedFinding",
      );
      setup("owner", 1, [aScan]);
      expect(
        screen.getByText("Consulter une faille détectée"),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Voir mes scans" }),
      ).toBeInTheDocument();
      expect(screen.getByText("Générer un rapport PDF")).toBeInTheDocument();
      expect(screen.getByText("6/7 étapes complétées")).toBeInTheDocument();
    });

    it("hides the card once every step is done", () => {
      vi.mocked(hasOnboardingProgress).mockReturnValue(true);
      setup("owner", 1, [aScan]);
      expect(screen.queryByText("Pour bien démarrer")).not.toBeInTheDocument();
    });

    it("starts the tour at the new-scan step from the scan item", () => {
      startOnboardingTour.mockClear();
      setup("owner", 1, []);
      fireEvent.click(
        screen.getByRole("button", { name: "Voir comment faire" }),
      );
      expect(startOnboardingTour).toHaveBeenCalledWith("owner", {
        startAt: "new-scan",
      });
    });

    it("dismisses the checklist and remembers the choice", () => {
      setup("owner", 0, [], { workspaces: [] });
      fireEvent.click(screen.getByRole("button", { name: "Masquer" }));
      expect(screen.queryByText("Pour bien démarrer")).not.toBeInTheDocument();
      expect(dismissOnboardingChecklist).toHaveBeenCalledWith("1");
    });

    const renderWith = (
      agents: Record<string, unknown>,
      scansState: Record<string, unknown>,
      workspacesState: Record<string, unknown> = {},
    ) => {
      mockAuthState = { user: { id: "1", role: "owner" } };
      useWorkspaces.mockReturnValue({
        workspaces: [{ id: "w1" }],
        isLoading: false,
        ...workspacesState,
      });
      useAgentStatus.mockReturnValue({
        summary: {
          total_agents: 0,
          active_agents: 0,
          inactive_agents: 0,
          last_seen: null,
        },
        isLoading: false,
        error: null,
        refetch: vi.fn(),
        ...agents,
      });
      useScans.mockReturnValue({
        scans: [],
        isLoading: false,
        error: null,
        refetch: vi.fn(),
        ...scansState,
      });
      render(
        <MemoryRouter>
          <Dashboard />
        </MemoryRouter>,
      );
    };

    it.each([
      ["scans loading", {}, { isLoading: true }, {}],
      ["agents loading", { isLoading: true }, {}, {}],
      ["scans error", {}, { error: new Error("x") }, {}],
      ["agents error", { error: new Error("x") }, {}, {}],
      ["workspaces loading", {}, {}, { isLoading: true }],
    ])(
      "does not render the checklist while %s",
      (_n, agents, scansState, workspacesState) => {
        renderWith(agents, scansState, workspacesState);
        expect(
          screen.queryByText("Pour bien démarrer"),
        ).not.toBeInTheDocument();
      },
    );
  });

  describe("post-registration trailer", () => {
    beforeEach(() => {
      navigate.mockClear();
      startOnboardingTour.mockClear();
      openIntro.mockClear();
      openTrailer.mockClear();
      useScans.mockReturnValue({
        scans: [],
        isLoading: false,
        error: null,
        refetch: vi.fn(),
      });
    });

    it("opens the trailer, clears the state, and hands off to the intro on close", () => {
      render(
        <MemoryRouter
          initialEntries={[{ pathname: "/", state: { justRegistered: true } }]}
        >
          <Dashboard />
        </MemoryRouter>,
      );

      // The trailer itself is rendered elsewhere (OnboardingTrailer, mounted
      // in AdminLayout); Dashboard only asks the store to open it.
      expect(openTrailer).toHaveBeenCalledTimes(1);
      expect(navigate).toHaveBeenCalledTimes(1);
      expect(navigate).toHaveBeenCalledWith(".", { replace: true });
      expect(openIntro).not.toHaveBeenCalled();

      // The trailer hands off to the intro, with nothing chained further:
      // the guided tour is only ever started by the intro's own primary
      // button (see OnboardingIntro.test.tsx), never implicitly from here.
      const onTrailerClose = openTrailer.mock.calls[0][0];
      onTrailerClose();
      expect(openIntro).toHaveBeenCalledTimes(1);
      expect(openIntro).toHaveBeenCalledWith();
      expect(startOnboardingTour).not.toHaveBeenCalled();
    });

    it("never opens the trailer, no intro, and starts no tour without the state", () => {
      render(
        <MemoryRouter>
          <Dashboard />
        </MemoryRouter>,
      );

      expect(openTrailer).not.toHaveBeenCalled();
      expect(navigate).not.toHaveBeenCalledWith(".", { replace: true });
      expect(openIntro).not.toHaveBeenCalled();
      expect(startOnboardingTour).not.toHaveBeenCalled();
    });
  });
});
