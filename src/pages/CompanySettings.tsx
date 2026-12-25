import React, { useEffect, useState } from "react";
import { Globe, Lock, UserMinus } from "lucide-react";
import { api } from "../api/Axios";
import { useWorkspaces } from "../hooks/useWorkspaces";
import { CreateWorkspaceModal } from "../components/layout/CreateWorkspaceModal";
import { css } from "styled-system/css";
import {
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  Field,
  Input,
  Meta,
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
}

const memberRoleOptions = [
  ["viewer", "Lecteur"],
  ["operateur", "Opérateur"],
];

const orgSizeOptions = [
  ["ORGANIZATION_SIZE_1", "1 personne"],
  ["ORGANIZATION_SIZE_2_10", "2 à 10"],
  ["ORGANIZATION_SIZE_11_50", "11 à 50"],
  ["ORGANIZATION_SIZE_51_200", "51 à 200"],
  ["ORGANIZATION_SIZE_201_500", "201 à 500"],
  ["ORGANIZATION_SIZE_501_1000", "501 à 1000"],
  ["ORGANIZATION_SIZE_1001_5000", "1001 à 5000"],
  ["ORGANIZATION_SIZE_5001_10000", "5001 à 10000"],
  ["ORGANIZATION_SIZE_10001_PLUS", "10001+"],
];

const orgTypeOptions = [
  ["ORGANIZATION_TYPE_IT_SERVICES_AND_CONSULTING", "Services IT et conseil"],
  ["ORGANIZATION_TYPE_SOFTWARE_DEVELOPMENT", "Développement logiciel"],
  ["ORGANIZATION_TYPE_FINANCIAL_SERVICES", "Services financiers"],
  ["ORGANIZATION_TYPE_HOSPITALS_AND_HEALTH_CARE", "Santé"],
  ["ORGANIZATION_TYPE_RETAIL", "Retail"],
  ["ORGANIZATION_TYPE_GOVERNMENT_ADMINISTRATION", "Administration publique"],
  ["ORGANIZATION_TYPE_MANUFACTURING", "Industrie"],
  ["ORGANIZATION_TYPE_OTHER", "Autre"],
];

export const CompanySettings: React.FC = () => {
  const [company, setCompany] = useState<CurrentCompany | null>(null);
  const [name, setName] = useState("");
  const [orgSize, setOrgSize] = useState("");
  const [orgType, setOrgType] = useState("");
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
      setOrgSize(data.org_size || "");
      setOrgType(data.org_type || "");
    } catch {
      setMessage({
        type: "error",
        text: "Impossible de charger l'entreprise.",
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
        org_size: orgSize,
        org_type: orgType,
      });
      setCompany(data);
      setName(data.name || "");
      setOrgSize(data.org_size || "");
      setOrgType(data.org_type || "");
      setMessage({ type: "success", text: "Entreprise mise à jour." });
    } catch {
      setMessage({
        type: "error",
        text: "Impossible de sauvegarder l'entreprise.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Page>
      <PageHeader
        title="Entreprise"
        description="Gérez les informations de votre organisation."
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
      <div
        className={css({
          display: "grid",
          gap: "4",
          alignItems: "start",
          gridTemplateColumns: {
            base: "minmax(0, 1fr)",
            lg: "minmax(0, 1.65fr) minmax(0, 1fr)",
          },
        })}
      >
        <Card>
          <CardHeader title="Informations" />

          {loading ? (
            <SkeletonRows />
          ) : (
            <form onSubmit={handleSubmit}>
              <CardBody
                className={css({
                  display: "grid",
                  gap: "4",
                })}
              >
                <Field label="Nom de l'entreprise" htmlFor="company-name">
                  <Input
                    id="company-name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                  />
                </Field>
                <div
                  className={css({
                    display: "grid",
                    gap: "4",
                    gridTemplateColumns: { base: "1fr", md: "1fr 1fr" },
                  })}
                >
                  <Field label="Taille" htmlFor="company-org-size">
                    <Select
                      id="company-org-size"
                      value={orgSize}
                      onChange={(event) => setOrgSize(event.target.value)}
                    >
                      <option value="">Non renseignée</option>
                      {orgSizeOptions.map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Secteur" htmlFor="company-org-type">
                    <Select
                      id="company-org-type"
                      value={orgType}
                      onChange={(event) => setOrgType(event.target.value)}
                    >
                      <option value="">Non renseigné</option>
                      {orgTypeOptions.map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>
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
        <Card>
          <CardHeader title="Synthèse" />
          <CardBody>
            <Meta
              items={[
                { label: "Identifiant", value: company?.id || "-" },
                { label: "Propriétaire", value: company?.owner_email || "-" },
                {
                  label: "Collaborateurs",
                  value: String(company?.member_count ?? "-"),
                },
                {
                  label: "Jetons",
                  value: String(company?.token_balance ?? "-"),
                },
              ]}
            />
          </CardBody>
        </Card>
      </div>
      {activeWorkspace && (
        <Card>
          <CardHeader
            title="Espace de travail"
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
                mode partagé : un champ pour inviter par email apparaîtra
                juste en dessous.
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
    </Page>
  );
};
