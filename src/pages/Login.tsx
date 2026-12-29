import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { AlertCircle } from "lucide-react";
import { AuthShell } from "../components/AuthShell";
import {
  Button,
  Field,
  Input,
  Note,
  PasswordInput,
} from "../components/ui/kit";
import { useAuthStore } from "../store/AuthStore";
import { api } from "../api/Axios";
import { css } from "styled-system/css";

export const Login: React.FC = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Held in component state only for the code step, never persisted.
  const [mfaToken, setMfaToken] = useState<string | null>(null);
  const [totpCode, setTotpCode] = useState("");
  const [useRecovery, setUseRecovery] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const setAuth = useAuthStore((s) => s.setAuth);

  const fromLocation = location.state?.from;
  const from = fromLocation
    ? `${fromLocation.pathname}${fromLocation.search || ""}`
    : "/";

  const completeLogin = async (data: any) => {
    let userProfile = data.user;
    if (!userProfile) {
      const meResponse = await api.get("/auth/me", {
        headers: { Authorization: `Bearer ${data.access_token}` },
      });
      userProfile = meResponse.data;
    }

    setAuth(data.access_token, userProfile);
    navigate(from, { replace: true });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const { data } = await api.post("/auth/login", { email, password });
      if (data.requires_totp) {
        setMfaToken(data.mfa_token);
        setPassword("");
        return;
      }
      await completeLogin(data);
    } catch (err: any) {
      if (err.response?.status === 401) {
        setError("Identifiants incorrects. Veuillez réessayer.");
      } else {
        setError("Une erreur est survenue lors de la connexion.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleTotpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const { data } = await api.post("/auth/login/totp", {
        mfa_token: mfaToken,
        code: totpCode,
      });
      await completeLogin(data);
    } catch (err: any) {
      const status = err.response?.status;
      if (status === 401) {
        setError("Code incorrect. Veuillez réessayer.");
        setTotpCode("");
      } else if (status === 429) {
        setError("Trop de tentatives. Veuillez réessayer plus tard.");
      } else {
        setError("Une erreur est survenue lors de la connexion.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthShell
      title="Accédez à votre console"
      description={
        mfaToken
          ? useRecovery
            ? "Saisissez l'un de vos codes de récupération."
            : "Saisissez le code à 6 chiffres de votre application d'authentification."
          : "Connectez-vous avec l'adresse e-mail de votre compte Aegis AI."
      }
      footer={
        <p>
          Difficulté d'accès ? Contactez votre administrateur ou{" "}
          <a
            href="mailto:contact@aegis-ai.fr"
            className={css({
              color: "fg2",
              textDecoration: "underline",
              textUnderlineOffset: "3px",
              _hover: { color: "fg" },
            })}
          >
            contact@aegis-ai.fr
          </a>
          .
        </p>
      }
    >
      {mfaToken ? (
        <form
          onSubmit={handleTotpSubmit}
          className={css({ display: "grid", gap: "4" })}
        >
          {error && (
            <Note tone="danger" icon={AlertCircle}>
              {error}
            </Note>
          )}
          <Field
            label={useRecovery ? "Code de récupération" : "Code à 6 chiffres"}
            htmlFor="totp-code"
          >
            {useRecovery ? (
              <Input
                id="totp-code"
                type="text"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                autoFocus
                required
                placeholder="XXXXX-XXXXX"
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
              />
            ) : (
              <Input
                id="totp-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus
                required
                maxLength={6}
                placeholder="123456"
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ""))}
              />
            )}
          </Field>
          <Button
            type="submit"
            variant="primary"
            block
            loading={isLoading}
            disabled={useRecovery ? !totpCode.trim() : totpCode.length !== 6}
          >
            Valider
          </Button>
          <Button
            type="button"
            variant="ghost"
            block
            onClick={() => {
              setUseRecovery((v) => !v);
              setTotpCode("");
              setError(null);
            }}
          >
            {useRecovery
              ? "Utiliser un code d'authentification"
              : "Utiliser un code de récupération"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            block
            onClick={() => {
              setMfaToken(null);
              setUseRecovery(false);
              setTotpCode("");
              setError(null);
            }}
          >
            Retour
          </Button>
        </form>
      ) : (
        <form
          onSubmit={handleSubmit}
          className={css({ display: "grid", gap: "4" })}
        >
          {error && (
            <Note tone="danger" icon={AlertCircle}>
              {error}
            </Note>
          )}
          <Field label="Adresse e-mail" htmlFor="email">
            <Input
              id="email"
              type="email"
              required
              autoComplete="email"
              placeholder="vous@entreprise.fr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
          <Field label="Mot de passe" htmlFor="password">
            <PasswordInput
              id="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              show={showPassword}
              onToggleShow={() => setShowPassword(!showPassword)}
            />
          </Field>
          <p
            className={css({
              fontSize: "sm",
            })}
          >
            <Link
              to="/forgot-password"
              className={css({
                color: "fg2",
                textDecoration: "underline",
                textUnderlineOffset: "3px",
              })}
            >
              Mot de passe oublié ?
            </Link>
          </p>
          <Button
            type="submit"
            variant="primary"
            block
            loading={isLoading}
            className={css({ mt: "1" })}
          >
            {isLoading ? "Connexion en cours..." : "Se connecter"}
          </Button>
          <p
            className={css({
              mt: "2",
              fontSize: "sm",
              color: "fg2",
            })}
          >
            Pas encore de compte ?{" "}
            <Link
              to="/register"
              state={fromLocation ? { from: fromLocation } : undefined}
              className={css({
                color: "fg",
                fontWeight: "semibold",
                textDecoration: "underline",
                textUnderlineOffset: "3px",
              })}
            >
              Créer un compte
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
};
