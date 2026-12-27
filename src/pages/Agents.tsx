import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Copy,
  RefreshCw,
  Search,
  Server,
} from "lucide-react";
import { css } from "styled-system/css";
import { api } from "../api/Axios";
import { useExpiringToken } from "../hooks/useExpiringToken";
import { markOnboardingProgress } from "../lib/onboardingProgress";
import { useAuthStore } from "../store/AuthStore";
import { AgentsTable, type Agent } from "../components/agents/AgentsTable";
import {
  AgentTokenCard,
  type TokenMessage,
} from "../components/agents/AgentTokenCard";
import { ConfirmationModal } from "../components/ui/ConfirmationModal";
import {
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  CodeBlock,
  EmptyState,
  IconInput,
  Note,
  Page,
  PageHeader,
  SkeletonRows,
  Table,
  text,
} from "../components/ui/kit";

type ManagedCompany = {
  id: string;
  name: string;
  owner_email?: string;
};

const getApiErrorMessage = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { error?: unknown } } })
    .response?.data?.error;
  return typeof message === "string" ? message : fallback;
};

const RefreshButton: React.FC<{ loading: boolean; onClick: () => void }> = ({
  loading,
  onClick,
}) => (
  <Button size="sm" onClick={onClick} disabled={loading}>
    <RefreshCw className={loading ? css({ animation: "spin" }) : undefined} />
    Actualiser
  </Button>
);

const clientColumns = css({
  display: "grid",
  gridTemplateColumns: {
    base: "minmax(0, 1fr)",
    lg: "minmax(0, 1fr) minmax(0, 2fr)",
  },
  alignItems: "start",
  gap: "5",
});

type DeployMethodId = "linux" | "docker" | "k8s";

const DEPLOY_METHODS: Array<{
  id: DeployMethodId;
  name: string;
  sub: string;
  description: string;
  cmd: (token: string) => string;
}> = [
  {
    id: "linux",
    name: "Linux",
    sub: "Linux Systemd",
    description:
      "Lancez la commande suivante sur votre hôte Linux pour installer et démarrer automatiquement le service de l'agent. Le token est affiché une seule fois et valable 20 minutes ; les agents déjà déployés ne sont pas affectés.",
    cmd: (token) =>
      `curl -fsSL "https://api.aegis-ai.fr/install.sh?token=${token}" | sudo bash`,
  },
  {
    id: "docker",
    name: "Docker",
    sub: "Conteneur Docker",
    description:
      "Lancez la commande suivante sur un hôte équipé de Docker pour démarrer l'agent en conteneur. Le token est affiché une seule fois et valable 20 minutes ; les agents déjà déployés ne sont pas affectés.",
    cmd: (token) =>
      `docker run -d --read-only --cap-drop=ALL -e DEPLOYMENT_TOKEN="${token}" -e AGENT_SECRET_FILE_OVERRIDE=/var/lib/aegis-agent/agent_secret.json --mount type=volume,src=aegis-agent-state,dst=/var/lib/aegis-agent --mount type=bind,src=/var/run/docker.sock,dst=/var/run/docker.sock,readonly ghcr.io/aegis-ai-organizations/aegis-ai-agent:latest`,
  },
  {
    id: "k8s",
    name: "Kubernetes",
    sub: "Chart Helm",
    description:
      "Installez un DaemonSet sur chaque nœud du cluster avec Helm, depuis le dépôt Aegis-AI-Agent. Le token est affiché une seule fois et valable 20 minutes ; les agents déjà déployés ne sont pas affectés.",
    cmd: (token) =>
      `helm install aegis-agent ./Aegis-AI-Agent/chart --set-string token="${token}"`,
  },
];

export const Agents: React.FC = () => {
  const { user } = useAuthStore();
  const isOwner = user?.role === "owner";
  const canManageClientAgents = ["admin", "superadmin"].includes(
    user?.role || "",
  );
  const location = useLocation();
  const highlightAgentId = location.state?.highlightAgentId as
    | string
    | undefined;

  const [ownerAgents, setOwnerAgents] = useState<Agent[]>([]);
  const [ownerAgentsLoading, setOwnerAgentsLoading] = useState(false);
  const [ownerAgentsError, setOwnerAgentsError] = useState<string | null>(null);
  const [ownerTokenLoading, setOwnerTokenLoading] = useState<
    "rotate" | "revoke" | null
  >(null);
  const [ownerTokenMessage, setOwnerTokenMessage] =
    useState<TokenMessage | null>(null);
  const [rotatedOwnerToken, setRotatedOwnerToken] = useState("");
  const [rotatedOwnerTokenExpiresAt, setRotatedOwnerTokenExpiresAt] = useState<
    string | null
  >(null);
  const [deployMethod, setDeployMethod] = useState<DeployMethodId>("linux");
  const [confirmingOwnerRevoke, setConfirmingOwnerRevoke] = useState(false);

  const [managedCompanies, setManagedCompanies] = useState<ManagedCompany[]>(
    [],
  );
  const [companySearch, setCompanySearch] = useState("");
  const [selectedCompanyId, setSelectedCompanyId] = useState("");
  const [companiesLoading, setCompaniesLoading] = useState(false);
  const [companiesError, setCompaniesError] = useState<string | null>(null);
  const [clientAgents, setClientAgents] = useState<Agent[]>([]);
  const [clientAgentsLoading, setClientAgentsLoading] = useState(false);
  const [clientAgentsError, setClientAgentsError] = useState<string | null>(
    null,
  );
  const [clientTokenLoading, setClientTokenLoading] = useState<
    "rotate" | "revoke" | null
  >(null);
  const [clientTokenMessage, setClientTokenMessage] =
    useState<TokenMessage | null>(null);
  const [rotatedClientToken, setRotatedClientToken] = useState("");
  const [rotatedClientTokenExpiresAt, setRotatedClientTokenExpiresAt] =
    useState<string | null>(null);

  const selectedCompany = useMemo(
    () => managedCompanies.find((company) => company.id === selectedCompanyId),
    [managedCompanies, selectedCompanyId],
  );

  const fetchOwnerAgents = useCallback(async () => {
    setOwnerAgentsLoading(true);
    setOwnerAgentsError(null);
    try {
      const { data } = await api.get<{ agents: Agent[] }>("/agents");
      setOwnerAgents(data.agents || []);
    } catch (error: unknown) {
      setOwnerAgentsError(
        getApiErrorMessage(error, "Impossible de charger la liste des agents"),
      );
    } finally {
      setOwnerAgentsLoading(false);
    }
  }, []);

  const fetchManagedCompanies = useCallback(
    async (search: string, currentCompanyId: string) => {
      setCompaniesLoading(true);
      setCompaniesError(null);
      try {
        const { data } = await api.get<ManagedCompany[]>(
          `/admin/companies?search=${encodeURIComponent(search)}`,
        );
        setManagedCompanies(data || []);
        if (!currentCompanyId && data?.length) {
          setSelectedCompanyId(data[0].id);
        } else if (
          currentCompanyId &&
          !data?.some((company) => company.id === currentCompanyId)
        ) {
          setSelectedCompanyId(data?.[0]?.id || "");
        }
      } catch (error: unknown) {
        setManagedCompanies([]);
        setCompaniesError(
          getApiErrorMessage(
            error,
            "Impossible de charger les entreprises clientes",
          ),
        );
      } finally {
        setCompaniesLoading(false);
      }
    },
    [],
  );

  const fetchClientAgents = useCallback(async (workspaceId: string) => {
    setClientAgentsLoading(true);
    setClientAgentsError(null);
    try {
      const { data } = await api.get<{ agents: Agent[] }>(
        `/agents?workspace_id=${encodeURIComponent(workspaceId)}`,
      );
      setClientAgents(data.agents || []);
    } catch (error: unknown) {
      setClientAgentsError(
        getApiErrorMessage(
          error,
          "Impossible de charger les agents de cette entreprise",
        ),
      );
    } finally {
      setClientAgentsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOwner) {
      fetchOwnerAgents();
    }
  }, [fetchOwnerAgents, isOwner]);

  useEffect(() => {
    if (canManageClientAgents) {
      fetchManagedCompanies("", "");
    }
  }, [canManageClientAgents, fetchManagedCompanies]);

  useEffect(() => {
    if (canManageClientAgents && selectedCompanyId) {
      setClientAgents([]);
      fetchClientAgents(selectedCompanyId);
      setRotatedClientToken("");
      setRotatedClientTokenExpiresAt(null);
      setClientTokenMessage(null);
    }
  }, [canManageClientAgents, fetchClientAgents, selectedCompanyId]);

  const rotateOwnerToken = async () => {
    setOwnerTokenLoading("rotate");
    setOwnerTokenMessage(null);
    try {
      const { data } = await api.post<{
        agent_token?: string;
        agent_token_expires_at?: string;
      }>("/companies/me/agent-token/rotate");
      if (data?.agent_token) {
        setRotatedOwnerToken(data.agent_token);
        setRotatedOwnerTokenExpiresAt(data?.agent_token_expires_at ?? null);
        setOwnerTokenMessage({
          type: "success",
          text: "Nouveau token généré. Copiez-le maintenant.",
        });
        markOnboardingProgress(user?.id, "tokenGenerated");
      }
    } catch (error: unknown) {
      setOwnerTokenMessage({
        type: "error",
        text: getApiErrorMessage(error, "Impossible de régénérer le token"),
      });
    } finally {
      setOwnerTokenLoading(null);
    }
  };

  const revokeOwnerToken = async () => {
    setOwnerTokenLoading("revoke");
    setOwnerTokenMessage(null);
    try {
      await api.post("/companies/me/agent-token/revoke");
      setRotatedOwnerToken("");
      setRotatedOwnerTokenExpiresAt(null);
      setOwnerTokenMessage({
        type: "success",
        text: "Token agent révoqué.",
      });
    } catch (error: unknown) {
      setOwnerTokenMessage({
        type: "error",
        text: getApiErrorMessage(error, "Impossible de révoquer le token"),
      });
    } finally {
      setOwnerTokenLoading(null);
    }
  };

  const copyOwnerToken = async () => {
    if (!rotatedOwnerToken) return;
    await navigator.clipboard.writeText(rotatedOwnerToken);
    setOwnerTokenMessage({ type: "success", text: "Token copié." });
  };

  const rotateClientToken = async () => {
    if (!selectedCompanyId) return;
    setClientTokenLoading("rotate");
    setClientTokenMessage(null);
    try {
      const { data } = await api.post<{
        agent_token?: string;
        agent_token_expires_at?: string;
      }>(`/admin/companies/${selectedCompanyId}/agent-token/rotate`);
      if (data?.agent_token) {
        setRotatedClientToken(data.agent_token);
        setRotatedClientTokenExpiresAt(data?.agent_token_expires_at ?? null);
        setClientTokenMessage({
          type: "success",
          text: "Token client régénéré.",
        });
      }
    } catch (error: unknown) {
      setClientTokenMessage({
        type: "error",
        text: getApiErrorMessage(
          error,
          "Impossible de régénérer le token client",
        ),
      });
    } finally {
      setClientTokenLoading(null);
    }
  };

  const revokeClientToken = async () => {
    if (!selectedCompanyId) return;
    setClientTokenLoading("revoke");
    setClientTokenMessage(null);
    try {
      await api.post(
        `/admin/companies/${selectedCompanyId}/agent-token/revoke`,
      );
      setRotatedClientToken("");
      setRotatedClientTokenExpiresAt(null);
      setClientTokenMessage({
        type: "success",
        text: "Token agent client révoqué.",
      });
    } catch (error: unknown) {
      setClientTokenMessage({
        type: "error",
        text: getApiErrorMessage(
          error,
          "Impossible de révoquer le token client",
        ),
      });
    } finally {
      setClientTokenLoading(null);
    }
  };

  const copyClientToken = async () => {
    if (!rotatedClientToken) return;
    await navigator.clipboard.writeText(rotatedClientToken);
    setClientTokenMessage({ type: "success", text: "Token client copié." });
  };

  const activeDeployMethod =
    DEPLOY_METHODS.find((method) => method.id === deployMethod) ??
    DEPLOY_METHODS[0];
  const deployCommand = activeDeployMethod.cmd(rotatedOwnerToken);
  const { isExpired, remainingLabel } = useExpiringToken(
    rotatedOwnerTokenExpiresAt,
  );

  const copyDeployCommand = async () => {
    await navigator.clipboard.writeText(deployCommand);
    setOwnerTokenMessage({
      type: "success",
      text: "Commande copiée dans le presse-papiers.",
    });
  };

  return (
    <Page>
      <PageHeader
        title="Agents"
        description="Gérez les agents déployés et leurs tokens d'installation."
      />

      {isOwner && (
        <>
          <Card>
            <CardHeader
              title="Agents déployés"
              sub="L'état des agents Aegis qui collectent des données sur votre infrastructure."
            >
              <RefreshButton
                loading={ownerAgentsLoading}
                onClick={fetchOwnerAgents}
              />
            </CardHeader>
            {ownerAgents.length === 0 && ownerAgentsLoading ? (
              <SkeletonRows />
            ) : ownerAgentsError ? (
              <CardBody>
                <Note tone="danger" icon={AlertCircle}>
                  {ownerAgentsError}
                </Note>
              </CardBody>
            ) : ownerAgents.length === 0 ? (
              <EmptyState icon={Server} title="Aucun agent déployé">
                Installez l'agent sur vos serveurs pour commencer à collecter
                des données.
              </EmptyState>
            ) : (
              <AgentsTable
                agents={ownerAgents}
                highlightId={highlightAgentId}
              />
            )}
          </Card>

          <Card className={css({ display: "flex", flexDirection: "column" })}>
            <CardHeader
              title="Commande de déploiement automatique"
              sub={activeDeployMethod.sub}
            />
            <CardBody
              className={css({
                display: "grid",
                alignContent: "start",
                gap: "3",
                flex: "1",
              })}
            >
              <div className={css({ display: "flex", gap: "2" })}>
                {DEPLOY_METHODS.map((method) => (
                  <Button
                    key={method.id}
                    variant={method.id === deployMethod ? "secondary" : "ghost"}
                    size="sm"
                    aria-pressed={method.id === deployMethod}
                    onClick={() => {
                      setDeployMethod(method.id);
                      setOwnerTokenMessage(null);
                    }}
                  >
                    {method.name}
                  </Button>
                ))}
              </div>
              <p className={text.muted}>{activeDeployMethod.description}</p>
              {rotatedOwnerToken ? (
                <>
                  <CodeBlock>{deployCommand}</CodeBlock>
                  <Button
                    className={css({ justifySelf: "start" })}
                    onClick={copyDeployCommand}
                  >
                    <Copy />
                    Copier la commande
                  </Button>
                  <div
                    className={css({
                      display: "grid",
                      gap: "2",
                      pt: "3",
                      mt: "1",
                      borderTop: "1px solid {colors.line2}",
                    })}
                  >
                    <p className={text.muted}>
                      Token agent brut, pour un usage hors de cette commande :
                    </p>
                    <CodeBlock>{rotatedOwnerToken}</CodeBlock>
                    {isExpired ? (
                      <Note tone="warn" icon={AlertCircle}>
                        Token expiré, générez-en un nouveau.
                      </Note>
                    ) : remainingLabel !== null ? (
                      <Note tone="warn" icon={Clock}>
                        Expire dans {remainingLabel}
                      </Note>
                    ) : null}
                    <Button
                      variant="ghost"
                      size="sm"
                      className={css({ justifySelf: "start" })}
                      onClick={copyOwnerToken}
                    >
                      <Copy />
                      Copier le token
                    </Button>
                  </div>
                </>
              ) : (
                <Note tone="warn" icon={AlertCircle}>
                  Aucun token n'a encore été généré dans cette session : par
                  sécurité, il n'est affiché qu'une seule fois, reste valable 20
                  minutes et ne peut pas être relu ensuite. Générez-en un pour
                  obtenir votre commande d'installation. Les agents déjà
                  déployés ne sont pas affectés par l'expiration, la rotation ou
                  la révocation d'un token.
                </Note>
              )}
              <div
                aria-live="polite"
                className={css({ _empty: { display: "none" } })}
              >
                {ownerTokenMessage && (
                  <Note
                    tone={
                      ownerTokenMessage.type === "success"
                        ? "success"
                        : "danger"
                    }
                    icon={
                      ownerTokenMessage.type === "success"
                        ? CheckCircle2
                        : AlertCircle
                    }
                  >
                    {ownerTokenMessage.text}
                  </Note>
                )}
              </div>
            </CardBody>
            <CardFooter>
              {rotatedOwnerToken ? (
                <>
                  <Button
                    variant="primary"
                    onClick={rotateOwnerToken}
                    loading={ownerTokenLoading === "rotate"}
                    disabled={ownerTokenLoading !== null}
                  >
                    {ownerTokenLoading !== "rotate" && <RefreshCw />}
                    Régénérer
                  </Button>
                  <Button
                    onClick={() => setConfirmingOwnerRevoke(true)}
                    loading={ownerTokenLoading === "revoke"}
                    disabled={ownerTokenLoading !== null}
                  >
                    Révoquer
                  </Button>
                </>
              ) : (
                <Button
                  variant="primary"
                  onClick={rotateOwnerToken}
                  loading={ownerTokenLoading === "rotate"}
                  disabled={ownerTokenLoading !== null}
                >
                  {ownerTokenLoading !== "rotate" && <RefreshCw />}
                  Générer un token
                </Button>
              )}
            </CardFooter>
          </Card>

          <ConfirmationModal
            isOpen={confirmingOwnerRevoke}
            onClose={() => setConfirmingOwnerRevoke(false)}
            onConfirm={revokeOwnerToken}
            title="Révoquer le token"
            message="Le token actuel ne sera plus valable. Vous devrez en générer un nouveau pour vos agents."
            confirmText="Confirmer la révocation"
          />
        </>
      )}

      {canManageClientAgents && (
        <div className={clientColumns}>
          <Card>
            <CardHeader
              title="Agents des entreprises clientes"
              sub="Consultez les agents déployés et gérez le token d'installation d'une entreprise cliente."
            />
            <CardBody className={css({ display: "grid", gap: "3" })}>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  fetchManagedCompanies(companySearch, selectedCompanyId);
                }}
                className={css({ display: "flex", gap: "2" })}
              >
                <IconInput
                  icon={Search}
                  wrapperClassName={css({ flex: "1", minW: "0" })}
                  aria-label="Rechercher une entreprise cliente"
                  value={companySearch}
                  onChange={(event) => setCompanySearch(event.target.value)}
                  placeholder="Rechercher une entreprise cliente..."
                />
                <Button type="submit" loading={companiesLoading}>
                  Rechercher
                </Button>
              </form>
              {companiesError && (
                <Note tone="danger" icon={AlertCircle}>
                  {companiesError}
                </Note>
              )}
              {managedCompanies.length === 0 && !companiesLoading && (
                <p className={text.muted}>Aucune entreprise trouvée.</p>
              )}
            </CardBody>
            {managedCompanies.length === 0 && companiesLoading ? (
              <SkeletonRows />
            ) : (
              managedCompanies.length > 0 && (
                <div
                  className={css({
                    maxH: { base: "300px", lg: "560px" },
                    overflowY: "auto",
                    borderTop: "1px solid {colors.line}",
                  })}
                >
                  <Table>
                    <thead>
                      <tr>
                        <th>Entreprises</th>
                      </tr>
                    </thead>
                    <tbody>
                      {managedCompanies.map((company) => (
                        <tr key={company.id}>
                          <td className={css({ p: "0!" })}>
                            <button
                              type="button"
                              aria-pressed={company.id === selectedCompanyId}
                              onClick={() => setSelectedCompanyId(company.id)}
                              className={css({
                                display: "block",
                                w: "full",
                                px: "4",
                                py: "2.5",
                                textAlign: "left",
                                cursor: "pointer",
                                overflowWrap: "anywhere",
                                bg:
                                  company.id === selectedCompanyId
                                    ? "tint2"
                                    : "transparent",
                                _focusVisible: { outlineOffset: "-2px" },
                              })}
                            >
                              <span
                                className={css({
                                  display: "block",
                                  color: "fg",
                                  fontWeight: "500",
                                })}
                              >
                                {company.name}
                              </span>
                              <span
                                className={css({
                                  display: "block",
                                  fontSize: "xs",
                                  color: "muted",
                                })}
                              >
                                {company.owner_email || company.id}
                              </span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              )
            )}
          </Card>

          <div
            className={css({
              display: "grid",
              gridTemplateColumns: "minmax(0, 1fr)",
              gap: "5",
            })}
          >
            <Card>
              <CardHeader
                title={selectedCompany?.name || "Sélectionnez une entreprise"}
                sub={
                  selectedCompany && (
                    <span className={text.mono}>{selectedCompany.id}</span>
                  )
                }
              >
                {selectedCompanyId && (
                  <RefreshButton
                    loading={clientAgentsLoading}
                    onClick={() => fetchClientAgents(selectedCompanyId)}
                  />
                )}
              </CardHeader>
              {clientAgents.length === 0 && clientAgentsLoading ? (
                <SkeletonRows />
              ) : clientAgentsError ? (
                <CardBody>
                  <Note tone="danger" icon={AlertCircle}>
                    {clientAgentsError}
                  </Note>
                </CardBody>
              ) : !selectedCompanyId ? (
                <EmptyState icon={Server} title="Aucune entreprise choisie">
                  Sélectionnez une entreprise pour afficher ses agents.
                </EmptyState>
              ) : clientAgents.length === 0 ? (
                <EmptyState icon={Server} title="Aucun agent">
                  Aucun agent enregistré pour cette entreprise.
                </EmptyState>
              ) : (
                <AgentsTable agents={clientAgents} />
              )}
            </Card>

            {selectedCompany && (
              <AgentTokenCard
                key={selectedCompany.id}
                title="Token agent client"
                sub={selectedCompany.name}
                description="Le token n'est affiché qu'une seule fois, juste après sa génération, et reste valable 20 minutes. Les agents déjà enregistrés ne sont pas affectés par la rotation ni par l'expiration."
                token={rotatedClientToken}
                expiresAt={rotatedClientTokenExpiresAt}
                message={clientTokenMessage}
                loading={clientTokenLoading}
                labelSuffix="client"
                revokeWarning={`Le token actuel de ${selectedCompany.name} ne sera plus valable. Il faudra en générer un nouveau pour ses agents.`}
                onRotate={rotateClientToken}
                onRevoke={revokeClientToken}
                onCopy={copyClientToken}
              />
            )}
          </div>
        </div>
      )}
    </Page>
  );
};
