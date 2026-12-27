import type { ScanStatusResponse } from "../types/scan";

const topologyPrefix = "topology:";
const minioPrefix = "minio:";

export const formatScanTargetName = (
  scan: Pick<ScanStatusResponse, "target_image" | "target_label">,
) => {
  const label = scan.target_label?.trim();
  if (label) return label;

  const targetImage = scan.target_image?.trim();
  if (!targetImage) return "Cible inconnue";

  // Scans created outside the "Image personnalisée" form (e.g. the infra
  // reference-scenario script) can point directly at a MinIO object key
  // with no target_label, so there is no real image name to recover here.
  if (targetImage.toLowerCase().startsWith(minioPrefix)) {
    return "Analyse d'image personnalisée";
  }

  if (!targetImage.toLowerCase().startsWith(topologyPrefix)) {
    return targetImage;
  }

  const topologyTarget = targetImage.slice(topologyPrefix.length).trim();
  if (!topologyTarget || topologyTarget.toLowerCase() === "all") {
    return "Topologie complète";
  }

  const selectionMatch = topologyTarget.match(/^selection:(\d+)$/i);
  const targetCount = selectionMatch
    ? Number(selectionMatch[1])
    : topologyTarget.split(",").filter((item) => item.trim()).length;

  if (targetCount <= 0) return "Topologie complète";
  if (targetCount === 1) return "Topologie - 1 cible";
  return `Topologie - ${targetCount} cibles`;
};
