import React, { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Copy,
  RefreshCw,
} from "lucide-react";
import { css } from "styled-system/css";
import {
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  CodeBlock,
  Note,
} from "../ui/kit";
import { ConfirmationModal } from "../ui/ConfirmationModal";
import { useExpiringToken } from "../../hooks/useExpiringToken";

export type TokenMessage = { type: "success" | "error"; text: string };

interface AgentTokenCardProps {
  title: string;
  sub?: string;
  description: string;
  token: string;
  /** ISO expiry of the freshly generated token; drives the live countdown. */
  expiresAt?: string | null;
  message: TokenMessage | null;
  loading: "rotate" | "revoke" | null;
  /** Added to the button labels, e.g. "client". */
  labelSuffix?: string;
  revokeWarning: string;
  onRotate: () => void;
  onRevoke: () => void;
  onCopy: () => void;
}

export const AgentTokenCard: React.FC<AgentTokenCardProps> = ({
  title,
  sub,
  description,
  token,
  expiresAt = null,
  message,
  loading,
  labelSuffix = "",
  revokeWarning,
  onRotate,
  onRevoke,
  onCopy,
}) => {
  const [confirming, setConfirming] = useState(false);
  const suffix = labelSuffix ? ` ${labelSuffix}` : "";
  const { isExpired, remainingLabel } = useExpiringToken(expiresAt ?? null);

  return (
    <Card className={css({ display: "flex", flexDirection: "column" })}>
      <CardHeader title={title} sub={sub} />
      <CardBody
        className={css({
          display: "grid",
          alignContent: "start",
          gap: "3",
          flex: "1",
        })}
      >
        <p className={css({ fontSize: "sm", color: "muted", maxW: "70ch" })}>
          {description}
        </p>
        {token && (
          <>
            <CodeBlock>{token}</CodeBlock>
            {isExpired ? (
              <Note tone="warn" icon={AlertCircle}>
                Token expiré, générez-en un nouveau.
              </Note>
            ) : remainingLabel !== null ? (
              <Note tone="warn" icon={Clock}>
                Expire dans {remainingLabel}
              </Note>
            ) : null}
            <Button className={css({ justifySelf: "start" })} onClick={onCopy}>
              <Copy />
              Copier token{suffix}
            </Button>
          </>
        )}
        <div
          aria-live="polite"
          className={css({ _empty: { display: "none" } })}
        >
          {message && (
            <Note
              tone={message.type === "success" ? "success" : "danger"}
              icon={message.type === "success" ? CheckCircle2 : AlertCircle}
            >
              {message.text}
            </Note>
          )}
        </div>
      </CardBody>
      <CardFooter className={css({ flexWrap: "wrap" })}>
        <Button
          variant="primary"
          onClick={onRotate}
          loading={loading === "rotate"}
          disabled={loading !== null}
        >
          {loading !== "rotate" && <RefreshCw />}
          {token ? `Régénérer${suffix}` : `Générer un token${suffix}`}
        </Button>
        {token && (
          <Button
            onClick={() => setConfirming(true)}
            loading={loading === "revoke"}
            disabled={loading !== null}
          >
            Révoquer{suffix}
          </Button>
        )}
      </CardFooter>
      <ConfirmationModal
        isOpen={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={onRevoke}
        title="Révoquer le token"
        message={revokeWarning}
        confirmText="Confirmer la révocation"
      />
    </Card>
  );
};
