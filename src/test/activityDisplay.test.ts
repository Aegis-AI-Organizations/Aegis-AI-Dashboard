import { describe, it, expect, vi } from "vitest";
import { activityLabel, isFailureAction } from "../utils/activityDisplay";
import { getMyActivity } from "../api/Activity";
import { api } from "../api/Axios";

vi.mock("../api/Axios", () => ({ api: { get: vi.fn() } }));

describe("activityLabel", () => {
  it.each([
    ["login.success", "Connexion réussie"],
    ["login.failed", "Échec de connexion"],
    ["login.totp_failed", "Code d'authentification incorrect"],
    ["login.passkey_success", "Connexion avec une clé d'accès"],
    ["login.passkey_failed", "Échec de connexion avec une clé d'accès"],
    ["login.recovery_code_used", "Connexion avec un code de secours"],
    ["totp.enabled", "Authentification à deux facteurs activée"],
    ["totp.disabled", "Authentification à deux facteurs désactivée"],
    ["totp.recovery_regenerated", "Codes de secours régénérés"],
    ["passkey.registered", "Clé d'accès ajoutée"],
    ["passkey.deleted", "Clé d'accès supprimée"],
    ["password.changed", "Mot de passe modifié"],
    ["password.reset_by_email", "Mot de passe réinitialisé par email"],
    ["security.recovery_requested", "Récupération de la sécurité demandée"],
    ["security.recovery_cancelled", "Récupération de la sécurité annulée"],
    ["security.recovery_completed", "Récupération de la sécurité terminée"],
    ["session.reuse_detected", "Réutilisation d'une session détectée"],
  ])("labels %s", (action, label) => {
    expect(activityLabel(action, false)).toBe(label);
  });

  it("uses two wordings for owner resets", () => {
    expect(activityLabel("security.reset_by_owner", true)).toBe(
      "Vous avez réinitialisé la sécurité d'un membre",
    );
    expect(activityLabel("security.reset_by_owner", false)).toBe(
      "Votre sécurité a été réinitialisée par un administrateur",
    );
  });

  it("falls back to a readable label", () => {
    expect(activityLabel("login.some_new_thing", false)).toBe(
      "Login some new thing",
    );
    expect(activityLabel("", false)).toBe("Activité");
  });
});

describe("isFailureAction", () => {
  it("flags the failed-login actions only", () => {
    for (const a of [
      "login.failed",
      "login.totp_failed",
      "login.passkey_failed",
    ])
      expect(isFailureAction(a)).toBe(true);
    expect(isFailureAction("login.success")).toBe(false);
    expect(isFailureAction("totp.disabled")).toBe(false);
  });
});

describe("getMyActivity", () => {
  it("calls the endpoint and defaults omitted fields", async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: { entries: [{ id: "1", action: "login.success", timestamp: "t" }] },
    });
    const page = await getMyActivity(20, 40);
    expect(api.get).toHaveBeenCalledWith("/auth/activity", {
      params: { limit: 20, offset: 40 },
    });
    expect(page).toEqual({
      entries: [
        {
          id: "1",
          action: "login.success",
          ip_address: "",
          timestamp: "t",
          actor_is_me: false,
        },
      ],
      total: 0,
    });
  });
});
