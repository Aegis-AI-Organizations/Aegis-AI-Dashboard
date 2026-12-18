import React, { useState } from "react";
import { AlertCircle, Check, Play } from "lucide-react";
import { useCreateScan } from "../hooks/useCreateScan";
import { formatTopologyPort, useTopology } from "../hooks/useTopology";
import { ScanProgressTracker } from "./ScanProgressTracker";
import { css } from "styled-system/css";
import { Button, Field, Input, Note, SkeletonRows, text } from "./ui/kit";

interface LaunchpadFormProps {
  onScanUpdate?: () => void;
}

export const LaunchpadForm: React.FC<LaunchpadFormProps> = ({
  onScanUpdate,
}) => {
  const [selectedTargetIds, setSelectedTargetIds] = useState<Set<string>>(
    new Set(),
  );
  const [activeTargetLabel, setActiveTargetLabel] = useState("Topologie");
  const [activeScanId, setActiveScanId] = useState<string | null>(null);
  const [initialStatus, setInitialStatus] = useState<string>("PENDING");
  const [mode, setMode] = useState<"topology" | "custom">("topology");
  const [customImage, setCustomImage] = useState("");
  const [showRegistry, setShowRegistry] = useState(false);
  const [registryHost, setRegistryHost] = useState("");
  const [registryUsername, setRegistryUsername] = useState("");
  const [registryPassword, setRegistryPassword] = useState("");

  const { createScan, isLoading, error } = useCreateScan();
  const {
    nodes,
    isLoading: isTopologyLoading,
    error: topologyError,
  } = useTopology();

  const hosts = nodes.filter((node) => node.kind === "host");
  const containers = nodes.filter((node) => node.kind === "container");
  const selectedCount = selectedTargetIds.size;
  const isCustom = mode === "custom";
  const customImageRef = customImage.trim();
  const canSubmit = isCustom
    ? !isLoading && customImageRef.length > 0
    : !isLoading && !isTopologyLoading && containers.length > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCustom) {
      if (!customImageRef) return;
      const host = registryHost.trim();
      const data = await createScan({
        customImage: {
          image: customImageRef,
          ...(host
            ? {
                registry: {
                  host,
                  username: registryUsername.trim(),
                  password: registryPassword,
                },
              }
            : {}),
        },
      });
      if (data) {
        setActiveTargetLabel(customImageRef);
        setActiveScanId(data.scan_id);
        setInitialStatus(data.status || "PENDING");
        onScanUpdate?.();
      }
      return;
    }
    const targetNodeIds = [...selectedTargetIds];
    const selectedNames = containers
      .filter((node) => selectedTargetIds.has(node.id))
      .map((node) => node.label.trim())
      .filter(Boolean)
      .sort();
    const targetLabel = targetNodeIds.length
      ? selectedNames.length === 1
        ? selectedNames[0]
        : selectedNames.length <= 3
          ? selectedNames.join(", ")
          : `${targetNodeIds.length} cibles sélectionnées`
      : "Topologie complète";
    const data = await createScan({ targetNodeIds, targetLabel });

    if (data) {
      setActiveTargetLabel(targetLabel);
      setActiveScanId(data.scan_id);
      setInitialStatus(data.status || "PENDING");
      onScanUpdate?.();
    }
  };

  const handleReset = () => {
    setActiveScanId(null);
    setSelectedTargetIds(new Set());
    setActiveTargetLabel("Topologie");
    setInitialStatus("PENDING");
    setCustomImage("");
    setRegistryHost("");
    setRegistryUsername("");
    setRegistryPassword("");
    setShowRegistry(false);
  };

  const toggleTarget = (targetId: string) => {
    setSelectedTargetIds((current) => {
      const next = new Set(current);
      if (next.has(targetId)) {
        next.delete(targetId);
      } else {
        next.add(targetId);
      }
      return next;
    });
  };

  const selectAllTargets = () => {
    setSelectedTargetIds(new Set(containers.map((node) => node.id)));
  };

  const clearTargets = () => {
    setSelectedTargetIds(new Set());
  };

  if (activeScanId) {
    return (
      <ScanProgressTracker
        scanId={activeScanId}
        targetImage={activeTargetLabel}
        initialStatus={initialStatus}
        onReset={handleReset}
        onScanUpdate={onScanUpdate}
      />
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className={css({ display: "flex", gap: "2", pb: "3" })}>
        <Button
          variant={isCustom ? "ghost" : "secondary"}
          size="sm"
          aria-pressed={!isCustom}
          onClick={() => setMode("topology")}
          disabled={isLoading}
        >
          Topologie
        </Button>
        <Button
          variant={isCustom ? "secondary" : "ghost"}
          size="sm"
          aria-pressed={isCustom}
          onClick={() => setMode("custom")}
          disabled={isLoading}
        >
          Image personnalisée
        </Button>
      </div>

      {isCustom ? (
        <div
          className={css({
            display: "grid",
            gap: "3",
            pt: "3",
            borderTop: "1px solid {colors.line}",
          })}
        >
          <Field
            label="Référence de l'image"
            htmlFor="custom-image-ref"
            help="Ex. gitea/gitea:1.22 ou registre.exemple.com/equipe/app:1.0"
          >
            <Input
              id="custom-image-ref"
              type="text"
              value={customImage}
              onChange={(e) => setCustomImage(e.target.value)}
              disabled={isLoading}
              autoComplete="off"
              spellCheck={false}
              required
            />
          </Field>
          <Button
            variant="ghost"
            size="sm"
            aria-expanded={showRegistry}
            onClick={() => setShowRegistry((v) => !v)}
            disabled={isLoading}
          >
            Registre privé ?
          </Button>
          {showRegistry && (
            <div className={css({ display: "grid", gap: "3" })}>
              <Field label="Hôte du registre" htmlFor="custom-registry-host">
                <Input
                  id="custom-registry-host"
                  type="text"
                  value={registryHost}
                  onChange={(e) => setRegistryHost(e.target.value)}
                  disabled={isLoading}
                  autoComplete="off"
                />
              </Field>
              <Field
                label="Utilisateur du registre"
                htmlFor="custom-registry-username"
              >
                <Input
                  id="custom-registry-username"
                  type="text"
                  value={registryUsername}
                  onChange={(e) => setRegistryUsername(e.target.value)}
                  disabled={isLoading}
                  autoComplete="off"
                />
              </Field>
              <Field
                label="Mot de passe du registre"
                htmlFor="custom-registry-password"
              >
                <Input
                  id="custom-registry-password"
                  type="password"
                  value={registryPassword}
                  onChange={(e) => setRegistryPassword(e.target.value)}
                  disabled={isLoading}
                  autoComplete="new-password"
                />
              </Field>
            </div>
          )}
        </div>
      ) : (
        <>
          <div
            className={css({
              display: "flex",
              alignItems: "center",
              gap: "2",
              pb: "3",
              borderBottom: "1px solid {colors.line}",
            })}
          >
            <div className={css({ mr: "auto" })}>
              <p className={css({ fontWeight: "500", fontSize: "sm" })}>
                Topologie détectée
              </p>
              <p className={text.help}>
                {hosts.length} hôte{hosts.length > 1 ? "s" : ""},{" "}
                {containers.length} conteneur{containers.length > 1 ? "s" : ""}
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={selectAllTargets}
              disabled={isLoading || containers.length === 0}
            >
              Tout cibler
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={clearTargets}
              disabled={isLoading || selectedCount === 0}
            >
              Vider
            </Button>
          </div>

          <div className={css({ maxH: "80", overflowY: "auto", mx: "-4" })}>
            {isTopologyLoading ? (
              <SkeletonRows label="Chargement de la topologie..." />
            ) : topologyError ? (
              <div className={css({ p: "4" })}>
                <Note tone="danger">{topologyError}</Note>
              </div>
            ) : containers.length === 0 ? (
              <p className={`${text.muted} ${css({ p: "4" })}`}>
                Aucune cible exploitable n'a encore été remontée par les agents.
              </p>
            ) : (
              containers.map((node) => {
                const selected = selectedTargetIds.has(node.id);
                const host = hosts.find((item) => item.id === node.hostId);
                const ports = [...node.exposedPorts, ...node.ports]
                  .map(formatTopologyPort)
                  .filter(Boolean)
                  .slice(0, 3);
                const details = [
                  node.image || node.subtitle || "Image inconnue",
                  host?.label,
                  ports.join(", "),
                ].filter(Boolean);

                return (
                  <button
                    type="button"
                    key={node.id}
                    aria-pressed={selected}
                    onClick={() => toggleTarget(node.id)}
                    disabled={isLoading}
                    className={css({
                      w: "full",
                      display: "flex",
                      alignItems: "center",
                      gap: "3",
                      px: "4",
                      py: "2.5",
                      textAlign: "left",
                      borderBottom: "1px solid {colors.line}",
                      bg: selected ? "tint" : "transparent",
                      _hover: { bg: "tint" },
                      _disabled: { opacity: 0.6 },
                    })}
                  >
                    <span
                      aria-hidden="true"
                      className={css({
                        display: "grid",
                        placeItems: "center",
                        w: "16px",
                        h: "16px",
                        flexShrink: 0,
                        borderRadius: "4px",
                        border: "1px solid {colors.line3}",
                        bg: selected ? "fg" : "transparent",
                        color: "bg",
                      })}
                    >
                      {selected && <Check size={12} strokeWidth={3} />}
                    </span>
                    <span className={css({ minW: 0 })}>
                      <span
                        className={css({
                          display: "block",
                          fontSize: "13.5px",
                          fontWeight: "500",
                          truncate: true,
                        })}
                      >
                        {node.label}
                      </span>
                      <span
                        className={css({
                          display: "block",
                          fontFamily: "mono",
                          fontSize: "xs",
                          color: "muted",
                          truncate: true,
                        })}
                      >
                        {details.join(" · ")}
                      </span>
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </>
      )}

      <div className={css({ display: "grid", gap: "3", pt: "4" })}>
        <p className={text.muted}>
          {isCustom
            ? "L'image sera récupérée, déployée dans un bac à sable isolé et testée."
            : selectedCount > 1
              ? `${selectedCount} cibles seront clonées et testées.`
              : selectedCount === 1
                ? "1 cible sera clonée et testée."
                : "Aucune cible sélectionnée : le scan utilisera toute la topologie disponible."}
        </p>
        {error && (
          <Note tone="danger" icon={AlertCircle}>
            {error}
          </Note>
        )}
        <Button
          type="submit"
          variant="primary"
          block
          loading={isLoading}
          disabled={!canSubmit}
        >
          {!isLoading && <Play />}
          {isLoading ? "Lancement..." : "Lancer le scan"}
        </Button>
      </div>
    </form>
  );
};
