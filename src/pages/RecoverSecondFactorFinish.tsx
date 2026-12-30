import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AlertCircle } from "lucide-react";
import { AuthShell } from "../components/AuthShell";
import { Button, Field, Note, PasswordInput } from "../components/ui/kit";
import { api } from "../api/Axios";
import { css } from "styled-system/css";

type View =
  | "loading"
  | "invalid"
  | "retry"
  | "pending"
  | "ready"
  | "cancelled"
  | "expired"
  | "completed"
  | "done";

// Opaque URL-safe token; anything else is treated as a broken link.
const TOKEN_RE = /^[A-Za-z0-9_-]{8,200}$/;

const linkStyle = css({
  fontSize: "sm",
  color: "fg2",
  textDecoration: "underline",
  textUnderlineOffset: "3px",
});

const formatDate = (iso: string | undefined) => {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" });
};

const getStatus = (err: unknown) =>
  (err as { response?: { status?: number } })?.response?.status;

export const RecoverSecondFactorFinish: React.FC = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const tokenOk = TOKEN_RE.test(token);

  const [view, setView] = useState<View>(tokenOk ? "loading" : "invalid");
  const [executableAt, setExecutableAt] = useState<string | undefined>();
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!tokenOk) return;
    let alive = true;
    api
      .get("/auth/recovery/status", { params: { token } })
      .then(({ data }) => {
        if (!alive) return;
        setExecutableAt(data?.executable_at);
        const s = data?.status;
        setView(
          s === "pending" ||
            s === "ready" ||
            s === "cancelled" ||
            s === "expired" ||
            s === "completed"
            ? s
            : "invalid",
        );
      })
      .catch((err) => {
        if (!alive) return;
        setView(getStatus(err) === 404 ? "invalid" : "retry");
      });
    return () => {
      alive = false;
    };
  }, [token, tokenOk]);

  const handleCancel = async () => {
    setIsLoading(true);
    setError(null);
    try {
      await api.post("/auth/recovery/cancel", { token });
      setView("cancelled");
    } catch {
      setError("Impossible d'annuler pour le moment. Veuillez réessayer.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return;
    setIsLoading(true);
    setError(null);
    try {
      await api.post("/auth/recovery/complete", { token, password });
      setPassword("");
      setView("done");
    } catch (err: any) {
      const status = getStatus(err);
      if (status === 401 && err.response?.data?.error === "invalid_password") {
        setError("Mot de passe incorrect.");
        setPassword("");
      } else if (status === 429) {
        setError(
          "Trop de tentatives. Cette demande est temporairement bloquée.",
        );
      } else if (status === 404) {
        setView("invalid");
      } else if (status === 409) {
        setView("pending");
      } else {
        setError("Une erreur est survenue. Veuillez réessayer.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const cancelButton = (
    <Button
      type="button"
      variant="ghost"
      block
      disabled={isLoading}
      onClick={handleCancel}
    >
      Annuler
    </Button>
  );

  const terminal = (title: string, message: string, tone: "info" | "warn") => (
    <AuthShell title={title} description="">
      <div className={css({ display: "grid", gap: "7" })}>
        <Note tone={tone}>{message}</Note>
        <Link to="/login" className={linkStyle}>
          Retour à la connexion
        </Link>
      </div>
    </AuthShell>
  );

  switch (view) {
    case "loading":
      return (
        <AuthShell title="Récupération du second facteur" description="">
          <p aria-live="polite">Chargement…</p>
        </AuthShell>
      );
    case "invalid":
      return terminal(
        "Lien invalide",
        "Lien de récupération invalide ou incomplet.",
        "warn",
      );
    case "retry":
      return terminal(
        "Erreur",
        "Impossible de vérifier cette demande pour le moment. Veuillez réessayer plus tard.",
        "warn",
      );
    case "cancelled":
      return terminal(
        "Demande annulée",
        "La demande de récupération a été annulée. Votre second facteur est inchangé.",
        "info",
      );
    case "expired":
      return terminal(
        "Demande expirée",
        "La demande de récupération a expiré. Vous pouvez en faire une nouvelle depuis la page de connexion.",
        "warn",
      );
    case "completed":
      return terminal(
        "Demande déjà utilisée",
        "Cette demande de récupération a déjà été utilisée.",
        "info",
      );
    case "done":
      return (
        <AuthShell
          title="Second facteur réinitialisé"
          description="Vous pouvez maintenant vous connecter avec votre mot de passe."
        >
          <div className={css({ display: "grid", gap: "7" })}>
            <Note tone="success">
              Votre second facteur a été réinitialisé. Toutes vos sessions ont
              été déconnectées.
            </Note>
            <Link to="/login" className={linkStyle}>
              Se connecter
            </Link>
          </div>
        </AuthShell>
      );
    case "pending":
      return (
        <AuthShell
          title="Récupération en attente"
          description="Par sécurité, la réinitialisation n'est pas immédiate."
        >
          <div className={css({ display: "grid", gap: "4" })}>
            {error && (
              <Note tone="danger" icon={AlertCircle}>
                {error}
              </Note>
            )}
            <Note tone="info">
              Disponible le {formatDate(executableAt)}. Si vous n'êtes pas à
              l'origine de cette demande, annulez-la.
            </Note>
            {cancelButton}
          </div>
        </AuthShell>
      );
    case "ready":
      return (
        <AuthShell
          title="Réinitialiser votre second facteur"
          description="Confirmez votre mot de passe pour désactiver votre second facteur actuel."
        >
          <form
            onSubmit={handleComplete}
            className={css({ display: "grid", gap: "4" })}
          >
            {error && (
              <Note tone="danger" icon={AlertCircle}>
                {error}
              </Note>
            )}
            <Field label="Mot de passe" htmlFor="password">
              <PasswordInput
                id="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                show={showPassword}
                onToggleShow={() => setShowPassword((v) => !v)}
              />
            </Field>
            <Button
              type="submit"
              variant="primary"
              block
              loading={isLoading}
              disabled={!password}
            >
              Réinitialiser mon second facteur
            </Button>
            {cancelButton}
          </form>
        </AuthShell>
      );
  }
};
