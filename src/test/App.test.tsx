import { render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { describe, expect, it, vi, beforeEach } from "vitest";
import App from "../App";
import { useAuthStore } from "../store/AuthStore";

vi.mock("../api/Axios", () => ({
  api: {
    get: vi.fn().mockResolvedValue({ data: { workspaces: [] } }),
    post: vi.fn(),
  },
}));

vi.mock("../pages/Dashboard", () => ({
  Dashboard: () => <div>dashboard-page</div>,
}));
vi.mock("../pages/Vulnerabilities", () => ({
  Vulnerabilities: () => {
    const { state } = useLocation();
    return (
      <div>
        vulnerabilities-page
        {state?.openScanId && <span>open-scan:{state.openScanId}</span>}
      </div>
    );
  },
}));
vi.mock("../pages/Agents", () => ({
  Agents: () => <div>agents-page</div>,
}));
vi.mock("../pages/Settings", () => ({
  Settings: () => <div>settings-page</div>,
}));
vi.mock("../pages/WorkspaceSettings", () => ({
  WorkspaceSettings: () => <div>workspace-settings-page</div>,
}));
vi.mock("../pages/Billing", () => ({
  Billing: () => <div>billing-page</div>,
}));
vi.mock("../pages/Login", () => ({
  Login: () => <div>login-page</div>,
}));
vi.mock("../pages/ForgotPassword", () => ({
  ForgotPassword: () => <div>forgot-password-page</div>,
}));
vi.mock("../pages/ResetPassword", () => ({
  ResetPassword: () => <div>reset-password-page</div>,
}));
vi.mock("../pages/SetupPassword", () => ({
  SetupPassword: () => <div>setup-password-page</div>,
}));
vi.mock("../pages/Register", () => ({
  Register: () => <div>register-page</div>,
}));
vi.mock("../pages/AcceptWorkspaceInvitation", () => ({
  AcceptWorkspaceInvitation: () => <div>accept-invitation-page</div>,
}));

// Mock AuthHydrator to be a transparent passthrough
vi.mock("../components/auth/AuthHydrator", () => ({
  AuthHydrator: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
}));

describe("App routes", () => {
  beforeEach(() => {
    useAuthStore.getState().clearAuth();
    useAuthStore.getState().setHydrating(false);
  });

  it("should redirect to login when unauthenticated", async () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>,
    );
    expect(await screen.findByText("login-page")).toBeInTheDocument();
  });

  it.each([
    ["/", "dashboard-page"],
    ["/vulnerabilities", "vulnerabilities-page"],
    ["/agents", "agents-page"],
    ["/billing", "billing-page"],
    ["/settings", "settings-page"],
    ["/workspace-invitation", "accept-invitation-page"],
  ])("renders %s when authenticated", async (entry, expectedText) => {
    // Set authenticated state
    useAuthStore.getState().setAuth("fake-token", {
      id: "1",
      name: "Test User",
      email: "test@aegis.ai",
      role: "admin",
    } as any);

    render(
      <MemoryRouter initialEntries={[entry]}>
        <App />
      </MemoryRouter>,
    );

    expect(await screen.findByText(expectedText)).toBeInTheDocument();
  });

  it("opens the requested scan from /monitoring/:scanId", async () => {
    useAuthStore.getState().setAuth("fake-token", {
      id: "1",
      name: "Test User",
      email: "test@aegis.ai",
      role: "admin",
    } as any);

    render(
      <MemoryRouter initialEntries={["/monitoring/scan-1"]}>
        <App />
      </MemoryRouter>,
    );

    expect(await screen.findByText("vulnerabilities-page")).toBeInTheDocument();
    expect(screen.getByText("open-scan:scan-1")).toBeInTheDocument();
  });

  it("allows billing_aegis users to open billing", async () => {
    useAuthStore.getState().setAuth("fake-token", {
      id: "1",
      name: "Billing User",
      email: "billing@aegis.ai",
      role: "billing_aegis",
    } as any);

    render(
      <MemoryRouter initialEntries={["/billing"]}>
        <App />
      </MemoryRouter>,
    );

    expect(await screen.findByText("billing-page")).toBeInTheDocument();
  });

  it("allows owners to open the workspace page", async () => {
    useAuthStore.getState().setAuth("fake-token", {
      id: "1",
      name: "Owner User",
      email: "owner@aegis.ai",
      role: "owner",
    } as any);

    render(
      <MemoryRouter initialEntries={["/workspace"]}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByText("workspace-settings-page"),
    ).toBeInTheDocument();
  });

  it("redirects the legacy /company-settings URL to /workspace", async () => {
    useAuthStore.getState().setAuth("fake-token", {
      id: "1",
      name: "Owner User",
      email: "owner@aegis.ai",
      role: "owner",
    } as any);

    render(
      <MemoryRouter initialEntries={["/company-settings"]}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByText("workspace-settings-page"),
    ).toBeInTheDocument();
  });

  it("renders forgot-password as a public route", async () => {
    render(
      <MemoryRouter initialEntries={["/forgot-password"]}>
        <App />
      </MemoryRouter>,
    );
    expect(await screen.findByText("forgot-password-page")).toBeInTheDocument();
  });

  it("renders reset-password as a public route", async () => {
    render(
      <MemoryRouter initialEntries={["/reset-password?token=abc"]}>
        <App />
      </MemoryRouter>,
    );
    expect(await screen.findByText("reset-password-page")).toBeInTheDocument();
  });

  it("renders setup-password as a public route", async () => {
    render(
      <MemoryRouter initialEntries={["/setup-password?token=aegis_inv_valid"]}>
        <App />
      </MemoryRouter>,
    );

    expect(await screen.findByText("setup-password-page")).toBeInTheDocument();
  });

  it("renders register as a public route", async () => {
    render(
      <MemoryRouter initialEntries={["/register"]}>
        <App />
      </MemoryRouter>,
    );

    expect(await screen.findByText("register-page")).toBeInTheDocument();
  });
});
