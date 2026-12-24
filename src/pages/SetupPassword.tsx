import React, { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AlertCircle, Clock, Copy, KeyRound } from "lucide-react";
import { useExpiringToken } from "../hooks/useExpiringToken";
import { AuthShell } from "../components/AuthShell";
import {
  Button,
  CodeBlock,
  Dot,
  Field,
  Note,
  PasswordInput,
  text,
} from "../components/ui/kit";
import { api } from "../api/Axios";
import { useAuthStore } from "../store/AuthStore";
import { getPasswordError } from "../utils/validation";
import { css } from "styled-system/css";

export const SetupPassword: React.FC = () => {
  const [searchParams] = useSearchParams();
  const invitationToken = searchParams.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [agentToken, setAgentToken] = useState<string | null>(null);
  const [agentTokenExpiresAt, setAgentTokenExpiresAt] = useState<string | null>(
    null,
  );
  const [copied, setCopied] = useState(false);
  const { isExpired, remainingLabel } = useExpiringToken(agentTokenExpiresAt);

  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);

  const passwordError = useMemo(() => getPasswordError(password), [password]);
  const passwordRules = [
    { label: "8+ symb.", valid: password.length >= 8 },
    { label: "Majuscule", valid: /[A-Z]/.test(password) },
    { label: "Chiffre", valid: /[0-9]/.test(password) },
    { label: "Spécial", valid: /[!@#$%^&*(),.?":{}|<>]/.test(password) },
  ];
  const canSubmit = Boolean(
    invitationToken &&
      password &&
      confirmPassword &&
      !passwordError &&
      password === confirmPassword,
  );

  const copyAgentToken = async () => {
    if (!agentToken) return;
    await navigator.clipboard.writeText(agentToken);
    setCopied(true);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!invitationToken) {
      setError("Lien d'activation invalide ou incomplet.");
      return;
    }
    if (passwordError) {
      setError(passwordError);
      return;
    }
    if (password !== confirmPassword) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }

    setIsLoading(true);
    try {
      const { data } = await api.post("/auth/setup-password", {
        token: invitationToken,
        password,
      });
      const meResponse = await api.get("/auth/me", {
        headers: { Authorization: `Bearer ${data.access_token}` },
      });

      setAuth(data.access_token, meResponse.data);
      if (data.agent_token) {
        setAgentToken(data.agent_token);
        setAgentTokenExpiresAt(data.agent_token_expires_at ?? null);
        return;
      }

      navigate("/", { replace: true });
    } catch (err: any) {
      if (err.response?.status === 401) {
        setError("Le lien d'activation est invalide ou a expiré.");
      } else if (err.response?.status === 400) {
        setError(err.response?.data?.error || "Mot de passe invalide.");
      } else {
        setError("Impossible d'activer le compte pour le moment.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (agentToken) {
    return (
      <AuthShell
        title="Compte activé"
        description="Conservez votre token agent avant de continuer."
      >
        <div className={css({ display: "grid", gap: "4" })}>
          <Note tone="warn" icon={KeyRound}>
            Ce token agent ne sera affiché qu'une seule fois et reste valable 20
            minutes.
          </Note>
          {isExpired ? (
            <Note tone="warn" icon={AlertCircle}>
              Token expiré, générez-en un nouveau depuis la page Agents.
            </Note>
          ) : remainingLabel !== null ? (
            <Note tone="warn" icon={Clock}>
              Expire dans {remainingLabel}
            </Note>
          ) : null}
          <CodeBlock>{agentToken}</CodeBlock>
          <Button block onClick={copyAgentToken}>
            <Copy />
            {copied ? "Token copié" : "Copier le token"}
          </Button>
          <Button
            block
            variant="primary"
            onClick={() => navigate("/", { replace: true })}
          >
            Accéder au tableau de bord
          </Button>
        </div>
      </AuthShell>
    );
  }

  const toggleShow = () => setShowPassword((v) => !v);

  return (
    <AuthShell
      title="Activez votre compte"
      description="Définissez votre mot de passe pour votre première connexion."
    >
      <form
        onSubmit={handleSubmit}
        className={css({ display: "grid", gap: "4" })}
      >
        {error && (
          <Note tone="danger" icon={AlertCircle}>
            {error}
          </Note>
        )}
        {!invitationToken && (
          <Note tone="warn" icon={KeyRound}>
            Token d'invitation manquant dans l'URL.
          </Note>
        )}
        <Field
          label="Nouveau mot de passe"
          htmlFor="password"
          error={password && passwordError}
        >
          <PasswordInput
            id="password"
            required
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            show={showPassword}
            onToggleShow={toggleShow}
          />
        </Field>
        <div className={css({ display: "grid", gap: "2" })}>
          <h3 className={text.help}>Exigences de sécurité</h3>
          <ul
            className={css({
              display: "flex",
              flexWrap: "wrap",
              gap: "8px 20px",
              listStyle: "none",
              m: "0",
              p: "0",
            })}
          >
            {passwordRules.map((rule) => (
              <li
                key={rule.label}
                className={css({
                  display: "flex",
                  alignItems: "center",
                  gap: "2",
                  fontSize: "xs",
                })}
              >
                <Dot tone={rule.valid ? "success" : "off"} />
                <span
                  className={
                    rule.valid
                      ? css({ color: "successInk" })
                      : css({ color: "muted" })
                  }
                >
                  {rule.label}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <Field
          label="Confirmer le mot de passe"
          htmlFor="confirm-password"
          error={
            confirmPassword &&
            password !== confirmPassword &&
            "Les mots de passe ne correspondent pas."
          }
        >
          <PasswordInput
            id="confirm-password"
            required
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            show={showPassword}
            onToggleShow={toggleShow}
          />
        </Field>
        <Button
          type="submit"
          variant="primary"
          block
          loading={isLoading}
          disabled={!canSubmit}
        >
          Activer mon compte
        </Button>
      </form>
    </AuthShell>
  );
};
