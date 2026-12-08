import React from "react";
import { BadgeCheck, Eye, HelpCircle } from "lucide-react";
import { Badge } from "./kit";
import type {
  ProofLevel,
  VulnerabilitySource,
} from "../../types/vulnerability";

interface ProofBadgeProps {
  proofLevel?: ProofLevel | "";
  source?: VulnerabilitySource | "";
  className?: string;
}

// Proof contract v1.0.0 levels (Aegis-AI-Proto/docs/fr/proof-contract.md §4).
const PROOF_CONFIG = {
  exploited: {
    label: "Exploitée",
    hint: "Le flag de seeding a été extrait de la cible.",
    Icon: BadgeCheck,
    tone: "success",
  },
  detected: {
    label: "Détectée",
    hint: "Un outil a observé la vulnérabilité, sans extraction prouvée.",
    Icon: Eye,
    tone: "low",
  },
  unverified: {
    label: "Non vérifiée",
    hint: "Hypothèse de l'agent IA, sans trace d'outil vérifiable.",
    Icon: HelpCircle,
    tone: "info",
  },
} as const;

const SOURCE_LABELS: Record<VulnerabilitySource, string> = {
  "worker-pentest": "Worker Pentest",
  "agent-crew": "Agent IA",
};

export const ProofBadge: React.FC<ProofBadgeProps> = ({
  proofLevel,
  source,
  className = "",
}) => {
  // Findings saved before the proof contract carry no proof level.
  if (!proofLevel || !(proofLevel in PROOF_CONFIG)) {
    return null;
  }

  const { label, hint, Icon, tone } = PROOF_CONFIG[proofLevel];
  const title = source ? `${hint} Source : ${SOURCE_LABELS[source]}.` : hint;

  return (
    <Badge tone={tone} title={title} className={className}>
      <Icon />
      {label}
    </Badge>
  );
};
