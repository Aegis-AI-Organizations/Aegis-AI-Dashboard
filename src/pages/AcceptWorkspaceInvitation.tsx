import React, { useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  KeyRound,
  Loader2,
  UsersRound,
} from "lucide-react";
import { api } from "../api/Axios";
import { useWorkspaces } from "../hooks/useWorkspaces";
import type { Workspace } from "../types/auth";
import { css } from "../styled-system/css";
import { flex } from "../styled-system/patterns";

export const AcceptWorkspaceInvitation: React.FC = () => {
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
