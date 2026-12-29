import React, { useEffect, useState } from "react";
import { Globe, Lock, ShieldOff, UserMinus } from "lucide-react";
import { api } from "../api/Axios";
import { useWorkspaces } from "../hooks/useWorkspaces";
import { CreateWorkspaceModal } from "../components/layout/CreateWorkspaceModal";
import { css } from "styled-system/css";
import {
  ResetMemberSecurityDialog,
  type ResetMemberTarget,
} from "../components/workspace/ResetMemberSecurityDialog";
import {
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  Field,
  Input,
  Page,
  PageHeader,
  Select,
  SkeletonRows,
  Table,
} from "../components/ui/kit";

interface CurrentCompany {
  id: string;
  name: string;
  owner_email: string;
  member_count: number;
  org_size: string;
  org_type: string;
  token_balance: number;
}

interface WorkspaceMemberRow {
  user_id: string;
  email: string;
  role: string;
  security_resettable?: boolean;
}

const memberRoleOptions = [
  ["viewer", "Lecteur"],
  ["operateur", "Opérateur"],
];

export const WorkspaceSettings: React.FC = () => {
  const [company, setCompany] = useState<CurrentCompany | null>(null);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const {
    workspaces,
    refetch: refetchWorkspaces,
    createWorkspace,
  } = useWorkspaces();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const activeWorkspace = workspaces.find((w) => w.active);
  const isShared = activeWorkspace?.visibility === "shared";

  const [members, setMembers] = useState<WorkspaceMemberRow[]>([]);
  const [resetTarget, setResetTarget] = useState<ResetMemberTarget | null>(
    null,
  );
  const [isConvertingVisibility, setIsConvertingVisibility] = useState(false);
  const [visibilityError, setVisibilityError] = useState<string | null>(null);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("viewer");
  const [isInviting, setIsInviting] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [invitationLink, setInvitationLink] = useState<string | null>(null);

  const loadMembers = async () => {
    try {
      const { data } = await api.get<{ members: WorkspaceMemberRow[] }>(
        "/workspaces/me/members",
      );
      setMembers(data.members || []);
    } catch {
      setMembers([]);
    }
  };

  useEffect(() => {
    if (isShared) {
      loadMembers();
    } else {
      setMembers([]);
    }
  }, [isShared]);

  const handleToggleVisibility = async () => {
    if (!activeWorkspace) return;
    const nextVisibility = isShared ? "private" : "shared";
    setIsConvertingVisibility(true);
    setVisibilityError(null);
    try {
      await api.patch("/workspaces/me/visibility", {
        visibility: nextVisibility,
      });
      await refetchWorkspaces();
    } catch (err: any) {
      if (err.response?.status === 409) {
        setVisibilityError(
          "Retirez tous les membres avant de repasser en privé.",
        );
      } else {
        setVisibilityError("Impossible de changer la visibilité.");
      }
    } finally {
      setIsConvertingVisibility(false);
    }
  };

  const handleInvite = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!inviteEmail.trim()) return;
    setIsInviting(true);
    setInviteError(null);
    setInvitationLink(null);
    try {
      const { data } = await api.post<{ invitation_token: string }>(
        "/workspaces/me/invitations",
        { email: inviteEmail.trim(), role: inviteRole },
      );
      setInvitationLink(
        `${window.location.origin}/workspace-invitation?token=${data.invitation_token}`,
      );
      setInviteEmail("");
    } catch {
      setInviteError("Impossible d'inviter ce membre pour le moment.");
    } finally {
      setIsInviting(false);
    }
  };

  const handleUpdateMemberRole = async (userId: string, role: string) => {
    try {
      await api.patch(`/workspaces/me/members/${userId}`, { role });
      setMembers((prev) =>
        prev.map((m) => (m.user_id === userId ? { ...m, role } : m)),
      );
    } catch {
      setMessage({
        type: "error",
        text: "Impossible de modifier ce rôle.",
      });
    }
  };

  const handleRemoveMember = async (userId: string) => {
    try {
      await api.delete(`/workspaces/me/members/${userId}`);
      setMembers((prev) => prev.filter((m) => m.user_id !== userId));
    } catch {
      setMessage({
        type: "error",
        text: "Impossible de retirer ce membre.",
      });
    }
  };

  const loadCompany = async () => {
    setLoading(true);
    setMessage(null);
    try {
      const { data } = await api.get<CurrentCompany>("/companies/me");
      setCompany(data);
      setName(data.name || "");
    } catch {
      setMessage({
        type: "error",
        text: "Impossible de charger l'espace.",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCompany();
  }, []);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setMessage({ type: "error", text: "Le nom est obligatoire." });
      return;
    }

    setSaving(true);
    setMessage(null);
    try {
      const { data } = await api.put<CurrentCompany>("/companies/me", {
        name: name.trim(),
        // Not editable in the UI anymore: send the stored values back unchanged.
        org_size: company?.org_size ?? "",
        org_type: company?.org_type ?? "",
      });
      setCompany(data);
      setName(data.name || "");
      setMessage({ type: "success", text: "Espace mis à jour." });
    } catch {
      setMessage({
        type: "error",
        text: "Impossible de sauvegarder l'espace.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Page>
      <PageHeader
        title="Espace"
        description="Gérez le nom, la visibilité et les membres de votre espace."
        actions={
          <Button type="button" onClick={() => setIsCreateOpen(true)}>
            Nouvel espace
          </Button>
        }
      />
      <CreateWorkspaceModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreate={createWorkspace}
      />
      <Card>
        <CardHeader title="Nom de l'espace" />
        {loading ? (
          <SkeletonRows />
        ) : (
          <form onSubmit={handleSubmit}>
            <CardBody>
              <Field label="Nom" htmlFor="current-workspace-name">
                <Input
                  id="current-workspace-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </Field>
            </CardBody>
            <CardFooter>
              {message && (
                <span
                  role={message.type === "error" ? "alert" : "status"}
                  className={css({
                    color:
                      message.type === "success" ? "successInk" : "dangerInk",
                  })}
                >
                  {message.text}
                </span>
              )}
              <Button
                type="submit"
                variant="primary"
                loading={saving}
                className={css({ ml: "auto" })}
              >
                Sauvegarder
              </Button>
            </CardFooter>
          </form>
        )}
      </Card>
      {activeWorkspace && (
        <Card>
          <CardHeader
            title="Visibilité et membres"
            sub={isShared ? "Partagé" : "Privé"}
          >
            {isShared ? (
              <Globe className={css({ w: "4", h: "4", color: "fg2" })} />
            ) : (
              <Lock className={css({ w: "4", h: "4", color: "fg2" })} />
            )}
          </CardHeader>
          <CardBody className={css({ display: "grid", gap: "4" })}>
            {!isShared && (
              <p className={css({ color: "fg2" })}>
                Pour inviter des collaborateurs, passez d'abord cet espace en
                mode partagé : un champ pour inviter par email apparaîtra juste
                en dessous.
              </p>
            )}
            {visibilityError && (
              <span role="alert" className={css({ color: "dangerInk" })}>
                {visibilityError}
              </span>
            )}
            <Button
              type="button"
              variant="secondary"
              loading={isConvertingVisibility}
              disabled={isShared && members.length > 1}
              onClick={handleToggleVisibility}
              className={css({ justifySelf: "start" })}
            >
              {isShared
                ? "Repasser en espace privé"
                : "Rendre l'espace partagé"}
            </Button>
            {isShared && (
              <>
                <form
                  onSubmit={handleInvite}
                  className={css({
                    display: "grid",
                    gap: "3",
                    gridTemplateColumns: { base: "1fr", md: "2fr 1fr auto" },
                    alignItems: "end",
                  })}
                >
                  <Field label="Email à inviter" htmlFor="invite-email">
                    <Input
                      id="invite-email"
                      type="email"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                    />
                  </Field>
                  <Field label="Rôle" htmlFor="invite-role">
                    <Select
                      id="invite-role"
                      value={inviteRole}
                      onChange={(e) => setInviteRole(e.target.value)}
                    >
                      {memberRoleOptions.map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Button
                    type="submit"
                    variant="primary"
                    loading={isInviting}
                    disabled={!inviteEmail.trim()}
                  >
                    Inviter
                  </Button>
                </form>
                {inviteError && (
                  <span role="alert" className={css({ color: "dangerInk" })}>
                    {inviteError}
                  </span>
                )}
                {invitationLink && (
                  <span
                    role="status"
                    className={css({
                      color: "successInk",
                      wordBreak: "break-all",
                    })}
                  >
                    Lien d'invitation : {invitationLink}
                  </span>
                )}
                <Table>
                  <tbody>
                    {members.map((member) => (
                      <tr key={member.user_id}>
                        <td>{member.email}</td>
                        <td>
                          {member.role === "owner" ? (
                            <span className={css({ color: "fg2" })}>
                              Propriétaire
                            </span>
                          ) : (
                            <Select
                              aria-label={`Rôle de ${member.email}`}
                              value={member.role}
                              onChange={(e) =>
                                handleUpdateMemberRole(
                                  member.user_id,
                                  e.target.value,
                                )
                              }
                            >
                              {memberRoleOptions.map(([value, label]) => (
                                <option key={value} value={value}>
                                  {label}
                                </option>
                              ))}
                            </Select>
                          )}
                        </td>
                        <td>
                          {member.role !== "owner" &&
                            member.security_resettable === true && (
                              <button
                                type="button"
                                aria-label={`Réinitialiser la sécurité de ${member.email}`}
                                title="Réinitialiser la sécurité"
                                onClick={() =>
                                  setResetTarget({
                                    user_id: member.user_id,
                                    email: member.email,
                                  })
                                }
                                className={css({
                                  color: "fg2",
                                  mr: "3",
                                  _hover: { opacity: 0.8 },
                                })}
                              >
                                <ShieldOff
                                  className={css({ w: "4", h: "4" })}
                                />
                              </button>
                            )}
                          {member.role !== "owner" && (
                            <button
                              type="button"
                              aria-label={`Retirer ${member.email}`}
                              onClick={() => handleRemoveMember(member.user_id)}
                              className={css({
                                color: "dangerInk",
                                _hover: { opacity: 0.8 },
                              })}
                            >
                              <UserMinus className={css({ w: "4", h: "4" })} />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </>
            )}
          </CardBody>
        </Card>
      )}
      <ResetMemberSecurityDialog
        member={resetTarget}
        onClose={() => setResetTarget(null)}
        onDone={(target) => {
          setResetTarget(null);
          setMessage({
            type: "success",
            text: `Sécurité de ${target.email} réinitialisée. Le membre a été déconnecté et devra reconfigurer sa double authentification.`,
          });
        }}
      />
    </Page>
  );
};
