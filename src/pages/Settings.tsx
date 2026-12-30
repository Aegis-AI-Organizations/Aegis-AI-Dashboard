import React, { useState, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { AlertCircle, Camera, CheckCircle2, Copy, Trash2 } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { css, cx } from "styled-system/css";
import { useAuthStore } from "../store/AuthStore";
import { api } from "../api/Axios";
import { getPasswordError } from "../utils/validation";
import {
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  Dialog,
  Dot,
  Field,
  Input,
  Note,
  Page,
  PageHeader,
  PasswordInput,
  Tabs,
  text,
} from "../components/ui/kit";
import { ProfileCircle } from "../components/ui/ProfileCircle";
import { PasswordPromptModal } from "../components/ui/PasswordPromptModal";
import { RoleBadge } from "../components/ui/RoleBadge";
import { useSessions } from "../hooks/useSessions";
import { useTotp, type TotpEnrollment } from "../hooks/useTotp";
import { RecoveryCodesPanel } from "../components/security/RecoveryCodesPanel";
import { AccountActivity } from "../components/AccountActivity";
import { PasskeysCard } from "../components/security/PasskeysCard";
import { PendingRecoveryBanner } from "../components/security/PendingRecoveryBanner";
import { RecoveryCodesBanner } from "../components/security/RecoveryCodesBanner";

const formatSessionDate = (iso: string) =>
  new Date(iso).toLocaleString("fr-FR", {
    dateStyle: "short",
    timeStyle: "short",
  });

type SettingsTab = "profil" | "securite";

const getApiErrorMessage = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { error?: unknown } } })
    .response?.data?.error;
  return typeof message === "string" ? message : fallback;
};

const getApiStatus = (error: unknown) =>
  (error as { response?: { status?: number } }).response?.status;

type Message = { type: "success" | "error"; text: string };

const tabs: { id: SettingsTab; label: string }[] = [
  { id: "profil", label: "Profil" },
  { id: "securite", label: "Sécurité" },
];

const Feedback: React.FC<{ message: Message | null }> = ({ message }) => (
  <div aria-live="polite" className={css({ _empty: { display: "none" } })}>
    {message && (
      <Note
        tone={message.type === "success" ? "success" : "danger"}
        icon={message.type === "success" ? CheckCircle2 : AlertCircle}
      >
        {message.text}
      </Note>
    )}
  </div>
);

const twoColumns = css({
  display: "grid",
  gridTemplateColumns: {
    base: "minmax(0, 1fr)",
    md: "repeat(2, minmax(0, 1fr))",
  },
  gap: "5",
});

const form = css({ display: "flex", flexDirection: "column", h: "full" });
const formBody = css({
  display: "grid",
  alignContent: "start",
  gap: "4",
  flex: "1",
});

const TwoFactorCard: React.FC = () => {
  const { user, setAuth, accessToken } = useAuthStore();
  const {
    startEnrollment,
    confirmEnrollment,
    regenerateRecoveryCodes,
    disable,
    isLoading,
    error,
  } = useTotp();
  const [enabled, setEnabled] = useState(!!user?.totp_enabled);
  const [enrollment, setEnrollment] = useState<TotpEnrollment | null>(null);
  const [code, setCode] = useState("");
  const [isDisableOpen, setIsDisableOpen] = useState(false);
  const [disablePassword, setDisablePassword] = useState("");
  const [disableCode, setDisableCode] = useState("");
  const [showDisablePassword, setShowDisablePassword] = useState(false);
  const [newCodes, setNewCodes] = useState<string[] | null>(null);
  const [isRegenOpen, setIsRegenOpen] = useState(false);
  const [regenPassword, setRegenPassword] = useState("");
  const [regenCode, setRegenCode] = useState("");
  const [showRegenPassword, setShowRegenPassword] = useState(false);
  const generated = !!user?.recovery_codes_generated;
  const remaining = user?.recovery_codes_remaining ?? 0;

  useEffect(() => {
    setEnabled(!!user?.totp_enabled);
  }, [user?.totp_enabled]);

  const syncStore = (totpEnabled: boolean, codeCount = 0) => {
    if (accessToken && user) {
      setAuth(accessToken, {
        ...user,
        totp_enabled: totpEnabled,
        recovery_codes_remaining: codeCount,
        recovery_codes_generated: totpEnabled && codeCount > 0,
      });
    }
  };

  const handleStart = async () => {
    try {
      setEnrollment(await startEnrollment());
      setCode("");
    } catch {
      // The hook exposes the message through `error`.
    }
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const codes = await confirmEnrollment(code);
      setEnabled(true);
      setEnrollment(null);
      setCode("");
      setNewCodes(codes.length > 0 ? codes : null);
      syncStore(true, codes.length);
    } catch {
      // The hook exposes the message through `error`.
    }
  };

  const handleDisable = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await disable(disablePassword, disableCode);
      setEnabled(false);
      setIsDisableOpen(false);
      setDisablePassword("");
      setDisableCode("");
      syncStore(false);
    } catch {
      // The hook exposes the message through `error`.
    }
  };

  const handleRegenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const codes = await regenerateRecoveryCodes(regenPassword, regenCode);
      closeRegen();
      setNewCodes(codes);
      syncStore(true, codes.length);
    } catch {
      // The hook exposes the message through `error`.
    }
  };

  const closeRegen = () => {
    setIsRegenOpen(false);
    setRegenPassword("");
    setRegenCode("");
  };

  const closeDisable = () => {
    setIsDisableOpen(false);
    setDisablePassword("");
    setDisableCode("");
  };

  return (
    <Card className={css({ maxW: "720px" })}>
      <CardHeader
        title="Authentification à deux facteurs"
        sub="Ajoutez un code à usage unique généré par une application d'authentification à chaque connexion."
      />
      <CardBody className={css({ display: "grid", gap: "4" })}>
        {enabled ? (
          <>
            <div
              className={css({
                display: "flex",
                alignItems: "center",
                gap: "2",
              })}
            >
              <Dot tone="success" />
              <span>2FA activée</span>
            </div>
            {newCodes ? (
              <RecoveryCodesPanel
                codes={newCodes}
                onDone={() => setNewCodes(null)}
              />
            ) : generated ? (
              <>
                <p className={text.muted}>
                  {remaining === 1
                    ? "1 code restant"
                    : `${remaining} codes restants`}
                </p>
                {remaining <= 2 && (
                  <Note tone="warn" icon={AlertCircle}>
                    {remaining === 0
                      ? "Plus aucun code de récupération : régénérez-en de nouveaux."
                      : "Il vous reste peu de codes de récupération : pensez à en régénérer."}
                  </Note>
                )}
              </>
            ) : (
              <RecoveryCodesBanner onGenerate={() => setIsRegenOpen(true)} />
            )}
          </>
        ) : enrollment ? (
          <form
            onSubmit={handleConfirm}
            className={css({ display: "grid", gap: "4" })}
          >
            <p className={text.muted}>
              Scannez ce QR code avec votre application d'authentification, puis
              saisissez le code à 6 chiffres affiché.
            </p>
            <div
              className={css({
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: "4",
              })}
            >
              <div className={css({ bg: "white", p: "3", borderRadius: "md" })}>
                <QRCodeSVG
                  value={enrollment.otpauth_uri}
                  size={160}
                  role="img"
                  aria-label="QR code d'activation de la 2FA"
                />
              </div>
              <div className={css({ minW: "0", overflowWrap: "anywhere" })}>
                <p className={text.muted}>
                  Impossible de scanner ? Saisissez cette clé manuellement :
                </p>
                <div
                  className={css({
                    display: "flex",
                    alignItems: "center",
                    gap: "1",
                  })}
                >
                  <code className={text.mono}>{enrollment.secret}</code>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    icon
                    title="Copier la clé"
                    aria-label="Copier la clé"
                    onClick={() =>
                      navigator.clipboard.writeText(enrollment.secret)
                    }
                  >
                    <Copy />
                  </Button>
                </div>
              </div>
            </div>
            <Field label="Code à 6 chiffres" htmlFor="totpEnrollCode">
              <Input
                id="totpEnrollCode"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                pattern="[0-9]{6}"
                placeholder="123456"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              />
            </Field>
            <div
              className={css({ display: "flex", gap: "2", flexWrap: "wrap" })}
            >
              <Button
                type="submit"
                variant="primary"
                loading={isLoading}
                disabled={code.length !== 6}
              >
                Confirmer
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setEnrollment(null)}
              >
                Annuler
              </Button>
            </div>
          </form>
        ) : (
          <p className={text.muted}>
            La 2FA est désactivée : votre compte n'est protégé que par son mot
            de passe.
          </p>
        )}
        {!isDisableOpen && (
          <Feedback message={error ? { type: "error", text: error } : null} />
        )}
      </CardBody>
      <CardFooter className={css({ justifyContent: "flex-end" })}>
        {enabled ? (
          <>
            <Button onClick={() => setIsRegenOpen(true)}>
              Régénérer les codes
            </Button>
            <Button onClick={() => setIsDisableOpen(true)}>Désactiver</Button>
          </>
        ) : (
          !enrollment && (
            <Button variant="primary" loading={isLoading} onClick={handleStart}>
              Activer la 2FA
            </Button>
          )
        )}
      </CardFooter>

      <Dialog
        open={isRegenOpen}
        onClose={closeRegen}
        title="Régénérer les codes de récupération"
        description="Les anciens codes seront invalidés. Confirmez avec votre mot de passe et un code de votre application d'authentification."
      >
        <form
          onSubmit={handleRegenerate}
          className={css({ display: "grid", gap: "4" })}
        >
          <Field label="Mot de passe" htmlFor="totpRegenPassword">
            <PasswordInput
              id="totpRegenPassword"
              autoComplete="current-password"
              required
              value={regenPassword}
              onChange={(e) => setRegenPassword(e.target.value)}
              show={showRegenPassword}
              onToggleShow={() => setShowRegenPassword((v) => !v)}
            />
          </Field>
          <Field label="Code à 6 chiffres" htmlFor="totpRegenCode">
            <Input
              id="totpRegenCode"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              required
              placeholder="123456"
              value={regenCode}
              onChange={(e) => setRegenCode(e.target.value.replace(/\D/g, ""))}
            />
          </Field>
          <Feedback message={error ? { type: "error", text: error } : null} />
          <div className={css({ display: "grid", gap: "2" })}>
            <Button
              type="submit"
              variant="primary"
              block
              loading={isLoading}
              disabled={!regenPassword || regenCode.length !== 6}
            >
              Régénérer les codes
            </Button>
            <Button type="button" variant="ghost" block onClick={closeRegen}>
              Annuler
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={isDisableOpen}
        onClose={closeDisable}
        title="Désactiver la 2FA"
        description="Confirmez avec votre mot de passe et un code de votre application d'authentification."
      >
        <form
          onSubmit={handleDisable}
          className={css({ display: "grid", gap: "4" })}
        >
          <Field label="Mot de passe" htmlFor="totpDisablePassword">
            <PasswordInput
              id="totpDisablePassword"
              autoComplete="current-password"
              required
              value={disablePassword}
              onChange={(e) => setDisablePassword(e.target.value)}
              show={showDisablePassword}
              onToggleShow={() => setShowDisablePassword((v) => !v)}
            />
          </Field>
          <Field label="Code à 6 chiffres" htmlFor="totpDisableCode">
            <Input
              id="totpDisableCode"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              required
              placeholder="123456"
              value={disableCode}
              onChange={(e) =>
                setDisableCode(e.target.value.replace(/\D/g, ""))
              }
            />
          </Field>
          <Feedback message={error ? { type: "error", text: error } : null} />
          <div className={css({ display: "grid", gap: "2" })}>
            <Button
              type="submit"
              variant="primary"
              block
              loading={isLoading}
              disabled={!disablePassword || disableCode.length !== 6}
            >
              Désactiver la 2FA
            </Button>
            <Button type="button" variant="ghost" block onClick={closeDisable}>
              Annuler
            </Button>
          </div>
        </form>
      </Dialog>
    </Card>
  );
};

export const Settings: React.FC = () => {
  const { user, setAuth, accessToken } = useAuthStore();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState<SettingsTab>(
    () => (location.state as { tab?: SettingsTab } | null)?.tab ?? "profil",
  );

  // Local Form States
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [isPhotoOptionsOpen, setIsPhotoOptionsOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const {
    sessions,
    error: sessionsError,
    revokeSession,
    revokeOtherSessions,
  } = useSessions();
  const [isRevokeOthersOpen, setIsRevokeOthersOpen] = useState(false);

  useEffect(() => {
    if (user) {
      setAvatarUrl(user.avatar_url || "");
    }
  }, [user]);

  // Status states
  const [nameLoading, setNameLoading] = useState(false);
  const [nameMessage, setNameMessage] = useState<Message | null>(null);

  const [emailLoading, setEmailLoading] = useState(false);
  const [emailMessage, setEmailMessage] = useState<Message | null>(null);

  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<Message | null>(null);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPasswords, setShowPasswords] = useState(false);

  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<"name" | "email" | null>(
    null,
  );

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 20 * 1024 * 1024) {
      setNameMessage({ type: "error", text: "Image trop lourde (max 20MB)" });
      return;
    }

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = reader.result as string;
      setAvatarUrl(base64String);
      try {
        await api.put("/users/me/profile", {
          name: user?.name || "",
          avatar_url: base64String,
        });
        if (accessToken && user) {
          setAuth(accessToken, { ...user, avatar_url: base64String });
        }
      } catch (err) {
        console.error("Avatar save failed", err);
      }
    };
    reader.readAsDataURL(file);
    setIsPhotoOptionsOpen(false);
  };

  const handleDeletePhoto = async () => {
    try {
      await api.delete("/users/me/profile/avatar");
      setAvatarUrl("");
      if (accessToken && user) {
        setAuth(accessToken, { ...user, avatar_url: "" });
      }
      setIsPhotoOptionsOpen(false);
    } catch (err) {
      console.error("Avatar deletion failed", err);
    }
  };

  const handleUpdateNameInit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setNameMessage({ type: "error", text: "Le nom ne peut pas être vide" });
      return;
    }
    setPendingAction("name");
    setIsPasswordModalOpen(true);
  };

  const handleUpdateEmailInit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || email === user?.email) {
      setEmailMessage({
        type: "error",
        text: "Veuillez entrer une adresse différente",
      });
      return;
    }
    setPendingAction("email");
    setIsPasswordModalOpen(true);
  };

  const loadUpdateName = async (password: string) => {
    setNameLoading(true);
    setNameMessage(null);
    try {
      await api.post("/auth/login", {
        email: user?.email,
        password: password,
      });

      await api.put("/users/me/profile", {
        name,
        avatar_url: avatarUrl,
      });

      try {
        const { data: freshUser } = await api.get("/auth/me");
        if (accessToken) setAuth(accessToken, freshUser);
      } catch {
        if (accessToken && user)
          setAuth(accessToken, { ...user, name, avatar_url: avatarUrl });
      }

      setNameMessage({ type: "success", text: "Profil mis à jour" });
      setName("");
    } catch (err: unknown) {
      if (getApiStatus(err) === 401) {
        setNameMessage({ type: "error", text: "Mot de passe incorrect" });
      } else {
        setNameMessage({
          type: "error",
          text: getApiErrorMessage(err, "Erreur de sauvegarde"),
        });
      }
    } finally {
      setNameLoading(false);
    }
  };

  const loadUpdateEmail = async (password: string) => {
    setEmailLoading(true);
    setEmailMessage(null);
    try {
      await api.post("/auth/login", {
        email: user?.email,
        password: password,
      });

      await api.put("/users/me/email", { email });

      try {
        const { data: freshUser } = await api.get("/auth/me");
        if (accessToken) setAuth(accessToken, freshUser);
      } catch {
        if (accessToken && user) setAuth(accessToken, { ...user, email });
      }

      setEmailMessage({ type: "success", text: "Email mis à jour" });
      setEmail("");
    } catch (err: unknown) {
      if (getApiStatus(err) === 401) {
        setEmailMessage({ type: "error", text: "Mot de passe incorrect" });
      } else {
        setEmailMessage({
          type: "error",
          text: getApiErrorMessage(
            err,
            "Erreur lors de la mise à jour de l'email",
          ),
        });
      }
    } finally {
      setEmailLoading(false);
    }
  };

  const handleModalSubmit = (password: string) => {
    setIsPasswordModalOpen(false);
    if (pendingAction === "name") {
      loadUpdateName(password);
    } else if (pendingAction === "email") {
      loadUpdateEmail(password);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const error = getPasswordError(newPassword);
    if (error) {
      setPasswordMessage({ type: "error", text: error });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordMessage({ type: "error", text: "Mots de passe différents" });
      return;
    }

    setPasswordLoading(true);
    try {
      await api.put("/users/me/password", {
        old_password: oldPassword,
        new_password: newPassword,
      });
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordMessage({ type: "success", text: "Mot de passe modifié" });
    } catch {
      setPasswordMessage({
        type: "error",
        text: "Ancien mot de passe invalide",
      });
    } finally {
      setPasswordLoading(false);
    }
  };

  const passwordRules = [
    { label: "12+ symb.", valid: newPassword.length >= 12 },
    { label: "Majuscule", valid: /[A-Z]/.test(newPassword) },
    { label: "Chiffre", valid: /[0-9]/.test(newPassword) },
    { label: "Spécial", valid: /[!@#$%^&*(),.?":{}|<>]/.test(newPassword) },
  ];

  return (
    <Page>
      <PageHeader
        title="Paramètres"
        description="Gérez votre identité numérique, sécurisez votre accès et configurez vos préférences Aegis AI."
        actions={<RoleBadge role={user?.role || "viewer"} />}
      />
      <Tabs items={tabs} value={activeTab} onChange={setActiveTab} />

      {activeTab === "profil" && (
        <>
          <Card>
            <CardBody
              className={css({
                display: "flex",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "4",
              })}
            >
              <button
                type="button"
                aria-label="Changer la photo de profil"
                onClick={() => setIsPhotoOptionsOpen(true)}
                className={css({
                  borderRadius: "50%",
                  cursor: "pointer",
                  _hover: { opacity: 0.8 },
                })}
              >
                <ProfileCircle size="lg" />
              </button>
              <div
                className={css({
                  flex: "1 1 200px",
                  minW: "0",
                  overflowWrap: "anywhere",
                })}
              >
                <h2 className={text.card}>{user?.name || "Aegis User"}</h2>
                <p className={text.muted}>{user?.email}</p>
                <div
                  className={css({
                    display: "flex",
                    alignItems: "center",
                    gap: "1",
                  })}
                >
                  <code className={cx(text.mono, css({ color: "faint" }))}>
                    ID: {user?.id}
                  </code>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon
                    title="Copier l'ID"
                    aria-label="Copier l'ID"
                    onClick={() => {
                      if (user?.id) navigator.clipboard.writeText(user.id);
                    }}
                  >
                    <Copy />
                  </Button>
                </div>
              </div>
              <Button onClick={() => setIsPhotoOptionsOpen(true)}>
                <Camera />
                Modifier la photo
              </Button>
            </CardBody>
          </Card>
          <div className={twoColumns}>
            <Card>
              <form onSubmit={handleUpdateNameInit} className={form}>
                <CardHeader
                  title="Nom"
                  sub="Le nom affiché dans votre espace."
                />
                <CardBody className={formBody}>
                  <Field
                    label="Nouveau nom"
                    htmlFor="name"
                    help="Votre mot de passe vous sera demandé."
                  >
                    <Input
                      id="name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Votre nouveau nom complet"
                    />
                  </Field>
                  <Feedback message={nameMessage} />
                </CardBody>
                <CardFooter className={css({ justifyContent: "flex-end" })}>
                  <Button type="submit" loading={nameLoading}>
                    Enregistrer le nom
                  </Button>
                </CardFooter>
              </form>
            </Card>
            <Card>
              <form onSubmit={handleUpdateEmailInit} className={form}>
                <CardHeader
                  title="Identifiant"
                  sub="L'adresse utilisée pour vous connecter."
                />
                <CardBody className={formBody}>
                  <Field
                    label="Nouvelle adresse email"
                    htmlFor="email"
                    help="Votre mot de passe vous sera demandé."
                  >
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nouvelle.adresse@aegis.com"
                    />
                  </Field>
                  <Feedback message={emailMessage} />
                </CardBody>
                <CardFooter className={css({ justifyContent: "flex-end" })}>
                  <Button type="submit" loading={emailLoading}>
                    Mettre à jour l'identifiant
                  </Button>
                </CardFooter>
              </form>
            </Card>
          </div>
        </>
      )}

      {activeTab === "securite" && (
        <>
          <PendingRecoveryBanner />
          <Card className={css({ maxW: "720px" })}>
            <form onSubmit={handleUpdatePassword} className={form}>
              <CardHeader
                title="Sécurité du Compte"
                sub="Renforcez votre protection avec un mot de passe complexe."
              />
              <CardBody className={formBody}>
                <Field label="Mot de passe actuel" htmlFor="oldPassword">
                  <PasswordInput
                    id="oldPassword"
                    value={oldPassword}
                    onChange={(e) => setOldPassword(e.target.value)}
                    placeholder="••••••••••••"
                    autoComplete="current-password"
                    show={showPasswords}
                    onToggleShow={() => setShowPasswords((value) => !value)}
                  />
                </Field>
                <div className={twoColumns}>
                  <Field label="Nouveau mot de passe" htmlFor="newPassword">
                    <PasswordInput
                      id="newPassword"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="8+ caractères"
                      autoComplete="new-password"
                      show={showPasswords}
                      onToggleShow={() => setShowPasswords((value) => !value)}
                    />
                  </Field>
                  <Field label="Confirmation" htmlFor="confirmPassword">
                    <PasswordInput
                      id="confirmPassword"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Répétez le mot de passe"
                      autoComplete="new-password"
                      show={showPasswords}
                      onToggleShow={() => setShowPasswords((value) => !value)}
                    />
                  </Field>
                </div>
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
                <Feedback message={passwordMessage} />
              </CardBody>
              <CardFooter className={css({ justifyContent: "flex-end" })}>
                <Button
                  type="submit"
                  variant="primary"
                  loading={passwordLoading}
                >
                  Mettre à jour la sécurité
                </Button>
              </CardFooter>
            </form>
          </Card>
          <TwoFactorCard />
          <PasskeysCard />
          <Card className={css({ maxW: "720px" })}>
            <CardHeader
              title="Sessions actives"
              sub="Les appareils actuellement connectés à votre compte."
            />
            <CardBody className={css({ display: "grid", gap: "3" })}>
              <Feedback
                message={
                  sessionsError ? { type: "error", text: sessionsError } : null
                }
              />
              {sessions.map((session) => (
                <div
                  key={session.id}
                  className={css({
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "3",
                  })}
                >
                  <div className={css({ minW: "0", overflowWrap: "anywhere" })}>
                    <p>
                      {[
                        session.device_name || "Appareil inconnu",
                        session.browser,
                        [session.city, session.country]
                          .filter(Boolean)
                          .join(", "),
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                      {session.is_current ? " (cet appareil)" : ""}
                    </p>
                    <p className={text.muted}>
                      {`Connecté le ${formatSessionDate(
                        session.created_at,
                      )} · dernière activité ${formatSessionDate(
                        session.last_active_at,
                      )}`}
                    </p>
                  </div>
                  {!session.is_current && (
                    <Button
                      size="sm"
                      aria-label={`Déconnecter ${
                        session.device_name || "Appareil inconnu"
                      }`}
                      onClick={() => revokeSession(session.id)}
                    >
                      Déconnecter
                    </Button>
                  )}
                </div>
              ))}
            </CardBody>
            <CardFooter className={css({ justifyContent: "flex-end" })}>
              <Button
                disabled={!sessions.some((s) => !s.is_current)}
                onClick={() => setIsRevokeOthersOpen(true)}
              >
                Déconnecter tous les autres appareils
              </Button>
            </CardFooter>
          </Card>
          <AccountActivity />
        </>
      )}

      <Dialog
        open={isPhotoOptionsOpen}
        onClose={() => setIsPhotoOptionsOpen(false)}
        title="Photo de profil"
        description="Que souhaitez-vous faire ?"
      >
        <div className={css({ display: "grid", gap: "2" })}>
          <Button
            variant="primary"
            block
            onClick={() => fileInputRef.current?.click()}
          >
            <Camera />
            Téléverser une photo
          </Button>
          {avatarUrl && (
            <Button block onClick={handleDeletePhoto}>
              <Trash2 />
              Supprimer la photo
            </Button>
          )}
          <Button
            variant="ghost"
            block
            onClick={() => setIsPhotoOptionsOpen(false)}
          >
            Annuler
          </Button>
        </div>
      </Dialog>

      <Dialog
        open={isRevokeOthersOpen}
        onClose={() => setIsRevokeOthersOpen(false)}
        title="Déconnecter les autres appareils"
        description="Tous les autres appareils seront déconnectés de votre compte."
      >
        <div className={css({ display: "grid", gap: "2" })}>
          <Button
            variant="primary"
            block
            onClick={async () => {
              await revokeOtherSessions();
              setIsRevokeOthersOpen(false);
            }}
          >
            Confirmer
          </Button>
          <Button
            variant="ghost"
            block
            onClick={() => setIsRevokeOthersOpen(false)}
          >
            Annuler
          </Button>
        </div>
      </Dialog>

      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="image/*"
        className={css({ display: "none" })}
      />

      <PasswordPromptModal
        isOpen={isPasswordModalOpen}
        onClose={() => {
          setIsPasswordModalOpen(false);
          setPendingAction(null);
        }}
        onSubmit={handleModalSubmit}
        title="Vérification requise"
        message="Veuillez entrer votre mot de passe actuel pour autoriser cette modification sensible."
      />
    </Page>
  );
};
