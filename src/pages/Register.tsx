import React, { useMemo, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { AlertCircle } from "lucide-react";
import { AuthShell } from "../components/AuthShell";
import {
  Button,
  Dot,
  Field,
  Input,
  Note,
  PasswordInput,
  text,
} from "../components/ui/kit";
import { useAuthStore } from "../store/AuthStore";
import { api } from "../api/Axios";
import { getPasswordError } from "../utils/validation";
import { css } from "styled-system/css";

export const Register: React.FC = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const navigate = useNavigate();
  const location = useLocation();
  const setAuth = useAuthStore((s) => s.setAuth);

  // Preserves the invitation/redirect target when a user who landed here
  // from a protected link (e.g. a workspace invitation) registers instead
  // of logging in, mirroring Login's own "from" handling.
  const fromLocation = location.state?.from;
  const from = fromLocation
    ? `${fromLocation.pathname}${fromLocation.search || ""}`
    : null;

  const passwordError = useMemo(() => getPasswordError(password), [password]);

  const passwordRules = [
    { label: "12+ symb.", valid: password.length >= 12 },
    { label: "Majuscule", valid: /[A-Z]/.test(password) },
    { label: "Chiffre", valid: /[0-9]/.test(password) },
    { label: "Spécial", valid: /[!@#$%^&*(),.?":{}|<>]/.test(password) },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (passwordError) {
      setError(passwordError);
      return;
    }

    setIsLoading(true);
    try {
      const { data } = await api.post("/auth/register", {
        name,
        email,
        password,
      });
      const meResponse = await api.get("/auth/me", {
        headers: { Authorization: `Bearer ${data.access_token}` },
      });

      setAuth(data.access_token, meResponse.data);
      if (from) {
        navigate(from, { replace: true });
      } else {
        navigate("/", { replace: true, state: { justRegistered: true } });
      }
    } catch (err: any) {
      if (err.response?.status === 409) {
        setError("Cet email est déjà utilisé.");
      } else if (err.response?.status === 400) {
        setError(err.response?.data?.error || "Informations invalides.");
      } else {
        setError("Une erreur est survenue lors de l'inscription.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthShell
      title="Créez votre espace"
      description="Un compte Aegis AI vous donne votre propre espace de travail, prêt à l'emploi."
      footer={
        <p>
          Déjà un compte ?{" "}
          <Link
            to="/login"
            className={css({
              color: "fg",
              fontWeight: "semibold",
              textDecoration: "underline",
              textUnderlineOffset: "3px",
            })}
          >
            Se connecter
          </Link>
        </p>
      }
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
        <Field label="Nom" htmlFor="name">
          <Input
            id="name"
            type="text"
            required
            autoComplete="name"
            placeholder="Ada Lovelace"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <Field label="Email" htmlFor="email">
          <Input
            id="email"
            type="email"
            required
            autoComplete="email"
            placeholder="ada@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <Field label="Mot de passe" htmlFor="password">
          <PasswordInput
            id="password"
            required
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            show={showPassword}
            onToggleShow={() => setShowPassword(!showPassword)}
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
        <Button
          type="submit"
          variant="primary"
          block
          loading={isLoading}
          className={css({ mt: "1" })}
        >
          {isLoading ? "Création en cours..." : "Créer mon compte"}
        </Button>
      </form>
    </AuthShell>
  );
};
