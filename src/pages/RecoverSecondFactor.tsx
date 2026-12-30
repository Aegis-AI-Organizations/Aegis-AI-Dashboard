import React, { useState } from "react";
import { Link } from "react-router-dom";
import { AuthShell } from "../components/AuthShell";
import { Button, Field, Input, Note } from "../components/ui/kit";
import { api } from "../api/Axios";
import { css } from "styled-system/css";

const backLink = css({
  fontSize: "sm",
  color: "fg2",
  textDecoration: "underline",
  textUnderlineOffset: "3px",
});

export const RecoverSecondFactor: React.FC = () => {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [failed, setFailed] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setFailed(false);
    try {
      await api.post("/auth/recovery/request", { email });
      setSubmitted(true);
    } catch {
      // Never reveal anything about the account: generic retry text only.
      setFailed(true);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthShell
      title="Second facteur perdu"
      description="Saisissez l'adresse e-mail de votre compte pour demander la réinitialisation de votre second facteur."
    >
      {submitted ? (
        <div className={css({ display: "grid", gap: "7" })}>
          <Note tone="info">
            Si un compte éligible existe avec cette adresse, un e-mail vient
            d'être envoyé. Pour votre sécurité, la réinitialisation ne sera
            possible qu'après un délai de 72 heures.
          </Note>
          <Link to="/login" className={backLink}>
            Retour à la connexion
          </Link>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className={css({ display: "grid", gap: "4" })}
        >
          {failed && (
            <Note tone="danger">
              Une erreur est survenue. Veuillez réessayer dans quelques
              instants.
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
          <Button type="submit" variant="primary" block loading={isLoading}>
            Demander la réinitialisation
          </Button>
          <Link to="/login" className={backLink}>
            Retour à la connexion
          </Link>
        </form>
      )}
    </AuthShell>
  );
};
