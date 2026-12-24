import React, { useCallback, useState, useMemo } from "react";
import { useSearchParams, useLocation } from "react-router-dom";
import { ChevronLeft, ChevronRight, ScanSearch, Search } from "lucide-react";
import { css } from "styled-system/css";
import type { Vulnerability } from "../types/vulnerability";
import type { ScanStatusResponse } from "../types/scan";
import {
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  EmptyState,
  IconInput,
  Note,
  Page,
  PageHeader,
  SkeletonRows,
} from "../components/ui/kit";
import { useScans } from "../hooks/useScans";
import { PentestAccordion } from "../components/PentestAccordion";
import { VulnerabilityDetailsDrawer } from "../components/VulnerabilityDetailsDrawer";
import { markOnboardingProgress } from "../lib/onboardingProgress";
import { useAuthStore } from "../store/AuthStore";
import { formatScanTargetName } from "../utils/scanDisplay";

export const Vulnerabilities: React.FC = () => {
  const { scans, isLoading, error } = useScans();
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState(
    searchParams.get("search") || "",
  );
  const [selectedVuln, setSelectedVuln] = useState<Vulnerability | null>(null);
  const userId = useAuthStore((s) => s.user?.id);
  const openVulnerability = useCallback(
    (vuln: Vulnerability) => {
      setSelectedVuln(vuln);
      markOnboardingProgress(userId, "viewedFinding");
    },
    [userId],
  );
  const location = useLocation();
  const openScanId = location.state?.openScanId as string | undefined;
  const openVulnerabilityId = location.state?.openVulnerabilityId as
    | string
    | undefined;
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  React.useEffect(() => {
    if (openScanId && scans.length > 0) {
      const scanIndex = scans.findIndex((s) => s.id === openScanId);
      if (scanIndex !== -1) {
        setCurrentPage(Math.floor(scanIndex / itemsPerPage) + 1);
      }
    }
  }, [openScanId, scans.length]);

  const filteredScans = useMemo(() => {
    return scans.filter((s: ScanStatusResponse) => {
      const query = searchQuery.toLowerCase();
      const targetName = formatScanTargetName(s).toLowerCase();
      return (
        targetName.includes(query) ||
        s.target_image?.toLowerCase().includes(query) ||
        s.id?.toLowerCase().includes(query) ||
        (s.company_name && s.company_name.toLowerCase().includes(query))
      );
    });
  }, [scans, searchQuery]);

  const totalPages = Math.ceil(filteredScans.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentScans = filteredScans.slice(indexOfFirstItem, indexOfLastItem);

  // Sync search with URL
  React.useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery) {
        setSearchParams({ search: searchQuery }, { replace: true });
      } else {
        setSearchParams({}, { replace: true });
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, setSearchParams]);

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
    }
  };

  return (
    <Page>
      <PageHeader
        title="Scans"
        description="Retrouvez toutes vos analyses et examinez leurs résultats."
      />

      <Card>
        <CardHeader title="Historique">
          <IconInput
            icon={Search}
            type="text"
            aria-label="Rechercher un scan"
            placeholder="Rechercher une cible, un ID..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            wrapperClassName={css({ w: { base: "full", sm: "280px" } })}
          />
        </CardHeader>

        {isLoading ? (
          <SkeletonRows
            rows={6}
            label="Chargement de l'historique des pentests..."
          />
        ) : error ? (
          <CardBody>
            <Note tone="danger">{error}</Note>
          </CardBody>
        ) : scans.length === 0 ? (
          <EmptyState icon={ScanSearch} title="Aucun pentest trouvé">
            Lancez un nouveau scan depuis le tableau de bord pour voir les
            résultats ici.
          </EmptyState>
        ) : filteredScans.length === 0 ? (
          <EmptyState icon={Search} title="Aucun résultat">
            Aucun scan ne correspond à votre recherche.
          </EmptyState>
        ) : (
          <>
            <div>
              {currentScans.map((scan: ScanStatusResponse, index: number) => (
                <PentestAccordion
                  key={scan.id}
                  scan={scan}
                  onSelectVulnerability={openVulnerability}
                  defaultOpen={
                    openScanId
                      ? scan.id === openScanId
                      : index === 0 && currentPage === 1
                  }
                  selectedVulnerabilityId={selectedVuln?.id || null}
                  openVulnerabilityId={
                    scan.id === openScanId ? openVulnerabilityId : undefined
                  }
                />
              ))}
            </div>

            {totalPages > 1 && (
              <CardFooter>
                <span className={css({ mr: "auto" })}>
                  {indexOfFirstItem + 1} à{" "}
                  {Math.min(indexOfLastItem, filteredScans.length)} sur{" "}
                  {filteredScans.length}
                </span>
                <Button
                  size="sm"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft />
                  Précédent
                </Button>
                <Button
                  size="sm"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                >
                  Suivant
                  <ChevronRight />
                </Button>
              </CardFooter>
            )}
          </>
        )}
      </Card>

      {selectedVuln && (
        <VulnerabilityDetailsDrawer
          vulnerability={selectedVuln}
          onClose={() => setSelectedVuln(null)}
        />
      )}
    </Page>
  );
};
