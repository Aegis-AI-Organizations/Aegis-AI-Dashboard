import { memo, useMemo } from "react";
import {
  Handle,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Bot, Monitor, Server, Target as TargetIcon } from "lucide-react";
import { css } from "styled-system/css";
import {
  PIPELINE_EDGES,
  PIPELINE_NODES,
  getPipelineState,
  type PipelineNodeId,
  type PipelineTone,
} from "../constants/pipeline";

interface ScanPipelineGraphProps {
  scanStatus: string;
}

interface PipelineFlowNodeData {
  [key: string]: unknown;
  label: string;
  description: string;
  active: boolean;
  tone: PipelineTone;
}

const NODE_ICONS: Record<PipelineNodeId, typeof Monitor> = {
  frontend: Monitor,
  api: Server,
  agent: Bot,
  target: TargetIcon,
};

const TONE_COLORS: Record<PipelineTone, string> = {
  idle: "var(--colors-line3)",
  active: "var(--colors-fg2)",
  success: "var(--colors-success-ink)",
  error: "var(--colors-danger-ink)",
};

const toneColor = (tone: PipelineTone, active: boolean) =>
  active ? TONE_COLORS[tone] : "var(--colors-line2)";

const hidden = css({ opacity: "0!" });

const PipelineNode = memo(
  ({ id, data }: NodeProps<Node<PipelineFlowNodeData>>) => {
    const Icon = NODE_ICONS[id as PipelineNodeId];
    return (
      <div
        title={data.description}
        style={{ borderColor: toneColor(data.tone, data.active) }}
        className={css({
          display: "grid",
          justifyItems: "center",
          gap: "2",
          w: "28",
          p: "3",
          border: "1px solid",
          borderRadius: "sm",
          bg: "surface",
          color: data.active ? "fg" : "muted",
          fontSize: "sm",
          fontWeight: "500",
        })}
      >
        <Handle type="target" position={Position.Left} className={hidden} />
        <Icon
          size={20}
          style={data.active ? { color: TONE_COLORS[data.tone] } : undefined}
        />
        <span>{data.label}</span>
        <Handle type="source" position={Position.Right} className={hidden} />
      </div>
    );
  },
);

const nodeTypes = { pipeline: PipelineNode };

const NODE_X_STEP = 160;

export const ScanPipelineGraph: React.FC<ScanPipelineGraphProps> = ({
  scanStatus,
}) => {
  const { activeNodes, activeEdges, tone } = getPipelineState(scanStatus);

  const nodes = useMemo<Node<PipelineFlowNodeData>[]>(
    () =>
      PIPELINE_NODES.map((definition, index) => ({
        id: definition.id,
        type: "pipeline",
        position: { x: index * NODE_X_STEP, y: 0 },
        draggable: false,
        selectable: false,
        data: {
          label: definition.label,
          description: definition.description,
          active: activeNodes.has(definition.id),
          tone,
        },
      })),
    [activeNodes, tone],
  );

  const edges = useMemo<Edge[]>(
    () =>
      PIPELINE_EDGES.map((definition) => {
        const active = activeEdges.has(definition.id);
        return {
          id: definition.id,
          source: definition.source,
          target: definition.target,
          animated: active && tone === "active",
          style: { stroke: toneColor(tone, active), strokeWidth: 1.5 },
        };
      }),
    [activeEdges, tone],
  );

  return (
    <div
      className={css({
        w: "full",
        h: "28",
        "& .react-flow": { bg: "transparent" },
      })}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        panOnDrag={false}
        zoomOnScroll={false}
        zoomOnPinch={false}
        zoomOnDoubleClick={false}
        preventScrolling={false}
        nodesConnectable={false}
        fitView
        fitViewOptions={{ padding: 0.05 }}
        minZoom={0.2}
        proOptions={{ hideAttribution: true }}
      />
    </div>
  );
};
