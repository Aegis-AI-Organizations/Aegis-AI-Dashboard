import React, { useId, useState } from "react";
import { css, cx } from "styled-system/css";
import { api } from "../../api/Axios";
import { Button, Dialog, Field, Input, Note, text } from "../ui/kit";

const LICENSE_PLANS = [
  {
    id: "starter",
    name: "Starter",
    price: "99 €",
    tokens: 200,
    description: "La toute petite startup (1-2 scans/mois).",
  },
  {
    id: "pro",
    name: "Pro",
    price: "249 €",
    tokens: 600,
    description: "PME tech standard. Intégrations Slack/Jira.",
  },
  {
    id: "scale",
    name: "Scale / Business",
    price: "699 €",
    tokens: 2000,
    description: "Scale-ups, ETI, nombreuses API.",
  },
];

export const CreateCompanyModal: React.FC<{
  onClose: () => void;
  onSuccess: (data: any) => void;
}> = ({ onClose, onSuccess }) => {
  const id = useId();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    company_name: "",
    owner_name: "",
    owner_email: "",
    plan_id: "pro",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.post("/companies/onboard", formData);
      onSuccess({
        ...data,
        company_name: formData.company_name,
        owner_email: formData.owner_email,
      });
    } catch (err: any) {
      setError(err.response?.data?.error || "Erreur lors de l'onboarding");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      dismissible={false}
      size="lg"
      title="Nouvelle entreprise"
      description="Configurez une nouvelle entreprise et son compte propriétaire."
      footer={
        <>
          <Button onClick={onClose}>Annuler</Button>
          <Button
            type="submit"
            form={`${id}-form`}
            variant="primary"
            loading={loading}
          >
            Finaliser l'onboarding
          </Button>
        </>
      }
    >
      <form
        id={`${id}-form`}
        onSubmit={handleSubmit}
        className={css({ display: "grid", gap: "4" })}
      >
        <Field label="Nom de l'entreprise" htmlFor={`${id}-company`}>
          <Input
            id={`${id}-company`}
            data-autofocus=""
            required
            value={formData.company_name}
            onChange={(e) =>
              setFormData({ ...formData, company_name: e.target.value })
            }
            placeholder="ex: Global CyberSec Inc."
          />
        </Field>
        <div
          className={css({
            display: "grid",
            gridTemplateColumns: {
              base: "minmax(0, 1fr)",
              md: "repeat(2, minmax(0, 1fr))",
            },
            gap: "4",
          })}
        >
          <Field label="Nom du propriétaire" htmlFor={`${id}-owner`}>
            <Input
              id={`${id}-owner`}
              required
              value={formData.owner_name}
              onChange={(e) =>
                setFormData({ ...formData, owner_name: e.target.value })
              }
              placeholder="Nom complet"
            />
          </Field>
          <Field label="Email du propriétaire" htmlFor={`${id}-email`}>
            <Input
              id={`${id}-email`}
              required
              type="email"
              value={formData.owner_email}
              onChange={(e) =>
                setFormData({ ...formData, owner_email: e.target.value })
              }
              placeholder="Email professionnel"
            />
          </Field>
        </div>

        <fieldset className={css({ minW: 0 })}>
          <legend
            className={css({
              mb: "1.5",
              fontSize: "sm",
              fontWeight: "500",
              color: "fg2",
            })}
          >
            Plan de licence
          </legend>
          <div
            className={css({
              display: "grid",
              gridTemplateColumns: {
                base: "minmax(0, 1fr)",
                md: "repeat(3, minmax(0, 1fr))",
              },
              gap: "2.5",
            })}
          >
            {LICENSE_PLANS.map((plan) => (
              <label
                key={plan.id}
                className={cx(
                  css({
                    position: "relative",
                    display: "grid",
                    gap: "1.5",
                    alignContent: "start",
                    p: "3.5",
                    borderRadius: "sm",
                    border: "1px solid",
                    cursor: "pointer",
                    "&:has(:focus-visible)": {
                      outline: "2px solid {colors.fg2}",
                      outlineOffset: "2px",
                    },
                  }),
                  formData.plan_id === plan.id
                    ? css({ borderColor: "fg2", bg: "tint2" })
                    : css({
                        borderColor: "line2",
                        _hover: { borderColor: "line3" },
                      }),
                )}
              >
                <input
                  type="radio"
                  name={`${id}-plan`}
                  value={plan.id}
                  checked={formData.plan_id === plan.id}
                  onChange={() =>
                    setFormData({ ...formData, plan_id: plan.id })
                  }
                  className={css({ srOnly: true })}
                />
                <span
                  className={css({
                    display: "flex",
                    justifyContent: "space-between",
                    gap: "2",
                    color: "fg",
                    fontWeight: "500",
                  })}
                >
                  <span>{plan.name}</span>
                  <span>{plan.price}</span>
                </span>
                <span className={text.help}>{plan.description}</span>
                <span className={css({ fontSize: "xs", color: "fg2" })}>
                  {plan.tokens} tokens / mois
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {error && <Note tone="danger">{error}</Note>}
      </form>
    </Dialog>
  );
};
