import React, { useEffect, useState } from "react";
import { api } from "../api/Axios";
import { css } from "styled-system/css";
import {
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  Field,
  Input,
  Meta,
  Page,
  PageHeader,
  Select,
  SkeletonRows,
} from "../components/ui/kit";

interface CurrentCompany {
  id: string;
  name: string;
  owner_email: string;
  member_count: number;
  org_size: string;
  org_type: string;
  token_balance: number;
}

const orgSizeOptions = [
  ["ORGANIZATION_SIZE_1", "1 personne"],
  ["ORGANIZATION_SIZE_2_10", "2 à 10"],
  ["ORGANIZATION_SIZE_11_50", "11 à 50"],
  ["ORGANIZATION_SIZE_51_200", "51 à 200"],
  ["ORGANIZATION_SIZE_201_500", "201 à 500"],
  ["ORGANIZATION_SIZE_501_1000", "501 à 1000"],
  ["ORGANIZATION_SIZE_1001_5000", "1001 à 5000"],
  ["ORGANIZATION_SIZE_5001_10000", "5001 à 10000"],
  ["ORGANIZATION_SIZE_10001_PLUS", "10001+"],
];

const orgTypeOptions = [
  ["ORGANIZATION_TYPE_IT_SERVICES_AND_CONSULTING", "Services IT et conseil"],
  ["ORGANIZATION_TYPE_SOFTWARE_DEVELOPMENT", "Développement logiciel"],
  ["ORGANIZATION_TYPE_FINANCIAL_SERVICES", "Services financiers"],
  ["ORGANIZATION_TYPE_HOSPITALS_AND_HEALTH_CARE", "Santé"],
  ["ORGANIZATION_TYPE_RETAIL", "Retail"],
  ["ORGANIZATION_TYPE_GOVERNMENT_ADMINISTRATION", "Administration publique"],
  ["ORGANIZATION_TYPE_MANUFACTURING", "Industrie"],
  ["ORGANIZATION_TYPE_OTHER", "Autre"],
];

export const CompanySettings: React.FC = () => {
  const [company, setCompany] = useState<CurrentCompany | null>(null);
  const [name, setName] = useState("");
  const [orgSize, setOrgSize] = useState("");
  const [orgType, setOrgType] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadCompany = async () => {
    setLoading(true);
    setMessage(null);
    try {
      const { data } = await api.get<CurrentCompany>("/companies/me");
      setCompany(data);
      setName(data.name || "");
      setOrgSize(data.org_size || "");
      setOrgType(data.org_type || "");
    } catch {
      setMessage({
        type: "error",
        text: "Impossible de charger l'entreprise.",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCompany();
  }, []);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setMessage({ type: "error", text: "Le nom est obligatoire." });
      return;
    }

    setSaving(true);
    setMessage(null);
    try {
      const { data } = await api.put<CurrentCompany>("/companies/me", {
        name: name.trim(),
        org_size: orgSize,
        org_type: orgType,
      });
      setCompany(data);
      setName(data.name || "");
      setOrgSize(data.org_size || "");
      setOrgType(data.org_type || "");
      setMessage({ type: "success", text: "Entreprise mise à jour." });
    } catch {
      setMessage({
        type: "error",
        text: "Impossible de sauvegarder l'entreprise.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Page>
      <PageHeader
        title="Entreprise"
        description="Gérez les informations de votre organisation."
      />
      <div
        className={css({
          display: "grid",
          gap: "4",
          alignItems: "start",
          gridTemplateColumns: {
            base: "minmax(0, 1fr)",
            lg: "minmax(0, 1.65fr) minmax(0, 1fr)",
          },
        })}
      >
        <Card>
          <CardHeader title="Informations" />
          {loading ? (
            <SkeletonRows />
          ) : (
            <form onSubmit={handleSubmit}>
              <CardBody className={css({ display: "grid", gap: "4" })}>
                <Field label="Nom de l'entreprise" htmlFor="company-name">
                  <Input
                    id="company-name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                  />
                </Field>
                <div
                  className={css({
                    display: "grid",
                    gap: "4",
                    gridTemplateColumns: { base: "1fr", md: "1fr 1fr" },
                  })}
                >
                  <Field label="Taille" htmlFor="company-org-size">
                    <Select
                      id="company-org-size"
                      value={orgSize}
                      onChange={(event) => setOrgSize(event.target.value)}
                    >
                      <option value="">Non renseignée</option>
                      {orgSizeOptions.map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Secteur" htmlFor="company-org-type">
                    <Select
                      id="company-org-type"
                      value={orgType}
                      onChange={(event) => setOrgType(event.target.value)}
                    >
                      <option value="">Non renseigné</option>
                      {orgTypeOptions.map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>
              </CardBody>
              <CardFooter>
                {message && (
                  <span
                    role={message.type === "error" ? "alert" : "status"}
                    className={css({
                      color:
                        message.type === "success" ? "successInk" : "dangerInk",
                    })}
                  >
                    {message.text}
                  </span>
                )}
                <Button
                  type="submit"
                  variant="primary"
                  loading={saving}
                  className={css({ ml: "auto" })}
                >
                  Sauvegarder
                </Button>
              </CardFooter>
            </form>
          )}
        </Card>
        <Card>
          <CardHeader title="Synthèse" />
          <CardBody>
            <Meta
              items={[
                { label: "Identifiant", value: company?.id || "-" },
                { label: "Propriétaire", value: company?.owner_email || "-" },
                {
                  label: "Collaborateurs",
                  value: String(company?.member_count ?? "-"),
                },
                {
                  label: "Jetons",
                  value: String(company?.token_balance ?? "-"),
                },
              ]}
            />
          </CardBody>
        </Card>
      </div>
    </Page>
  );
};
