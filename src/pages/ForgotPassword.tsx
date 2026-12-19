import React, { useState } from "react";
import { Link } from "react-router-dom";
import { AuthShell } from "../components/AuthShell";
import { Button, Field, Input, Note } from "../components/ui/kit";
import { api } from "../api/Axios";
import { css } from "styled-system/css";

export const ForgotPassword: React.FC = () => {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await api.post("/auth/forgot-password", { email });
    } catch {
      // Intentionally ignored: the confirmation message never changes.
    } finally {
      setIsLoading(false);
      setSubmitted(true);
    }
  };

  return (
    <AuthShell
      title="Mot de passe oublié"
      description="Saisissez votre adresse e-mail pour recevoir un lien de réinitialisation."
    >
      {submitted ? (
        <div className={css({ display: "grid", gap: "4" })}>
          <Note tone="info">
            Si un compte existe avec cette adresse, un email de réinitialisation a
            été envoyé.
          </Note>
          <Link
            to="/login"
            className={css({
              textAlign: "center",
              fontSize: "sm",
              color: "fg2",
              textDecoration: "underline",
              textUnderlineOffset: "3px",
            })}
          >
            Retour à la connexion
          </Link>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className={css({ display: "grid", gap: "4" })}
        >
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
          <Button type="submit" variant="primary" block loading={isLoading}>
            Envoyer le lien de réinitialisation
          </Button>
          <Link
            to="/login"
            className={css({
              mt: "2",
              textAlign: "center",
              fontSize: "sm",
              color: "fg2",
              textDecoration: "underline",
              textUnderlineOffset: "3px",
            })}
          >
            Retour à la connexion
          </Link>
        </form>
      )}
    </AuthShell>
  );
};
