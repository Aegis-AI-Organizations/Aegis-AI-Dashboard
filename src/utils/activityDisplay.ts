const ACTIVITY_LABELS: Record<string, string> = {
  "login.success": "Connexion réussie",
  "login.failed": "Échec de connexion",
  "login.totp_failed": "Code d'authentification incorrect",
  "login.passkey_success": "Connexion avec une clé d'accès",
  "login.passkey_failed": "Échec de connexion avec une clé d'accès",
  "login.recovery_code_used": "Connexion avec un code de secours",
  "totp.enabled": "Authentification à deux facteurs activée",
  "totp.disabled": "Authentification à deux facteurs désactivée",
  "totp.recovery_regenerated": "Codes de secours régénérés",
  "passkey.registered": "Clé d'accès ajoutée",
  "passkey.deleted": "Clé d'accès supprimée",
  "password.changed": "Mot de passe modifié",
  "password.reset_by_email": "Mot de passe réinitialisé par email",
  "security.recovery_requested": "Récupération de la sécurité demandée",
  "security.recovery_cancelled": "Récupération de la sécurité annulée",
  "security.recovery_completed": "Récupération de la sécurité terminée",
  "session.reuse_detected": "Réutilisation d'une session détectée",
};

const FAILURE_ACTIONS = new Set([
  "login.failed",
  "login.totp_failed",
  "login.passkey_failed",
]);

/** French label for an account activity action; `actorIsMe` only matters for owner resets. */
export const activityLabel = (action: string, actorIsMe: boolean): string => {
  if (action === "security.reset_by_owner") {
    return actorIsMe
      ? "Vous avez réinitialisé la sécurité d'un membre"
      : "Votre sécurité a été réinitialisée par un administrateur";
  }
  if (ACTIVITY_LABELS[action]) return ACTIVITY_LABELS[action];
  const words = action.replace(/[._]/g, " ").trim();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : "Activité";
};

/** True for failed-login actions, shown with a warning marker. */
export const isFailureAction = (action: string): boolean =>
  FAILURE_ACTIONS.has(action);
