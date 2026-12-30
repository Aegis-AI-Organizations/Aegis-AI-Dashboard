import React, { useState } from "react";
import { AlertTriangle } from "lucide-react";
import { css } from "styled-system/css";
import { api } from "../../api/Axios";
import { useAuthStore } from "../../store/AuthStore";
import { Button, Note } from "../ui/kit";

/** Shown while a second-factor recovery request is waiting on this account. */
export const PendingRecoveryBanner: React.FC = () => {
  const { user, accessToken, setAuth } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cancelled, setCancelled] = useState(false);

  const pendingAt = user?.pending_security_recovery_at;
  if (!user || !pendingAt || cancelled) return null;

  const date = new Date(pendingAt);
  const when = Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" });

  const cancel = async () => {
    setIsLoading(true);
    setError(null);
    try {
      await api.post("/auth/recovery/cancel-mine");
      setCancelled(true);
      if (accessToken) {
        setAuth(accessToken, {
          ...user,
          pending_security_recovery_at: undefined,
        });
      }
    } catch {
      setError("Impossible d'annuler la récupération. Veuillez réessayer.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Note tone="warn" icon={AlertTriangle}>
      <div className={css({ display: "grid", gap: "3" })}>
        <p>
          Une récupération de votre second facteur a été demandée
          {when ? ` et sera disponible le ${when}` : ""}. Si vous n'êtes pas à
          l'origine de cette demande, annulez-la et changez votre mot de passe.
        </p>
        {error && <p role="alert">{error}</p>}
        <div>
          <Button
            type="button"
            variant="secondary"
            loading={isLoading}
            onClick={cancel}
          >
            Annuler la récupération
          </Button>
        </div>
      </div>
    </Note>
  );
};
