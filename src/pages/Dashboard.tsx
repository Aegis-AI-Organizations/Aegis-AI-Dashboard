import React, { useEffect, useRef, useState } from "react";
import { LaunchpadForm } from "../components/LaunchpadForm";
import { useAgentStatus } from "../hooks/useAgentStatus";
import { useScans } from "../hooks/useScans";
import {
  ChevronRight,
  ExternalLink,
  RadioTower,
  ShieldAlert,
} from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

import { config } from "../config";
import { startOnboardingTour } from "../lib/onboardingTour";
import { useAuthStore } from "../store/AuthStore";
import { useOnboardingStore } from "../store/OnboardingStore";
import { formatScanTargetName } from "../utils/scanDisplay";

import { css } from "styled-system/css";
import { button } from "styled-system/recipes";
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  Dialog,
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
  const [showTrailer, setShowTrailer] = useState(false);

  // Read the post-registration flag once on mount, then clear the history
  // state so a refresh never replays the trailer.
  useEffect(() => {
    if (
      (location.state as { justRegistered?: boolean } | null)?.justRegistered
    ) {
      setShowTrailer(true);
      navigate(".", { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Tracks whether Escape is physically held, so starting the tour after the
  // trailer → intro sequence can wait for its keyup. Capture phase: runs
  // before the Dialog's own window keydown handler, so the ref is set by the
  // time any dialog in the sequence closes.
  const escapeHeldRef = useRef(false);
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") escapeHeldRef.current = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "Escape") escapeHeldRef.current = false;
    };
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
    };
  }, []);

  const closeTrailer = () => {
    setShowTrailer(false);
    const role = user?.role ?? "viewer";
    // The trailer hands off to the intro screen, not the tour directly: it
    // is the intro's closing (skip, finish, or Escape) that must start the
    // tour, so the escape-keyup guard is attached to that handoff instead.
    useOnboardingStore.getState().openIntro(() => {
      if (escapeHeldRef.current) {
        // The tour's window keyup listener must not see the keyup of the
        // Escape that closed the dialog (it would cancel the tour): start
        // only once it has been dispatched, however long the key is held.
        const onKeyUp = (e: KeyboardEvent) => {
          if (e.key !== "Escape") return;
          window.removeEventListener("keyup", onKeyUp);
          startOnboardingTour(role);
        };
        window.addEventListener("keyup", onKeyUp);
      } else {
        // Click on "Passer" / "Commencer la visite guidée": no pending
        // keyup to race against.
        startOnboardingTour(role);
      }
    });
  };

  const canScan = ["admin", "superadmin", "owner", "operateur"].includes(
    user?.role || "",
  );
  const agentInstallDocsUrl = `${config.docsBaseUrl.replace(
    /\/$/,
    "",
  )}/docs/Agent/install-infrastructure`;

  const canManageAgents = ["superadmin", "admin", "owner"].includes(
    user?.role || "",
  );

  const checklistItems = [
    canManageAgents && {
      key: "deploy-agent",
      label: "Déployer un agent",
      done: agentSummary.total_agents > 0,
      action: (
        <a
          href={agentInstallDocsUrl}
          target="_blank"
          rel="noreferrer"
          className={button({ variant: "secondary", size: "sm" })}
        >
          Déployer un agent
          <ExternalLink aria-hidden="true" />
        </a>
      ),
    },
    canScan && {
      key: "first-scan",
      label: "Lancer un premier scan",
      done: scans.length > 0,
      action:
        agentSummary.total_agents === 0 ? (
          <span className={css({ fontSize: "xs", color: "muted" })}>
            Nécessite un agent connecté
          </span>
        ) : (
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
  ].filter(Boolean) as Array<{
    key: string;
    label: string;
    done: boolean;
    action: React.ReactNode;
  }>;

  const checklistReady =
    !isLoading && !isAgentStatusLoading && !error && !agentStatusError;
  const visibleChecklistItems = checklistItems.filter((item) => !item.done);

  // Take the top 3 most recent scans
  const recentScans = scans.slice(0, 3);

  const handleScanClick = (scanId: string) => {
    navigate("/vulnerabilities", { state: { openScanId: scanId } });
  };

  return (
    <Page>
      <Dialog
        open={showTrailer}
        onClose={closeTrailer}
        title="Bienvenue sur Aegis AI"
        size="full"
        closeLabel="Passer"
      >
        <video
          src="/onboarding-trailer.mp4"
          autoPlay
          muted
          playsInline
          onEnded={closeTrailer}
          className={css({
            w: "full",
            h: "full",
            objectFit: "cover",
            bg: "black",
          })}
        />
      </Dialog>

      <PageHeader
        title="Tableau de bord"
        description="Vue d'ensemble de votre sécurité et de vos pentests."
      />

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
                <a
                  href={agentInstallDocsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className={button({ variant: "secondary" })}
                >
                  Déployer son premier agent
                  <ExternalLink aria-hidden="true" />
                </a>
              }
            >
              Installez un agent sur votre infrastructure pour découvrir ce qui
              peut être testé.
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

      {checklistReady &&
        checklistItems.length > 0 &&
        visibleChecklistItems.length > 0 && (
          <Card>
            <CardHeader
              title="Pour bien démarrer"
              sub="Quelques étapes pour profiter pleinement d'Aegis AI."
            />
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
