import React, { memo, useEffect, useMemo, useState } from "react";
import {
  Background,
  Controls,
  Handle,
  MiniMap,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  AlertTriangle,
  Box,
  Network,
  RefreshCw,
  Search,
  Server,
} from "lucide-react";
import { css, cx } from "styled-system/css";
import { useSearchParams } from "react-router-dom";
import { api } from "../api/Axios";
import {
  Badge,
  Button,
  Card,
  CardBody,
  EmptyState,
  Field,
  IconInput,
  Note,
  Page,
  PageHeader,
  Select,
  SkeletonRows,
  text,
} from "../components/ui/kit";
import { useAuthStore } from "../store/AuthStore";
import { useTopology, getNodeMatcher } from "../hooks/useTopology";
import { useTopologySSE } from "../hooks/useTopologySSE";
import { useCompanies } from "../hooks/useCompanies";
import type { Company } from "../hooks/useCompanies";
import type { TopologyGraphNode } from "../types/topology";
import type { Vulnerability } from "../types/vulnerability";

const nodeWidth = 250;
const containerColumnWidth = 320;
const containerRowGap = 150;
const containerTopOffset = 180;

interface FlowNodeData extends TopologyGraphNode {
  [key: string]: unknown;
  sourceHandles?: string[];
  targetHandles?: string[];
}

const buildHandleIds = (
  nodeId: string,
  count: number,
  prefix: "source" | "target",
) =>
  Array.from({ length: count }, (_, index) => `${prefix}-${nodeId}-${index}`);

const handleOffsetStyle = (
  count: number,
  index: number,
  anchor: "top" | "bottom",
) => {
  const slotCount = Math.max(count, 1);
  const left = ((index + 1) / (slotCount + 1)) * 100;

  return {
    left: `${left}%`,
    [anchor]: "-3px",
    transform: "translateX(-50%)",
  };
};

const TopologyNode = memo(({ data }: NodeProps<Node<FlowNodeData>>) => {
  const Icon = data.kind === "host" ? Server : Box;
  const sourceHandles = data.sourceHandles || [];
  const targetHandles = data.targetHandles || [];

  return (
    <div
      style={{ width: nodeWidth }}
      className={cx(
        css({
          bg: "panel",
          border: "1px solid {colors.line2}",
          borderRadius: "sm",
          color: "fg",
          fontFamily: "sans",
          transition: "border-color 160ms ease",
        }),
        // The handle color goes through xyflow variables: its stylesheet is
        // not layered and would win over a plain background.
        data.vulnerable &&
          css({
            borderColor: "dangerInk",
            "--xy-handle-background-color": "{colors.dangerInk}",
          }),
        data.highlighted &&
          css({
            outline: "2px solid {colors.dangerInk}",
            outlineOffset: "3px",
          }),
      )}
    >
      {targetHandles.length > 0 ? (
        targetHandles.map((handleId, index) => (
          <Handle
            key={handleId}
            id={handleId}
            type="target"
            position={Position.Top}
            style={handleOffsetStyle(targetHandles.length, index, "top")}
          />
        ))
      ) : (
        <Handle type="target" position={Position.Top} />
      )}
      <div
        className={css({
          display: "flex",
          alignItems: "center",
          gap: "2.5",
          px: "3",
          py: "2.5",
        })}
      >
        <span className={css({ color: "muted", flexShrink: 0 })}>
          <Icon size={16} />
        </span>
        <div className={css({ minW: "0", flex: "1" })}>
          <div
            className={css({
              fontWeight: "500",
              fontSize: "sm",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            })}
            title={data.label}
          >
            {data.label}
          </div>
          <div
            className={cx(
              text.help,
              css({
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }),
            )}
            title={data.subtitle}
          >
            {data.kind === "host" ? "Hôte" : "Conteneur"}
            {data.subtitle ? ` · ${data.subtitle}` : ""}
          </div>
        </div>
        {data.vulnerable && (
          <span
            className={css({
              display: "inline-flex",
              alignItems: "center",
              gap: "1",
              color: "dangerInk",
              fontSize: "xs",
              flexShrink: 0,
            })}
            title={`${data.vulnerabilityCount} vulnérabilité(s) détectée(s)`}
          >
            <AlertTriangle size={15} />
            {data.vulnerabilityCount}
          </span>
        )}
      </div>
      <div
        className={cx(
          text.help,
          css({
            display: "flex",
            justifyContent: "space-between",
            px: "3",
            py: "1.5",
            borderTop: "1px solid {colors.line}",
          }),
        )}
      >
        <span>
          Ports{" "}
          <b className={css({ color: "fg2", fontWeight: "500" })}>
            {data.ports.length || "-"}
          </b>
        </span>
        <span>
          Processus{" "}
          <b className={css({ color: "fg2", fontWeight: "500" })}>
            {data.processes.length || "-"}
          </b>
        </span>
      </div>
      {sourceHandles.length > 0 ? (
        sourceHandles.map((handleId, index) => (
          <Handle
            key={handleId}
            id={handleId}
            type="source"
            position={Position.Bottom}
            style={handleOffsetStyle(sourceHandles.length, index, "bottom")}
          />
        ))
      ) : (
        <Handle type="source" position={Position.Bottom} />
      )}
    </div>
  );
});

TopologyNode.displayName = "TopologyNode";

const nodeTypes = {
  topology: TopologyNode,
};

const matchEventToNodes = (
  nodes: TopologyGraphNode[],
  eventTarget: string | undefined,
) => {
  if (!eventTarget) {
    return [];
  }

  const normalizedTarget = eventTarget.toLowerCase();

  return nodes
    .filter((node) =>
      getNodeMatcher(node).some(
        (alias) =>
          alias === normalizedTarget ||
          normalizedTarget.includes(alias) ||
          alias.includes(normalizedTarget),
      ),
    )
    .map((node) => node.id);
};

export const Topology: React.FC = () => {
  const { user } = useAuthStore();
  const isInternalViewer = ["superadmin", "admin"].includes(user?.role || "");
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCompanyId = searchParams.get("workspace_id")?.trim() || "";
  const [companySearch, setCompanySearch] = useState("");
  const [selectedCompanyId, setSelectedCompanyId] = useState(
    initialCompanyId || user?.workspace_id || "",
  );
  const {
    companies,
    isLoading: isCompaniesLoading,
    error: companiesError,
  } = useCompanies(companySearch);
  const fallbackSelectedCompany = useMemo<Company | null>(() => {
    if (!selectedCompanyId) {
      return null;
    }

    if (selectedCompanyId === "all") {
      return {
        id: "all",
        name: "Toutes les entreprises",
        owner_email: "",
      };
    }

    return (
      companies.find((company) => company.id === selectedCompanyId) ?? {
        id: selectedCompanyId,
        name: selectedCompanyId,
        owner_email: "",
      }
    );
  }, [companies, selectedCompanyId]);
  const selectedCompany = useMemo(
    () => fallbackSelectedCompany,
    [fallbackSelectedCompany],
  );
  const companyOptions = useMemo(() => {
    if (!selectedCompany) {
      return companies;
    }

    if (selectedCompany.id === "all") {
      return companies;
    }

    if (companies.some((company) => company.id === selectedCompany.id)) {
      return companies;
    }

    return [selectedCompany, ...companies];
  }, [companies, selectedCompany]);
  const effectiveCompanyId = isInternalViewer
    ? selectedCompanyId || user?.workspace_id || undefined
    : undefined;
  const { nodes, edges, isLoading, error } = useTopology(effectiveCompanyId);
  const lastVulnerability = useTopologySSE();
  const [vulnerableNodes, setVulnerableNodes] = useState<
    Record<string, number>
  >({});
  const [highlightedNodes, setHighlightedNodes] = useState<Set<string>>(
    new Set(),
  );

  useEffect(() => {
    if (!user) {
      return;
    }

    if (!isInternalViewer) {
      setSelectedCompanyId(user.workspace_id);
      return;
    }

    if (initialCompanyId) {
      setSelectedCompanyId(initialCompanyId);
      return;
    }

    if (!selectedCompanyId) {
      setSelectedCompanyId(user.workspace_id);
    }
  }, [initialCompanyId, isInternalViewer, selectedCompanyId, user]);

  useEffect(() => {
    if (!isInternalViewer || !selectedCompanyId) {
      return;
    }

    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("workspace_id", selectedCompanyId);
    if (searchParams.get("workspace_id") !== selectedCompanyId) {
      setSearchParams(nextParams, { replace: true });
    }
  }, [isInternalViewer, searchParams, selectedCompanyId, setSearchParams]);

  useEffect(() => {
    if (!lastVulnerability || nodes.length === 0) {
      return;
    }

    let timeout: number | undefined;
    let isCancelled = false;

    const flashNodes = (ids: string[]) => {
      const uniqueIds = [...new Set(ids)];
      if (uniqueIds.length === 0 || isCancelled) {
        return;
      }

      setHighlightedNodes((current) => new Set([...current, ...uniqueIds]));

      timeout = window.setTimeout(() => {
        setHighlightedNodes((current) => {
          const next = new Set(current);
          uniqueIds.forEach((id) => next.delete(id));
          return next;
        });
      }, 4200);
    };

    const candidates = [
      lastVulnerability.nodeId,
      lastVulnerability.containerId,
      lastVulnerability.targetId,
      lastVulnerability.targetEndpoint,
    ];

    const enrichedEventMatches = candidates.flatMap((candidate) =>
      matchEventToNodes(nodes, candidate),
    );

    if (lastVulnerability.isVulnerabilityEvent) {
      const uniqueIds = [...new Set(enrichedEventMatches)];
      setVulnerableNodes((current) => {
        const next = { ...current };
        uniqueIds.forEach((id) => {
          next[id] = (next[id] || 0) + 1;
        });
        return next;
      });
      flashNodes(uniqueIds);
    }

    const shouldFetchScanVulnerabilities =
      lastVulnerability.scanId &&
      lastVulnerability.scanId !== "ping" &&
      lastVulnerability.status !== "HEARTBEAT";

    if (shouldFetchScanVulnerabilities) {
      api
        .get<Vulnerability[]>(
          `/scans/${lastVulnerability.scanId}/vulnerabilities`,
        )
        .then((response) => {
          if (isCancelled) {
            return;
          }

          const nextCounts: Record<string, number> = {};
          response.data.forEach((vulnerability) => {
            matchEventToNodes(nodes, vulnerability.target_endpoint).forEach(
              (nodeId) => {
                nextCounts[nodeId] = (nextCounts[nodeId] || 0) + 1;
              },
            );
          });

          const changedIds = Object.keys(nextCounts);
          setVulnerableNodes((current) => {
            const next = { ...current };
            Object.entries(nextCounts).forEach(([nodeId, count]) => {
              next[nodeId] = Math.max(next[nodeId] || 0, count);
            });
            return next;
          });
          flashNodes(changedIds);
        })
        .catch((err) => {
          console.error("Failed to refresh scan vulnerabilities:", err);
        });
    }

    return () => {
      isCancelled = true;
      if (timeout) {
        window.clearTimeout(timeout);
      }
    };
  }, [lastVulnerability, nodes]);

  useEffect(() => {
    setHighlightedNodes((current) => {
      const knownIds = new Set(nodes.map((node) => node.id));
      const next = new Set([...current].filter((id) => knownIds.has(id)));
      return next.size === current.size ? current : next;
    });
  }, [nodes]);

  useEffect(() => {
    setVulnerableNodes((current) => {
      const knownIds = new Set(nodes.map((node) => node.id));
      const next = Object.fromEntries(
        Object.entries(current).filter(([id]) => knownIds.has(id)),
      );
      return Object.keys(next).length === Object.keys(current).length
        ? current
        : next;
    });
  }, [nodes]);

  const flowNodes = useMemo<Node<FlowNodeData>[]>(() => {
    const hostOrder = nodes.filter((node) => node.kind === "host");
    const hostIndexes = new Map(
      hostOrder.map((host, index) => [host.id, index] as const),
    );
    const containersByHost = new Map<string, TopologyGraphNode[]>();
    const incomingCounts = new Map<string, number>();
    const outgoingCounts = new Map<string, number>();

    edges.forEach((edge) => {
      outgoingCounts.set(
        edge.source,
        (outgoingCounts.get(edge.source) || 0) + 1,
      );
      incomingCounts.set(
        edge.target,
        (incomingCounts.get(edge.target) || 0) + 1,
      );
    });

    nodes
      .filter((node) => node.kind === "container" && node.hostId)
      .forEach((node) => {
        const hostId = node.hostId!;
        const current = containersByHost.get(hostId) || [];
        current.push(node);
        containersByHost.set(hostId, current);
      });

    return nodes.map((node, index) => {
      const hostIndex =
        node.kind === "host"
          ? hostIndexes.get(node.id) ?? 0
          : hostIndexes.get(node.hostId || "") ?? index;

      const siblingIndex =
        node.kind === "host"
          ? 0
          : containersByHost
              .get(node.hostId || "")
              ?.findIndex((candidate) => candidate.id === node.id) ?? 0;

      const containerCount =
        containersByHost.get(node.hostId || "")?.length ?? 0;
      const containerColumns = Math.min(
        2,
        Math.max(1, Math.ceil(Math.sqrt(Math.max(containerCount, 1)))),
      );
      const clusterWidth = containerColumns * containerColumnWidth + 180;
      const clusterX = hostIndex * (clusterWidth + 100);
      const hostX = clusterX + (clusterWidth - nodeWidth) / 2;
      const containerX =
        clusterX +
        40 +
        (siblingIndex % containerColumns) * containerColumnWidth;
      const containerY =
        containerTopOffset +
        Math.floor(siblingIndex / containerColumns) * containerRowGap;
      const sourceHandles = buildHandleIds(
        node.id,
        outgoingCounts.get(node.id) || 0,
        "source",
      );
      const targetHandles = buildHandleIds(
        node.id,
        incomingCounts.get(node.id) || 0,
        "target",
      );

      return {
        id: node.id,
        type: "topology",
        initialWidth: 220,
        initialHeight: 84,
        sourcePosition: Position.Bottom,
        targetPosition: Position.Top,
        position: {
          x: node.kind === "host" ? hostX : containerX,
          y: node.kind === "host" ? 0 : containerY,
        },
        data: {
          ...node,
          vulnerable: Boolean(vulnerableNodes[node.id]),
          highlighted: highlightedNodes.has(node.id),
          vulnerabilityCount: vulnerableNodes[node.id] || 0,
          sourceHandles,
          targetHandles,
        },
      };
    });
  }, [edges, highlightedNodes, nodes, vulnerableNodes]);

  const flowEdges = useMemo<Edge[]>(() => {
    const sourceSlots = new Map<string, number>();
    const targetSlots = new Map<string, number>();

    return edges.map((edge) => {
      const sourceIndex = sourceSlots.get(edge.source) || 0;
      const targetIndex = targetSlots.get(edge.target) || 0;
      sourceSlots.set(edge.source, sourceIndex + 1);
      targetSlots.set(edge.target, targetIndex + 1);

      return {
        id: edge.id,
        type: "smoothstep",
        source: edge.source,
        target: edge.target,
        sourceHandle: `source-${edge.source}-${sourceIndex}`,
        targetHandle: `target-${edge.target}-${targetIndex}`,
        label: edge.label,
        animated:
          Boolean(vulnerableNodes[edge.source]) ||
          Boolean(vulnerableNodes[edge.target]),
        style: {
          stroke:
            vulnerableNodes[edge.source] || vulnerableNodes[edge.target]
              ? "var(--colors-danger-ink)"
              : "var(--colors-line3)",
          strokeWidth: 1.5,
        },
        labelStyle: { fill: "var(--colors-muted)", fontSize: 11 },
      };
    });
  }, [edges, vulnerableNodes]);

  return (
    <Page>
      <PageHeader
        title="Topologie"
        description="Carte interactive des hôtes, conteneurs et connexions réseau détectés."
        actions={
          <div
            className={css({ display: "flex", alignItems: "center", gap: "2" })}
          >
            {lastVulnerability ? (
              <Badge dot tone="critical">
                Temps réel actif · alerte reçue
              </Badge>
            ) : (
              <Badge live>Temps réel actif</Badge>
            )}
            {isInternalViewer && (
              <Button onClick={() => window.location.reload()}>
                <RefreshCw />
                Rafraîchir
              </Button>
            )}
          </div>
        }
      />

      <Card>
        {isInternalViewer && (
          <div
            className={css({
              display: "grid",
              gridTemplateColumns: {
                base: "minmax(0, 1fr)",
                sm: "repeat(2, minmax(0, 320px))",
              },
              gap: "3",
              p: "4",
              borderBottom: "1px solid {colors.line}",
            })}
          >
            <Field
              label="Rechercher une entreprise"
              htmlFor="topology-company-search"
            >
              <IconInput
                icon={Search}
                id="topology-company-search"
                type="search"
                value={companySearch}
                onChange={(event) => setCompanySearch(event.target.value)}
                placeholder="Rechercher une entreprise..."
              />
            </Field>
            <Field
              label="Entreprise consultée"
              htmlFor="topology-company"
              error={companiesError}
              help={
                isCompaniesLoading
                  ? "Chargement des entreprises..."
                  : selectedCompany?.name
                    ? `Entreprise active : ${selectedCompany.name}`
                    : "Aucune entreprise sélectionnée"
              }
            >
              <Select
                id="topology-company"
                value={selectedCompanyId}
                onChange={(event) => setSelectedCompanyId(event.target.value)}
              >
                {!selectedCompanyId && (
                  <option value="">Sélectionner une entreprise</option>
                )}
                <option value="all">Toutes les entreprises</option>
                {companyOptions.map((company) => (
                  <option key={company.id} value={company.id}>
                    {company.name}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        )}

        {isLoading ? (
          <SkeletonRows rows={6} label="Chargement de la topologie..." />
        ) : error ? (
          <CardBody>
            <Note tone="danger">{error}</Note>
          </CardBody>
        ) : nodes.length === 0 ? (
          <EmptyState
            icon={Network}
            title="Aucune topologie détectée pour cette entreprise."
          >
            Lancez un scan ou changez d&apos;entreprise pour afficher les hôtes,
            conteneurs et connexions détectés.
          </EmptyState>
        ) : (
          <div
            className={css({
              h: { base: "68vh", md: "calc(100vh - 300px)" },
              minH: { base: "420px", md: "480px" },
              "--xy-background-color": "{colors.bg}",
              "--xy-handle-background-color": "{colors.muted}",
              "--xy-handle-border-color": "{colors.panel}",
              "--xy-edge-label-background-color": "{colors.bg}",
              "--xy-minimap-background-color": "{colors.panel}",
              "--xy-controls-button-background-color": "{colors.panel}",
              "--xy-controls-button-background-color-hover":
                "{colors.surface2}",
              "--xy-controls-button-color": "{colors.fg2}",
              "--xy-controls-button-color-hover": "{colors.fg}",
              "--xy-controls-button-border-color": "{colors.line2}",
              "--xy-controls-box-shadow": "0 0 0 1px {colors.line2}",
            })}
          >
            <ReactFlow
              nodes={flowNodes}
              edges={flowEdges}
              nodeTypes={nodeTypes}
              colorMode="dark"
              fitView
              minZoom={0.25}
              maxZoom={1.8}
              panOnDrag
              nodesDraggable
              proOptions={{ hideAttribution: true }}
            >
              <Background color="var(--colors-line2)" gap={20} />
              <Controls />
              <MiniMap
                nodeColor={(node) =>
                  (node.data as FlowNodeData).vulnerable
                    ? "var(--colors-danger-ink)"
                    : "var(--colors-faint)"
                }
                maskColor="var(--colors-scrim)"
                pannable
                zoomable
              />
            </ReactFlow>
          </div>
        )}
      </Card>
    </Page>
  );
};
