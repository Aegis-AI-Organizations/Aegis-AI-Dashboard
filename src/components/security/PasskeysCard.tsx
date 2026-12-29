import React, { useCallback, useEffect, useState } from "react";
import { AlertCircle, KeyRound, Trash2 } from "lucide-react";
import { browserSupportsWebAuthn } from "@simplewebauthn/browser";
import { css } from "styled-system/css";
import { api } from "../../api/Axios";
import { useAuthStore } from "../../store/AuthStore";
import { usePasskeys, type Passkey } from "../../hooks/usePasskeys";
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  Dialog,
  Field,
  Input,
  Note,
  PasswordInput,
  text,
} from "../ui/kit";
import { PasswordPromptModal } from "../ui/PasswordPromptModal";
import { RecoveryCodesPanel } from "./RecoveryCodesPanel";

const formatDate = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("fr-FR", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : null;

export const PasskeysCard: React.FC = () => {
  const { user, accessToken, setAuth } = useAuthStore();
  const { list, register, remove, isLoading, error } = usePasskeys();
  const [passkeys, setPasskeys] = useState<Passkey[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [toDelete, setToDelete] = useState<Passkey | null>(null);
  const supported = browserSupportsWebAuthn();

  const refresh = useCallback(async () => {
    try {
      setPasskeys(await list());
    } catch {
      // The hook exposes the message through `error`.
    } finally {
      setLoaded(true);
    }
  }, [list]);

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Recovery codes can appear or disappear with passkeys: re-read the profile.
  const syncProfile = async () => {
    try {
      const { data } = await api.get("/auth/me");
      if (accessToken && data) setAuth(accessToken, { ...user, ...data });
    } catch {
      // Best effort: the list itself is already up to date.
    }
  };

  const closeAdd = () => {
    setIsAddOpen(false);
    setName("");
    setPassword("");
    setShowPassword(false);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const issued = await register(name.trim(), password);
      closeAdd();
      if (issued.length > 0) setCodes(issued);
      await refresh();
      await syncProfile();
    } catch {
      // The hook exposes the message through `error`.
    }
  };

  const handleDelete = async (pwd: string) => {
    if (!toDelete) return;
    const target = toDelete;
    setToDelete(null);
    try {
      await remove(target.id, pwd);
      await refresh();
      await syncProfile();
    } catch {
      // The hook exposes the message through `error`.
    }
  };

  return (
    <Card className={css({ maxW: "720px" })}>
      <CardHeader
        title="Passkeys"
        sub="Connectez-vous avec Touch ID, Windows Hello ou une clé de sécurité, sans mot de passe ou en second facteur."
      />
      <CardBody className={css({ display: "grid", gap: "4" })}>
        {codes && (
          <RecoveryCodesPanel codes={codes} onDone={() => setCodes(null)} />
        )}
        {!isAddOpen && error && (
          <Note tone="danger" icon={AlertCircle}>
            {error}
          </Note>
        )}
        {!supported && (
          <Note tone="warn">
            Ce navigateur ne prend pas en charge les passkeys.
          </Note>
        )}
        {loaded && passkeys.length === 0 ? (
          <p className={text.muted}>Aucune passkey enregistrée.</p>
        ) : (
          <ul
            aria-label="Passkeys enregistrées"
            className={css({
              display: "grid",
              gap: "2",
              listStyle: "none",
              m: "0",
              p: "0",
            })}
          >
            {passkeys.map((p) => (
              <li
                key={p.id}
                className={css({
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "3",
                })}
              >
                <span
                  className={css({
                    display: "flex",
                    alignItems: "center",
                    gap: "2",
                    minW: "0",
                  })}
                >
                  <KeyRound size={16} aria-hidden />
                  <span className={css({ overflowWrap: "anywhere" })}>
                    {p.name}
                  </span>
                  {formatDate(p.created_at) && (
                    <span className={text.muted}>
                      · ajoutée le {formatDate(p.created_at)}
                    </span>
                  )}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  aria-label={`Supprimer la passkey ${p.name}`}
                  onClick={() => setToDelete(p)}
                >
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
        )}
        {supported && (
          <div>
            <Button
              type="button"
              variant="primary"
              loading={isLoading}
              onClick={() => setIsAddOpen(true)}
            >
              Ajouter une passkey
            </Button>
          </div>
        )}
      </CardBody>

      <Dialog
        open={isAddOpen}
        onClose={closeAdd}
        title="Ajouter une passkey"
        description="Donnez un nom à cet appareil et confirmez avec votre mot de passe."
      >
        <form
          onSubmit={handleAdd}
          className={css({ display: "grid", gap: "4" })}
        >
          <Field label="Nom de la passkey" htmlFor="passkeyName">
            <Input
              id="passkeyName"
              type="text"
              required
              maxLength={64}
              placeholder="MacBook, YubiKey…"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          <Field label="Mot de passe" htmlFor="passkeyAddPassword">
            <PasswordInput
              id="passkeyAddPassword"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              show={showPassword}
              onToggleShow={() => setShowPassword((v) => !v)}
            />
          </Field>
          {error && (
            <Note tone="danger" icon={AlertCircle}>
              {error}
            </Note>
          )}
          <div className={css({ display: "grid", gap: "2" })}>
            <Button
              type="submit"
              variant="primary"
              block
              loading={isLoading}
              disabled={!name.trim() || !password}
            >
              Continuer
            </Button>
            <Button type="button" variant="ghost" block onClick={closeAdd}>
              Annuler
            </Button>
          </div>
        </form>
      </Dialog>

      <PasswordPromptModal
        isOpen={!!toDelete}
        onClose={() => setToDelete(null)}
        onSubmit={handleDelete}
        title="Supprimer la passkey"
        message={`Confirmez avec votre mot de passe pour supprimer « ${
          toDelete?.name ?? ""
        } ».`}
        submitText="Supprimer"
      />
    </Card>
  );
};
