import React, { useState } from "react";
import { Copy, Download } from "lucide-react";
import { css } from "styled-system/css";
import { Button, Note, text } from "../ui/kit";

interface RecoveryCodesPanelProps {
  codes: string[];
  onDone: () => void;
}

export const RecoveryCodesPanel: React.FC<RecoveryCodesPanelProps> = ({
  codes,
  onDone,
}) => {
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(codes.join("\n"));
    setCopied(true);
  };

  const handleDownload = () => {
    const blob = new Blob([codes.join("\n") + "\n"], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "aegis-codes-de-recuperation.txt";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className={css({ display: "grid", gap: "4" })}>
      <Note tone="warn">
        Conservez ces codes en lieu sûr. Chacun ne peut être utilisé qu'une
        seule fois et ils ne seront plus affichés ensuite.
      </Note>
      <ul
        aria-label="Codes de récupération"
        className={css({
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          gap: "2",
          listStyle: "none",
          m: "0",
          p: "0",
        })}
      >
        {codes.map((code) => (
          <li key={code}>
            <code className={text.mono}>{code}</code>
          </li>
        ))}
      </ul>
      <div className={css({ display: "flex", gap: "2", flexWrap: "wrap" })}>
        <Button type="button" onClick={handleCopy}>
          <Copy />
          {copied ? "Copié" : "Copier"}
        </Button>
        <Button type="button" onClick={handleDownload}>
          <Download />
          Télécharger .txt
        </Button>
      </div>
      <label
        className={css({ display: "flex", alignItems: "center", gap: "2" })}
      >
        <input
          type="checkbox"
          checked={saved}
          onChange={(e) => setSaved(e.target.checked)}
        />
        J'ai enregistré mes codes
      </label>
      <div>
        <Button
          type="button"
          variant="primary"
          disabled={!saved}
          onClick={onDone}
        >
          Terminer
        </Button>
      </div>
    </div>
  );
};
