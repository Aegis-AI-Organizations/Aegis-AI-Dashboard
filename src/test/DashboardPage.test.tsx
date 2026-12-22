import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Dashboard } from "../pages/Dashboard";

const navigate = vi.fn();
const useScans = vi.fn();
const useAgentStatus = vi.fn();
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
    mockAuthState = { user: { id: "1", role: "admin" } };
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

    const deploymentLink = screen.getByRole("link", {
      name: /Déployer son premier agent/i,
    });

    expect(screen.getByText("Aucun agent connecté")).toBeInTheDocument();
    expect(deploymentLink).toHaveAttribute(
      "href",
      "https://aegis-ai-organizations.github.io/Aegis-AI-Documentation/docs/Agent/install-infrastructure",
    );
    expect(deploymentLink).toHaveAttribute("target", "_blank");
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
    const setup = (
      role: string,
      totalAgents: number,
      scans: Array<Record<string, unknown>>,
    ) => {
      mockAuthState = { user: { id: "1", role } };
      useAgentStatus.mockReturnValue({
        summary: {
          total_agents: totalAgents,
          active_agents: totalAgents,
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
    const aScan = {
      id: "scan-1",
      temporal_workflow_id: "wf-1",
      target_image: "nginx:latest",
      status: "RUNNING",
      started_at: "2025-01-01T00:00:00.000Z",
    };

    it("shows both unchecked items for an admin with nothing done", () => {
      setup("admin", 0, []);
      expect(screen.getByText("Pour bien démarrer")).toBeInTheDocument();
      expect(screen.getByText("Lancer un premier scan")).toBeInTheDocument();
      expect(screen.getAllByText("Déployer un agent").length).toBeGreaterThan(
        0,
      );
    });

    it("hides the card when everything is done", () => {
      setup("admin", 2, [aScan]);
      expect(screen.queryByText("Pour bien démarrer")).not.toBeInTheDocument();
    });

    it("hides the card for a viewer", () => {
      setup("viewer", 0, []);
      expect(screen.queryByText("Pour bien démarrer")).not.toBeInTheDocument();
    });

    it("shows only the scan item for an operateur with no scans", () => {
      setup("operateur", 1, []);
      expect(screen.getByText("Pour bien démarrer")).toBeInTheDocument();
      expect(screen.getByText("Lancer un premier scan")).toBeInTheDocument();
      expect(screen.queryByText("Déployer un agent")).not.toBeInTheDocument();
    });

    it("starts the tour at the new-scan step from the scan item", () => {
      startOnboardingTour.mockClear();
      setup("operateur", 1, []);
      fireEvent.click(
        screen.getByRole("button", { name: "Voir comment faire" }),
      );
      expect(startOnboardingTour).toHaveBeenCalledWith("operateur", {
        startAt: "new-scan",
      });
    });

    it("shows a hint instead of a button when no agent is connected", () => {
      setup("operateur", 0, []);
      expect(
        screen.getByText("Nécessite un agent connecté"),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Voir comment faire" }),
      ).not.toBeInTheDocument();
    });

    const renderWith = (
      agents: Record<string, unknown>,
      scansState: Record<string, unknown>,
    ) => {
      mockAuthState = { user: { id: "1", role: "admin" } };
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
      ["scans loading", {}, { isLoading: true }],
      ["agents loading", { isLoading: true }, {}],
      ["scans error", {}, { error: new Error("x") }],
      ["agents error", { error: new Error("x") }, {}],
    ])("does not render the checklist while %s", (_n, agents, scansState) => {
      renderWith(agents, scansState);
      expect(screen.queryByText("Pour bien démarrer")).not.toBeInTheDocument();
    });

    it("links the deploy action to the agent install docs", () => {
      setup("admin", 0, []);
      const link = screen.getByRole("link", { name: /^Déployer un agent/ });
      expect(link).toHaveAttribute(
        "href",
        "https://aegis-ai-organizations.github.io/Aegis-AI-Documentation/docs/Agent/install-infrastructure",
      );
    });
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

    it("opens the trailer, clears the state, and chains intro then tour on close", () => {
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

      // The trailer hands off to the intro, not the tour directly.
      const onTrailerClose = openTrailer.mock.calls[0][0];
      onTrailerClose();
      expect(openIntro).toHaveBeenCalledTimes(1);
      expect(startOnboardingTour).not.toHaveBeenCalled();

      // The intro (rendered elsewhere, in AdminLayout) closing in turn runs
      // the callback the trailer handed it. No Escape held here, so no
      // keyup can race the tour: it starts immediately.
      const onIntroClose = openIntro.mock.calls[0][0];
      onIntroClose();
      expect(startOnboardingTour).toHaveBeenCalledTimes(1);
      expect(startOnboardingTour).toHaveBeenCalledWith("admin");
    });

    it("waits for the Escape keyup before starting the tour, exactly once", () => {
      render(
        <MemoryRouter
          initialEntries={[{ pathname: "/", state: { justRegistered: true } }]}
        >
          <Dashboard />
        </MemoryRouter>,
      );

      const onTrailerClose = openTrailer.mock.calls[0][0];
      onTrailerClose();

      vi.useFakeTimers();
      fireEvent.keyDown(window, { key: "Escape" });
      // Escape closed the intro and handed off to the tour; that part
      // isn't itself delayed.
      expect(openIntro).toHaveBeenCalledTimes(1);

      // The intro also closes while the same physical Escape press is
      // still held down.
      const onIntroClose = openIntro.mock.calls[0][0];
      onIntroClose();
      expect(startOnboardingTour).not.toHaveBeenCalled();

      // However long the key is held, no timer starts the tour.
      vi.advanceTimersByTime(500);
      vi.runAllTimers();
      expect(startOnboardingTour).not.toHaveBeenCalled();

      fireEvent.keyUp(window, { key: "Escape" });
      vi.useRealTimers();
      expect(startOnboardingTour).toHaveBeenCalledTimes(1);
      expect(startOnboardingTour).toHaveBeenCalledWith("admin");

      // A later keyup must not start a second tour.
      fireEvent.keyDown(window, { key: "Escape" });
      fireEvent.keyUp(window, { key: "Escape" });
      expect(startOnboardingTour).toHaveBeenCalledTimes(1);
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
