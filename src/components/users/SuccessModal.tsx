import React from "react";
import { CheckCircle2, Copy, Mail } from "lucide-react";
import { css } from "styled-system/css";
import { Button, CodeBlock, Dialog, Meta, Note, text } from "../ui/kit";

export const SuccessModal: React.FC<{ data: any; onClose: () => void }> = ({
  data,
  onClose,
}) => {
  const isInvitation = data.type === "user_invitation";
  const token = isInvitation ? "" : data.deployment_token;

  return (
    <Dialog
      open
      onClose={onClose}
      dismissible={false}
      size="md"
      title={isInvitation ? "Invitation envoyée" : "Entreprise créée"}
      description={
        isInvitation
          ? `Une invitation a été envoyée à ${data.user_email}.`
          : `L'entreprise ${data.company_name} a été provisionnée.`
      }
      footer={
        token ? (
          <>
            <Button onClick={onClose}>Terminer</Button>
            <Button
              variant="primary"
              onClick={() => navigator.clipboard.writeText(token)}
            >
              <Copy />
              Copier le token
            </Button>
          </>
        ) : (
          <Button variant="primary" onClick={onClose}>
            Terminer
          </Button>
        )
      }
    >
      {isInvitation ? (
        <Note tone="success" icon={CheckCircle2}>
          Le collaborateur pourra définir son mot de passe depuis le lien reçu
          par email.
        </Note>
      ) : token ? (
        <div className={css({ display: "grid", gap: "1.5" })}>
          <h3
            className={css({ fontSize: "sm", fontWeight: "500", color: "fg2" })}
          >
            Token de déploiement
          </h3>
          <CodeBlock>{token}</CodeBlock>
        </div>
      ) : (
        <Note tone="success" icon={Mail}>
          <h3 className={css({ fontWeight: "500", color: "fg", mb: "1" })}>
            Invitation première connexion
          </h3>
          <p>
            Un email d'activation a été envoyé à {data.owner_email}. Le token
            agent sera affiché une seule fois après la création du mot de passe.
          </p>
        </Note>
      )}
      {!isInvitation && (
        <Meta
          items={[
            {
              label: "ID entreprise",
              value: <span className={text.mono}>{data.company_id}</span>,
            },
            {
              label: "ID propriétaire",
              value: <span className={text.mono}>{data.owner_id}</span>,
            },
          ]}
        />
      )}
    </Dialog>
  );
};
