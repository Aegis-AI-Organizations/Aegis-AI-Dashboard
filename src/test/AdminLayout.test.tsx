import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { AdminLayout } from "../components/layout/AdminLayout";
import { useAuthStore } from "../store/AuthStore";

vi.mock("../hooks/useNotifications", () => ({
  useNotifications: () => ({
    notifications: [],
    unreadCount: 0,
    markRead: vi.fn(),
    markAllRead: vi.fn(),
    refresh: vi.fn(),
    error: false,
  }),
}));

describe("AdminLayout", () => {
  it("renders shell navigation and nested content", () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route element={<AdminLayout />}>
            <Route path="/" element={<div>nested-dashboard</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getAllByText("Tableau de bord")[0]).toBeInTheDocument();
    expect(screen.getByText("nested-dashboard")).toBeInTheDocument();

    const aside = screen.getByRole("complementary");
    fireEvent.mouseEnter(aside);
    expect(screen.getAllByText("Tableau de bord")[0]).toBeInTheDocument();
  });

  it("mounts a single notification bell in the header", () => {
    render(
      <MemoryRouter>
        <AdminLayout />
      </MemoryRouter>,
    );
    expect(
      screen.getAllByRole("button", { name: "Notifications" }),
    ).toHaveLength(1);
  });

  it("handles image error in Sidebar", () => {
    render(
      <MemoryRouter>
        <AdminLayout />
      </MemoryRouter>,
    );

    const aside = screen.getByRole("complementary");
    const logo = within(aside).getByAltText("Aegis AI Logo");
    fireEvent.error(logo);
    expect(logo).toHaveAttribute("src", "/logo.png");
  });

  it("performs logout from the sidebar user menu", async () => {
    useAuthStore
      .getState()
      .setAuth("token", { role: "owner", name: "Ada Lovelace" } as any);

    render(
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route element={<AdminLayout />}>
            <Route path="/" element={<div>Dashboard</div>} />
          </Route>
          <Route path="/login" element={<div>LoginPage</div>} />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: /Ada Lovelace/ }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Déconnexion" }));

    expect(screen.getByText("Se déconnecter")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Se déconnecter"));

    expect(screen.getByText("LoginPage")).toBeInTheDocument();
  });

  it("shows the recovery codes banner only for 2FA users without codes", () => {
    const renderLayout = () =>
      render(
        <MemoryRouter>
          <AdminLayout />
        </MemoryRouter>,
      );
    const base = {
      id: "1",
      email: "a@b.c",
      name: "A",
      workspace_id: "w",
      role: "admin",
    } as const;
    useAuthStore.setState({ user: { ...base, totp_enabled: true } });
    const { unmount } = renderLayout();
    expect(
      screen.getByText(/pas de codes de récupération/),
    ).toBeInTheDocument();
    unmount();
    useAuthStore.setState({
      user: { ...base, totp_enabled: true, recovery_codes_generated: true },
    });
    const second = renderLayout();
    expect(
      screen.queryByText(/pas de codes de récupération/),
    ).not.toBeInTheDocument();
    second.unmount();
    useAuthStore.setState({ user: { ...base, totp_enabled: false } });
    renderLayout();
    expect(
      screen.queryByText(/pas de codes de récupération/),
    ).not.toBeInTheDocument();
  });
});
