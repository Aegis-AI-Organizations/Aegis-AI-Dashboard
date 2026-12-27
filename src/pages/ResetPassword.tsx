import React, { useMemo, useState } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { AlertCircle, KeyRound } from "lucide-react";
import { AuthShell } from "../components/AuthShell";
import {
  Button,
  Dot,
  Field,
  Note,
  PasswordInput,
  text,
} from "../components/ui/kit";
import { api } from "../api/Axios";
import { getPasswordError } from "../utils/validation";
import { css } from "styled-system/css";

export const ResetPassword: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const resetToken = searchParams.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const passwordError = useMemo(() => getPasswordError(password), [password]);
  const passwordRules = [
    { label: "8+ symb.", valid: password.length >= 8 },
    { label: "Majuscule", valid: /[A-Z]/.test(password) },
    { label: "Chiffre", valid: /[0-9]/.test(password) },
    { label: "Spécial", valid: /[!@#$%^&*(),.?":{}|<>]/.test(password) },
  ];
  const canSubmit = Boolean(
    resetToken &&
      password &&
      confirmPassword &&
      !passwordError &&
      password === confirmPassword,
  );

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!resetToken) {
      setError("Lien de réinitialisation invalide ou incomplet.");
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
      await api.post("/auth/reset-password", {
        token: resetToken,
        password,
      });
      setDone(true);
    } catch (err: any) {
      if (err.response?.status === 401) {
        setError("Lien invalide ou expiré.");
      } else if (err.response?.status === 400) {
        setError(err.response?.data?.error || "Mot de passe invalide.");
      } else {
        setError("Impossible de réinitialiser le mot de passe pour le moment.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (done) {
    return (
      <AuthShell
        title="Mot de passe réinitialisé"
        description="Vous pouvez maintenant vous connecter avec votre nouveau mot de passe."
      >
        <div className={css({ display: "grid", gap: "7" })}>
          <Note tone="success">Votre mot de passe a été réinitialisé.</Note>
          <Button
            block
            variant="primary"
            onClick={() => navigate("/login", { replace: true })}
          >
            Se connecter
          </Button>
        </div>
      </AuthShell>
    );
  }

  const toggleShow = () => setShowPassword((v) => !v);

  return (
    <AuthShell
      title="Réinitialisez votre mot de passe"
      description="Choisissez un nouveau mot de passe pour votre compte."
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
        {!resetToken && (
          <Note tone="warn" icon={KeyRound}>
            Lien de réinitialisation invalide ou incomplet.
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
          Réinitialiser le mot de passe
        </Button>
        {(error || !resetToken) && (
          <Link
            to="/forgot-password"
            className={css({
              mt: "2",
              fontSize: "sm",
              color: "fg2",
              textDecoration: "underline",
              textUnderlineOffset: "3px",
            })}
          >
            Demander un nouveau lien
          </Link>
        )}
      </form>
    </AuthShell>
  );
};
