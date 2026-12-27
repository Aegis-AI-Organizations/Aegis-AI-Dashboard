import React, { useEffect, useState } from "react";
import { LaunchpadForm } from "../components/LaunchpadForm";
import { useAgentStatus } from "../hooks/useAgentStatus";
import { useScans } from "../hooks/useScans";
import { ChevronRight, RadioTower, ShieldAlert } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

import { useWorkspaces } from "../hooks/useWorkspaces";
import { startOnboardingTour } from "../lib/onboardingTour";
import {
  dismissOnboardingChecklist,
  hasOnboardingProgress,
  isOnboardingChecklistDismissed,
} from "../lib/onboardingProgress";
import { useAuthStore } from "../store/AuthStore";
import { useOnboardingStore } from "../store/OnboardingStore";
import { formatScanTargetName } from "../utils/scanDisplay";

import { css } from "styled-system/css";
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  Dot,
  EmptyState,
  Kpi,
  Note,
  Page,
  PageHeader,
  SkeletonRows,
  text,
} from "../components/ui/kit";
import { ScanStatusBadge } from "../components/ui/ScanStatusBadge";

const formatDate = (date: string | null | undefined, fallback: string) =>
  date
    ? new Intl.DateTimeFormat("fr-FR", {
        dateStyle: "short",
        timeStyle: "short",
      }).format(new Date(date))
    : fallback;

const withDot = css({ display: "inline-flex", alignItems: "center", gap: "2" });

export const Dashboard: React.FC = () => {
  const { scans, isLoading, error, refetch } = useScans();
  const {
    summary: agentSummary,
    isLoading: isAgentStatusLoading,
    error: agentStatusError,
  } = useAgentStatus();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const location = useLocation();
  const { workspaces, isLoading: isWorkspacesLoading } = useWorkspaces();
  const [checklistDismissed, setChecklistDismissed] = useState(() =>
    isOnboardingChecklistDismissed(user?.id),
  );

  // Read the post-registration flag once on mount, then clear the history
  // state so a refresh never replays the trailer. The tour itself is only
  // ever started by the intro's own "Commencer la visite guidée" button, not
  // by this handoff, so there is nothing further to chain here.
  useEffect(() => {
    if (
      (location.state as { justRegistered?: boolean } | null)?.justRegistered
    ) {
      useOnboardingStore
        .getState()
        .openTrailer(() => useOnboardingStore.getState().openIntro());
      navigate(".", { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const canScan = ["admin", "superadmin", "owner", "operateur"].includes(
    user?.role || "",
  );
  // Mirrors the isOwner / canManageClientAgents split on the /agents page:
  // only these roles have anything to see there, so only they get the
  // "État des agents" card and its "Déployer son premier agent" link.
  const canManageAgents = ["owner", "admin", "superadmin"].includes(
    user?.role || "",
  );

  const isOwner = user?.role === "owner";

  // The full "getting started" journey, from creating a team to generating
  // a first report. Only owners go through this (admins/superadmins manage
  // client companies instead, not a company of their own to onboard).
  const checklistItems: Array<{
    key: string;
    label: string;
    done: boolean;
    action: React.ReactNode;
  }> = !isOwner
    ? []
    : [
        {
          key: "team",
          label: "Créer ou sélectionner une équipe",
          done: workspaces.length > 0,
          action: (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate("/company-settings")}
            >
              Paramètres de l'entreprise
            </Button>
          ),
        },
        {
          key: "token",
          label: "Récupérer un token d'installation",
          done:
            agentSummary.total_agents > 0 ||
            hasOnboardingProgress(user?.id, "tokenGenerated"),
          action: (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate("/agents")}
            >
              Générer un token
            </Button>
          ),
        },
        {
          key: "install-agent",
          label: "Installer le premier agent",
          done: agentSummary.total_agents > 0,
          action: (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate("/agents")}
            >
              Voir les instructions
            </Button>
          ),
        },
        {
          key: "verify-agent",
          label: "Vérifier la connexion de l'agent",
          done: agentSummary.active_agents > 0,
          action: (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate("/agents")}
            >
              Vérifier mes agents
            </Button>
          ),
        },
        {
          key: "first-scan",
          label: "Lancer un premier scan",
          done: scans.length > 0,
          action: (
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                startOnboardingTour(user?.role ?? "viewer", {
                  startAt: "new-scan",
                })
              }
            >
              Voir comment faire
            </Button>
          ),
        },
        {
          key: "view-finding",
          label: "Consulter une faille détectée",
          done: hasOnboardingProgress(user?.id, "viewedFinding"),
          action: (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate("/vulnerabilities")}
            >
              Voir mes scans
            </Button>
          ),
        },
        {
          key: "download-report",
          label: "Générer un rapport PDF",
          done: hasOnboardingProgress(user?.id, "reportDownloaded"),
          action: (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate("/vulnerabilities")}
            >
              Voir mes scans
            </Button>
          ),
        },
      ];

  const checklistReady =
    !isLoading &&
    !isAgentStatusLoading &&
    !isWorkspacesLoading &&
    !error &&
    !agentStatusError;
  const visibleChecklistItems = checklistItems.filter((item) => !item.done);

  // Take the top 3 most recent scans
  const recentScans = scans.slice(0, 3);

  const handleScanClick = (scanId: string) => {
    navigate("/vulnerabilities", { state: { openScanId: scanId } });
  };

  return (
    <Page>
      <PageHeader
        title="Tableau de bord"
        description="Vue d'ensemble de votre sécurité et de vos pentests."
      />

      {canManageAgents && (
        <section
          aria-label="État des agents"
          className={css({ display: "grid", gap: "3" })}
        >
          <h2 className={text.card}>État des agents</h2>
          {isAgentStatusLoading ? (
            <Card>
              <SkeletonRows rows={2} label="Chargement des agents..." />
            </Card>
          ) : agentStatusError ? (
            <Note tone="danger">
              Impossible de charger l&apos;état des agents.
            </Note>
          ) : agentSummary.total_agents === 0 ? (
            <Card>
              <EmptyState
                icon={RadioTower}
                title="Aucun agent connecté"
                actions={
                  <Button
                    variant="secondary"
                    onClick={() => navigate("/agents")}
                  >
                    Déployer son premier agent
                  </Button>
                }
              >
                Installez un agent sur votre infrastructure pour découvrir ce
                qui peut être testé.
              </EmptyState>
            </Card>
          ) : (
            <div
              className={css({
                display: "grid",
                gap: "4",
                gridTemplateColumns: {
                  base: "repeat(2, minmax(0, 1fr))",
                  lg: "repeat(4, minmax(0, 1fr))",
                },
              })}
            >
              <Kpi label="Agents déployés" value={agentSummary.total_agents} />
              <Kpi
                label={
                  <span className={withDot}>
                    <Dot live={agentSummary.active_agents > 0} />
                    <span>Actifs</span>
                  </span>
                }
                value={agentSummary.active_agents}
              />
              <Kpi
                label={
                  <span className={withDot}>
                    <Dot
                      tone={agentSummary.inactive_agents > 0 ? "warn" : "off"}
                    />
                    <span>Inactifs</span>
                  </span>
                }
                value={agentSummary.inactive_agents}
              />
              <Kpi
                label="Dernière remontée"
                value={
                  <span
                    className={css({
                      display: "block",
                      fontSize: { base: "md", md: "xl" },
                      letterSpacing: "normal",
                      lineHeight: "30px",
                      whiteSpace: "nowrap",
                    })}
                  >
                    {formatDate(agentSummary.last_seen, "Aucune remontée")}
                  </span>
                }
              />
            </div>
          )}
        </section>
      )}

      {checklistReady &&
        checklistItems.length > 0 &&
        visibleChecklistItems.length > 0 &&
        !checklistDismissed && (
          <Card>
            <CardHeader
              title="Pour bien démarrer"
              sub={`${checklistItems.length - visibleChecklistItems.length}/${
                checklistItems.length
              } étapes complétées`}
            >
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  dismissOnboardingChecklist(user?.id);
                  setChecklistDismissed(true);
                }}
              >
                Masquer
              </Button>
            </CardHeader>
            <CardBody>
              <div className={css({ display: "grid", gap: "3" })}>
                {checklistItems.map((item) => (
                  <div
                    key={item.key}
                    className={css({
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "3",
                      maxW: "560px",
                      opacity: item.done ? 0.5 : 1,
                    })}
                  >
                    <span className={withDot}>
                      <Dot tone={item.done ? "success" : "off"} />
                      <span>{item.label}</span>
                    </span>
                    {!item.done && item.action}
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>
        )}

      <div
        className={css({
          display: "grid",
          gap: "4",
          alignItems: "start",
          gridTemplateColumns: {
            base: "minmax(0, 1fr)",
            lg: "repeat(2, minmax(0, 1fr))",
          },
        })}
      >
        {canScan && !isAgentStatusLoading && agentSummary.total_agents > 0 && (
          <Card data-tour="new-scan">
            <CardHeader
              title="Nouvelle analyse"
              sub="Choisissez les composants à tester, ou lancez sur toute la topologie."
            />
            <CardBody>
              <LaunchpadForm onScanUpdate={refetch} />
            </CardBody>
          </Card>
        )}

        <Card data-tour="recent-scans">
          <CardHeader title="Derniers pentests">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/vulnerabilities")}
            >
              Voir tout l'historique
              <ChevronRight />
            </Button>
          </CardHeader>
          {isLoading && recentScans.length === 0 ? (
            <SkeletonRows />
          ) : error ? (
            <CardBody>
              <Note tone="danger">
                Impossible de charger les derniers scans.
              </Note>
            </CardBody>
          ) : recentScans.length === 0 ? (
            <EmptyState icon={ShieldAlert} title="Aucun scan récent trouvé.">
              Lancez une analyse depuis le formulaire.
            </EmptyState>
          ) : (
            recentScans.map((scan) => (
              <button
                type="button"
                key={scan.id}
                onClick={() => handleScanClick(scan.id)}
                className={css({
                  w: "full",
                  display: "flex",
                  alignItems: "center",
                  gap: "3",
                  px: "4",
                  py: "3",
                  textAlign: "left",
                  borderBottom: "1px solid {colors.line}",
                  _last: { borderBottom: "0" },
                  _hover: { bg: "tint" },
                })}
              >
                <span className={css({ flex: "1", minW: 0 })}>
                  <span
                    className={css({
                      display: "block",
                      fontSize: "13.5px",
                      fontWeight: "500",
                      truncate: true,
                    })}
                  >
                    {formatScanTargetName(scan)}
                  </span>
                  <span
                    className={css({
                      display: "block",
                      fontSize: "xs",
                      color: "muted",
                      truncate: true,
                    })}
                  >
                    {formatDate(scan.started_at, "Date inconnue")}
                    {" · "}
                    <span className={css({ fontFamily: "mono" })}>
                      {scan.id.split("-")[0]}
                    </span>
                    {scan.company_name && ` · ${scan.company_name}`}
                  </span>
                </span>
                <ScanStatusBadge status={scan.status} />
                <ChevronRight size={16} className={css({ color: "faint" })} />
              </button>
            ))
          )}
        </Card>
      </div>
    </Page>
  );
};
