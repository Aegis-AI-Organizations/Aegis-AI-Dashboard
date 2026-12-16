import React from "react";
import { css } from "styled-system/css";
import { Button, Progress, text } from "./ui/kit";
import { ScanStatusBadge } from "./ui/ScanStatusBadge";
import { useScanPolling } from "../hooks/useScanPolling";
import { useScanStream } from "../hooks/useScanStream";
import { STATUS_DETAILS } from "../constants/scan";
import { ScanPipelineGraph } from "./ScanPipelineGraph";

interface ScanProgressTrackerProps {
  scanId: string;
  targetImage: string;
  initialStatus?: string;
  onReset: () => void;
  onScanUpdate?: () => void;
}

export const ScanProgressTracker: React.FC<ScanProgressTrackerProps> = ({
  scanId,
  targetImage,
  initialStatus = "PENDING",
  onReset,
  onScanUpdate,
}) => {
  const { scanStatus: pollingStatus } = useScanPolling(scanId, initialStatus);
  const streamUpdate = useScanStream(scanId);

  const [activeStatus, setActiveStatus] = React.useState(initialStatus);

  React.useEffect(() => {
    if (streamUpdate && streamUpdate.scan_id === scanId) {
      setActiveStatus(streamUpdate.status);
    }
  }, [streamUpdate, scanId]);

  React.useEffect(() => {
    if (pollingStatus && !streamUpdate) {
      setActiveStatus(pollingStatus);
    }
  }, [pollingStatus, streamUpdate]);

  const scanStatus = activeStatus;
  const currentStatusDetail =
    STATUS_DETAILS[scanStatus] || STATUS_DETAILS.PENDING;
  const isFinished = ["COMPLETED", "FAILED", "CANCELED"].includes(scanStatus);

  React.useEffect(() => {
    if (onScanUpdate) {
      onScanUpdate();
    }
  }, [scanStatus, onScanUpdate]);

  return (
    <div className={css({ display: "grid", gap: "4", minW: 0 })}>
      <div
        className={css({
          display: "flex",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "3",
        })}
      >
        <div className={css({ mr: "auto", minW: 0 })}>
          <h3 className={text.card}>
            {isFinished ? "Scan terminé" : "Scan en cours"}
          </h3>
          <p className={text.muted}>Cible : {targetImage}</p>
        </div>
        <span title={currentStatusDetail.description}>
          <ScanStatusBadge status={scanStatus} />
        </span>
      </div>
      <div className={css({ display: "grid", gap: "2" })}>
        <Progress
          label="Avancement du scan"
          value={currentStatusDetail.progress}
          tone={
            scanStatus === "COMPLETED"
              ? "success"
              : isFinished
                ? "danger"
                : "accent"
          }
        />
        <p className={text.help}>{currentStatusDetail.progress}% terminé</p>
      </div>
      <ScanPipelineGraph scanStatus={scanStatus} />
      {isFinished && (
        <Button block onClick={onReset}>
          Nouveau scan
        </Button>
      )}
    </div>
  );
};
