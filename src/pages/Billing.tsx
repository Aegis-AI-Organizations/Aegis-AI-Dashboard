import React, { useState } from "react";
import { Building2, ChevronRight, Plus, RefreshCw, Search } from "lucide-react";
import { css } from "styled-system/css";
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  IconInput,
  Note,
  Page,
  PageHeader,
  SkeletonRows,
  text,
} from "../components/ui/kit";
import { useSearchParams } from "react-router-dom";
import { useAuthStore } from "../store/AuthStore";
import { useBilling } from "../hooks/useBilling";
import { useCompanies } from "../hooks/useCompanies";
import type { Company } from "../hooks/useCompanies";
import { BillingUsageChart } from "../components/billing/BillingUsageChart";
import { BillingLedgerTable } from "../components/billing/BillingLedgerTable";
import { BillingTokenAdjustmentModal } from "../components/billing/BillingTokenAdjustmentModal";
import { LoadingPage } from "../components/ui/LoadingPage";

export const Billing: React.FC = () => {
  const { user } = useAuthStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCompanyId = searchParams.get("company_id");

  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const [companySearch, setCompanySearch] = useState("");

  const {
    balance,
    ledger,
    stats,
    isLoading: isBillingLoading,
    error: billingError,
    refresh,
    adjustTokens,
  } = useBilling(selectedCompany?.id || initialCompanyId || undefined);

  const {
    companies,
    isLoading: isCompaniesLoading,
    error: companiesError,
  } = useCompanies(companySearch);

  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);

  const isInternal = ["superadmin", "admin", "billing_aegis"].includes(
    user?.role || "",
  );

  // If we have an initialCompanyId but it's loaded, and we want to change company
  const handleClearSelection = () => {
    setSelectedCompany(null);
    setSearchParams({});
  };

  // If internal and no company selected/provided in URL, show selection view
  const showSelectionView = isInternal && !selectedCompany && !initialCompanyId;

  if (!user) return <LoadingPage />;
  if (isBillingLoading && !showSelectionView) return <LoadingPage />;

  return (
    <Page>
      <PageHeader
        title={
          selectedCompany
            ? `Facturation : ${selectedCompany.name}`
            : "Facturation"
        }
        description={
          isInternal
            ? "Gérez la facturation et les jetons de vos clients."
            : "Suivez votre consommation de jetons et gérez votre plan."
        }
        actions={
          <>
            {(selectedCompany || initialCompanyId) && (
              <Button onClick={handleClearSelection}>
                Changer d'entreprise
              </Button>
            )}
            <Button onClick={() => refresh()}>
              <RefreshCw />
              Actualiser
            </Button>
          </>
        }
      />

      {showSelectionView ? (
        <>
          <IconInput
            icon={Search}
            aria-label="Rechercher un client"
            value={companySearch}
            onChange={(e) => setCompanySearch(e.target.value)}
            placeholder="Rechercher un client pour gérer sa facturation..."
          />
          <Card>
            {isCompaniesLoading ? (
              <SkeletonRows />
            ) : companiesError ? (
              <CardBody>
                <Note tone="danger">{companiesError}</Note>
              </CardBody>
            ) : companies.length === 0 ? (
              <EmptyState icon={Building2} title="Aucune entreprise trouvée." />
            ) : (
              companies.map((company) => (
                <button
                  type="button"
                  key={company.id}
                  onClick={() => setSelectedCompany(company)}
                  className={css({
                    display: "flex",
                    alignItems: "center",
                    gap: "3",
                    w: "full",
                    px: "4",
                    py: "3",
                    textAlign: "left",
                    borderBottom: "1px solid {colors.line}",
                    _last: { borderBottom: "0" },
                    _hover: { bg: "tint" },
                  })}
                >
                  <Building2 size={16} className={css({ color: "muted" })} />
                  <span className={css({ flex: "1", minW: 0 })}>
                    <span
                      className={css({ display: "block", fontWeight: "500" })}
                    >
                      {company.name}
                    </span>
                    <span className={text.help}>{company.owner_email}</span>
                  </span>
                  <ChevronRight size={16} className={css({ color: "faint" })} />
                </button>
              ))
            )}
          </Card>
        </>
      ) : (
        <>
          <div
            className={css({
              display: "grid",
              gap: "4",
              alignItems: "start",
              gridTemplateColumns: {
                base: "minmax(0, 1fr)",
                lg: "minmax(0, 2fr) minmax(0, 1fr)",
              },
            })}
          >
            <Card>
              <CardHeader
                title="Consommation de jetons"
                sub="Sur les 30 derniers jours"
              >
                <Button size="sm">Voir les factures</Button>
                {(!isInternal || selectedCompany) && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() =>
                      isInternal ? setIsAdjustModalOpen(true) : null
                    }
                  >
                    {isInternal ? (
                      <>
                        <Plus />
                        Ajuster le solde
                      </>
                    ) : (
                      "Acheter des jetons"
                    )}
                  </Button>
                )}
              </CardHeader>
              <CardBody>
                <div className={css({ display: "grid", gap: "1.5", mb: "4" })}>
                  <span className={text.kpi}>
                    {balance?.toLocaleString("fr-FR")}
                  </span>
                  <span className={text.muted}>Jetons disponibles</span>
                </div>
                <BillingUsageChart data={stats} />
              </CardBody>
            </Card>
            <div className={css({ display: "grid", gap: "4" })}>
              <Card>
                <CardHeader title="Plan de licence">
                  <Badge tone="success" dot>
                    Actif
                  </Badge>
                </CardHeader>
                <CardBody className={css({ display: "grid", gap: "3" })}>
                  <div>
                    <p className={css({ fontWeight: "500" })}>Premium Pro</p>
                    <p className={text.muted}>
                      Renouvellement automatique le 24 mai 2026.
                    </p>
                  </div>
                  <Button block>Changer de plan</Button>
                </CardBody>
              </Card>
              <Card>
                <CardHeader title="Moyen de paiement" />
                <CardBody
                  className={css({
                    display: "flex",
                    alignItems: "center",
                    gap: "3",
                  })}
                >
                  <Badge tone="outline">Visa</Badge>
                  <span className={text.mono}>•••• 4242</span>
                  <span className={`${text.help} ${css({ ml: "auto" })}`}>
                    Expire 04/28
                  </span>
                </CardBody>
              </Card>
            </div>
          </div>
          <Card>
            <CardHeader title="Historique des jetons" />
            {billingError ? (
              <CardBody>
                <Note tone="danger">{billingError}</Note>
              </CardBody>
            ) : (
              <BillingLedgerTable entries={ledger} />
            )}
          </Card>
        </>
      )}

      {selectedCompany && (
        <BillingTokenAdjustmentModal
          isOpen={isAdjustModalOpen}
          onClose={() => setIsAdjustModalOpen(false)}
          onSubmit={async (amount, reason) => {
            await adjustTokens(selectedCompany.id, amount, reason);
          }}
          companyName={selectedCompany.name}
        />
      )}
    </Page>
  );
};
