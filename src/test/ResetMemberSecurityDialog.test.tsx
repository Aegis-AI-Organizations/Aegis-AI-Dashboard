import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ResetMemberSecurityDialog } from "../components/workspace/ResetMemberSecurityDialog";
import { api } from "../api/Axios";

vi.mock("../api/Axios", () => ({ api: { post: vi.fn() } }));

const member = { user_id: "u-2", email: "member@test.com" };

function setup(onClose = vi.fn(), onDone = vi.fn()) {
  render(
    <ResetMemberSecurityDialog
      member={member}
      onClose={onClose}
      onDone={onDone}
    />,
  );
  return { onClose, onDone };
}

const typePassword = (value: string) =>
  fireEvent.change(screen.getByLabelText("Mot de passe"), {
    target: { value },
  });

const confirm = () =>
  fireEvent.click(screen.getByRole("button", { name: "Réinitialiser" }));

describe("ResetMemberSecurityDialog", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows the member and the effect", () => {
    setup();
    expect(screen.getAllByText(/member@test\.com/).length).toBeGreaterThan(0);
    expect(screen.getByText(/perdra sa double authentification/)).toBeVisible();
    expect(screen.getByText(/déconnecté de partout/)).toBeVisible();
  });

  it("disables confirm until a password is typed", () => {
    setup();
    expect(
      screen.getByRole("button", { name: "Réinitialiser" }),
    ).toBeDisabled();
    typePassword("secret");
    expect(screen.getByRole("button", { name: "Réinitialiser" })).toBeEnabled();
  });

  it("posts the password once and calls onDone on success", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({ data: { success: true } });
    const { onDone } = setup();
    typePassword("secret");
    confirm();
    await waitFor(() => expect(onDone).toHaveBeenCalledWith(member));
    expect(api.post).toHaveBeenCalledTimes(1);
    expect(vi.mocked(api.post).mock.calls[0][0]).toBe(
      "/workspaces/me/members/u-2/reset-security",
    );
    expect(vi.mocked(api.post).mock.calls[0][1]).toEqual({
      password: "secret",
    });
  });

  it.each([
    [429, "Trop de tentatives, réessayez plus tard"],
    [404, "Ce compte ne peut pas être réinitialisé"],
    [409, "Ce compte ne peut pas être réinitialisé"],
  ])("shows the message for HTTP %i and stays open", async (status, text) => {
    vi.mocked(api.post).mockRejectedValueOnce({ response: { status } });
    const { onDone, onClose } = setup();
    typePassword("secret");
    confirm();
    expect(await screen.findByText(text)).toBeInTheDocument();
    expect(onDone).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("shows a wrong password for 401 invalid_password and stays open", async () => {
    vi.mocked(api.post).mockRejectedValueOnce({
      response: { status: 401, data: { error: "invalid_password" } },
    });
    const { onDone, onClose } = setup();
    typePassword("secret");
    confirm();
    expect(
      await screen.findByText("Mot de passe incorrect"),
    ).toBeInTheDocument();
    expect(onDone).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("shows an expired session for any other 401, clears the password and stays open", async () => {
    vi.mocked(api.post).mockRejectedValueOnce({
      response: { status: 401, data: { error: "unauthorized" } },
    });
    const { onDone, onClose } = setup();
    typePassword("secret");
    confirm();
    expect(
      await screen.findByText("Session expirée, réessayez"),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Mot de passe")).toHaveValue("");
    expect(onDone).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("clears the password when closed", () => {
    const { rerender } = render(
      <ResetMemberSecurityDialog
        member={member}
        onClose={vi.fn()}
        onDone={vi.fn()}
      />,
    );
    typePassword("secret");
    rerender(
      <ResetMemberSecurityDialog
        member={null}
        onClose={vi.fn()}
        onDone={vi.fn()}
      />,
    );
    rerender(
      <ResetMemberSecurityDialog
        member={member}
        onClose={vi.fn()}
        onDone={vi.fn()}
      />,
    );
    expect(screen.getByLabelText("Mot de passe")).toHaveValue("");
  });
});
