import React from "react";
import { Link } from "react-router-dom";
import { AlertTriangle } from "lucide-react";
import { css } from "styled-system/css";
import { useAuthStore } from "../../store/AuthStore";
import { Note } from "../ui/kit";

const linkStyle = css({
  textDecoration: "underline",
  fontWeight: "semibold",
  cursor: "pointer",
});

/** Non-blocking: only for 2FA users who never saw their recovery codes. */
export const RecoveryCodesBanner: React.FC<{ onGenerate?: () => void }> = ({
  onGenerate,
}) => {
  const user = useAuthStore((s) => s.user);
  if (!user?.totp_enabled || user.recovery_codes_generated) return null;
  return (
    <Note tone="warn" icon={AlertTriangle}>
      Vous n'avez pas de codes de récupération pour votre 2FA.{" "}
      {onGenerate ? (
        <button type="button" onClick={onGenerate} className={linkStyle}>
          Générer mes codes
        </button>
      ) : (
        <Link to="/settings" state={{ tab: "securite" }} className={linkStyle}>
          Générer mes codes
        </Link>
      )}
    </Note>
  );
};
