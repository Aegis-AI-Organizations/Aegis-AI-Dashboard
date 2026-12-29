import React, { useEffect, useId, useState } from "react";
import { AlertCircle } from "lucide-react";
import { css } from "styled-system/css";
import { api } from "../../api/Axios";
import { Button, Dialog, Field, Note, PasswordInput } from "../ui/kit";

export interface ResetMemberTarget {
  user_id: string;
  email: string;
}

interface ResetMemberSecurityDialogProps {
  member: ResetMemberTarget | null;
  onClose: () => void;
  onDone: (member: ResetMemberTarget) => void;
}

const errorMessage = (err: any): string => {
  switch (err?.response?.status) {
    case 401:
      return err?.response?.data?.error === "invalid_password"
        ? "Mot de passe incorrect"
        : "Session expirée, réessayez";
    case 403:
      return "Seul le propriétaire peut réinitialiser la sécurité d'un membre.";
    case 404:
    case 409:
      return "Ce compte ne peut pas être réinitialisé";
    case 429:
      return "Trop de tentatives, réessayez plus tard";
    default:
      return "Impossible de réinitialiser la sécurité de ce membre.";
  }
};

export const ResetMemberSecurityDialog: React.FC<
  ResetMemberSecurityDialogProps
> = ({ member, onClose, onDone }) => {
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const id = useId();

  // Never keep the owner's password around once the dialog is closed.
  useEffect(() => {
    if (!member) {
      setPassword("");
      setShow(false);
      setError(null);
    }
  }, [member]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!member || !password || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      // `_retry` stops the 401 interceptor from refreshing the session and
      // replaying the request: a wrong password must neither count twice
      // against the throttle nor sign the owner out.
      await api.post(
        `/workspaces/me/members/${encodeURIComponent(
          member.user_id,
        )}/reset-security`,
        { password },
        { _retry: true } as object,
      );
      setPassword("");
      onDone(member);
    } catch (err) {
      setError(errorMessage(err));
      if ((err as any)?.response?.status === 401) {
        const code = (err as any)?.response?.data?.error;
        if (code !== "invalid_password") setPassword("");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={!!member}
      onClose={onClose}
      title="Réinitialiser la sécurité"
      description={
        member
          ? `Le compte ${member.email} perdra sa double authentification (2FA) et sera déconnecté de partout. Confirmez avec votre mot de passe.`
          : undefined
      }
      footer={
        <>
          <Button onClick={onClose}>Annuler</Button>
          <Button
            type="submit"
            form={`${id}-form`}
            variant="primary"
            loading={submitting}
            disabled={!password}
          >
            Réinitialiser
          </Button>
        </>
      }
    >
      <form
        id={`${id}-form`}
        onSubmit={handleSubmit}
        className={css({ display: "grid", gap: "4" })}
      >
        {member && (
          <p style={{ overflowWrap: "anywhere" }}>
            <strong>{member.email}</strong>
          </p>
        )}
        <Field label="Mot de passe" htmlFor={`${id}-password`}>
          <PasswordInput
            id={`${id}-password`}
            data-autofocus=""
            placeholder="Votre mot de passe"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            show={show}
            onToggleShow={() => setShow((v) => !v)}
          />
        </Field>
        {error && (
          <Note tone="danger" icon={AlertCircle}>
            {error}
          </Note>
        )}
      </form>
    </Dialog>
  );
};
