import React, { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AlertCircle, KeyRound, Loader2, UsersRound } from "lucide-react";
import { api } from "../api/Axios";
import { useWorkspaces } from "../hooks/useWorkspaces";
import type { Workspace } from "../types/auth";
import { getRoleLabel } from "../utils/roleLabels";
import { css } from "../styled-system/css";
import { flex } from "../styled-system/patterns";

interface InvitationDetails {
  id: string;
  workspace_id: string;
  workspace_name: string;
  role: string;
  invited_by_email: string;
  state: "pending" | "accepted" | "declined" | "expired";
  expires_at: string;
}

const STATE_MESSAGES: Record<string, string> = {
  expired: "Cette invitation a expiré",
  accepted: "Vous avez déjà rejoint cet espace",
  declined: "Invitation refusée",
};

const InvitationById: React.FC<{ id: string }> = ({ id }) => {
  const navigate = useNavigate();
  const { switchWorkspace } = useWorkspaces();
  const [invitation, setInvitation] = useState<InvitationDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const messageFor = (err: any, fallback: string) => {
    const status = err?.response?.status;
    if (status === 403)
      return "Cette invitation est destinée à un autre compte";
    if (status === 404) return "Invitation introuvable";
    return fallback;
  };

  useEffect(() => {
    let cancelled = false;
    api
      .get<InvitationDetails>(`/workspaces/invitations/${id}`)
      .then(({ data }) => {
        if (!cancelled) setInvitation(data);
      })
      .catch((err) => {
        if (!cancelled)
          setError(messageFor(err, "Impossible de charger l'invitation."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleAccept = async () => {
    setError(null);
    setBusy(true);
    try {
      const { data } = await api.post<{ workspace: Workspace }>(
        `/workspaces/invitations/${id}/accept`,
      );
      await switchWorkspace(data.workspace.id);
    } catch (err: any) {
      setError(
        messageFor(err, "Impossible d'accepter l'invitation pour le moment."),
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDecline = async () => {
    setError(null);
    setBusy(true);
    try {
      await api.post(`/workspaces/invitations/${id}/decline`);
      navigate("/", { replace: true });
    } catch (err: any) {
      setError(
        messageFor(err, "Impossible de refuser l'invitation pour le moment."),
      );
      setBusy(false);
    }
  };

  const buttonStyle = (primary: boolean) =>
    flex({
      w: "full",
      align: "center",
      justify: "center",
      gap: "2",
      bg: primary ? "cyan.600" : "transparent",
      border: primary ? "none" : "1px solid",
      borderColor: "gray.700",
      _hover: { bg: primary ? "cyan.500" : "gray.800" },
      _disabled: { opacity: "0.5", cursor: "not-allowed" },
      color: "white",
      fontWeight: "bold",
      py: "3",
      borderRadius: "xl",
    });

  const textStyle = css({ fontSize: "sm", color: "gray.400", mb: "2" });

  return (
    <InvitationShell error={invitation ? error : null}>
      {loading && (
        <Loader2
          className={css({ w: "5", h: "5", color: "cyan.400" })}
          aria-label="Chargement"
        />
      )}
      {!invitation && error && (
        <>
          <p className={css({ fontSize: "sm", color: "red.200", mb: "6" })}>
            {error}
          </p>
          <DashboardLink />
        </>
      )}
      {invitation && invitation.state !== "pending" && (
        <>
          <p className={css({ fontSize: "sm", color: "gray.300", mb: "6" })}>
            {STATE_MESSAGES[invitation.state] ?? "Invitation indisponible"}
          </p>
          <DashboardLink />
        </>
      )}
      {invitation && invitation.state === "pending" && (
        <>
          <p className={textStyle}>
            Espace : <strong>{invitation.workspace_name}</strong>
          </p>
          <p className={textStyle}>Rôle : {getRoleLabel(invitation.role)}</p>
          <p className={css({ fontSize: "sm", color: "gray.400", mb: "6" })}>
            Invité par : {invitation.invited_by_email}
          </p>
          <div className={flex({ direction: "column", gap: "3" })}>
            <button
              type="button"
              onClick={handleAccept}
              disabled={busy}
              className={buttonStyle(true)}
            >
              Rejoindre l'espace
            </button>
            <button
              type="button"
              onClick={handleDecline}
              disabled={busy}
              className={buttonStyle(false)}
            >
              Refuser
            </button>
          </div>
        </>
      )}
    </InvitationShell>
  );
};

const DashboardLink: React.FC = () => (
  <Link to="/" className={css({ fontSize: "sm", color: "cyan.400" })}>
    Retour au tableau de bord
  </Link>
);

const InvitationShell: React.FC<{
  error?: string | null;
  children: React.ReactNode;
}> = ({ error, children }) => (
  <div
    className={flex({
      minH: "100vh",
      align: "center",
      justify: "center",
      bg: "#050810",
      px: "4",
    })}
  >
    <div className={css({ maxW: "md", w: "full" })}>
      <div
        className={css({
          bg: "#0B0D13",
          border: "1px solid",
          borderColor: "gray.800",
          borderRadius: "2xl",
          p: "8",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
        })}
      >
        <div className={flex({ align: "center", gap: "3", mb: "6" })}>
          <UsersRound className={css({ w: "6", h: "6", color: "cyan.400" })} />
          <h1
            className={css({
              fontSize: "xl",
              fontWeight: "semibold",
              color: "white",
            })}
          >
            Invitation à un espace partagé
          </h1>
        </div>
        {error && (
          <div
            className={flex({
              mb: "4",
              p: "3",
              borderRadius: "lg",
              bg: "red.500/10",
              border: "1px solid",
              borderColor: "red.500/20",
              align: "center",
              gap: "3",
            })}
          >
            <AlertCircle
              className={css({ w: "4", h: "4", color: "red.400" })}
            />
            <p className={css({ fontSize: "sm", color: "red.200" })}>{error}</p>
          </div>
        )}
        {children}
      </div>
    </div>
  </div>
);

export const AcceptWorkspaceInvitation: React.FC = () => {
  const [searchParams] = useSearchParams();
  const invitationId = searchParams.get("id") || "";
  if (invitationId) return <InvitationById id={invitationId} />;
  return <AcceptWorkspaceInvitationByToken />;
};

const AcceptWorkspaceInvitationByToken: React.FC = () => {
  const [searchParams] = useSearchParams();
  const invitationToken = searchParams.get("token") || "";
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { switchWorkspace } = useWorkspaces();

  const handleAccept = async () => {
    setError(null);
    setIsLoading(true);
    try {
      const { data } = await api.post<{ workspace: Workspace }>(
        "/workspaces/invitations/accept",
        { invitation_token: invitationToken },
      );
      await switchWorkspace(data.workspace.id);
    } catch (err: any) {
      if (err.response?.status === 403) {
        setError("Cette invitation ne vous est pas destinée.");
      } else if (err.response?.status === 404) {
        setError("Cette invitation est introuvable.");
      } else if (err.response?.status === 400) {
        setError("Le lien d'invitation est invalide ou a expiré.");
      } else {
        setError("Impossible d'accepter l'invitation pour le moment.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className={flex({
        minH: "100vh",
        align: "center",
        justify: "center",
        bg: "#050810",
        px: "4",
      })}
    >
      <div className={css({ maxW: "md", w: "full" })}>
        <div
          className={css({
            bg: "#0B0D13",
            border: "1px solid",
            borderColor: "gray.800",
            borderRadius: "2xl",
            p: "8",
            boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
          })}
        >
          <div className={flex({ align: "center", gap: "3", mb: "6" })}>
            <div
              className={flex({
                align: "center",
                justify: "center",
                w: "12",
                h: "12",
                borderRadius: "xl",
                bg: "cyan.500/10",
                border: "1px solid",
                borderColor: "cyan.500/20",
              })}
            >
              <UsersRound
                className={css({ w: "6", h: "6", color: "cyan.400" })}
              />
            </div>
            <h1
              className={css({
                fontSize: "xl",
                fontWeight: "semibold",
                color: "white",
              })}
            >
              Invitation à un espace partagé
            </h1>
          </div>

          {error && (
            <div
              className={flex({
                mb: "4",
                p: "3",
                borderRadius: "lg",
                bg: "red.500/10",
                border: "1px solid",
                borderColor: "red.500/20",
                align: "center",
                gap: "3",
              })}
            >
              <AlertCircle
                className={css({ w: "4", h: "4", color: "red.400" })}
              />
              <p className={css({ fontSize: "sm", color: "red.200" })}>
                {error}
              </p>
            </div>
          )}

          {!invitationToken ? (
            <div
              className={flex({
                p: "3",
                borderRadius: "lg",
                bg: "amber.500/10",
                border: "1px solid",
                borderColor: "amber.500/20",
                align: "center",
                gap: "3",
              })}
            >
              <KeyRound
                className={css({ w: "4", h: "4", color: "amber.300" })}
              />
              <p className={css({ fontSize: "sm", color: "amber.100" })}>
                Lien d'invitation manquant dans l'URL.
              </p>
            </div>
          ) : (
            <>
              <p
                className={css({
                  fontSize: "sm",
                  color: "gray.400",
                  mb: "6",
                  lineHeight: "relaxed",
                })}
              >
                Vous avez été invité à rejoindre un espace de travail partagé.
                Confirmez pour y accéder.
              </p>
              <button
                type="button"
                onClick={handleAccept}
                disabled={isLoading}
                className={flex({
                  w: "full",
                  align: "center",
                  justify: "center",
                  gap: "2",
                  bg: "cyan.600",
                  _hover: { bg: "cyan.500" },
                  _disabled: { opacity: "0.5", cursor: "not-allowed" },
                  color: "white",
                  fontWeight: "bold",
                  py: "3",
                  borderRadius: "xl",
                })}
              >
                {isLoading && (
                  <Loader2
                    className={css({
                      w: "4",
                      h: "4",
                      animation: "spin 1s linear infinite",
                    })}
                  />
                )}
                Rejoindre l'espace
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
