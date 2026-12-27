import React, { useEffect, useMemo, useRef, useState } from "react";
import type { ComponentType } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import {
  BookOpen,
  Building2,
  Compass,
  CornerDownLeft,
  Radar,
  Search,
  Server,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { css, cx } from "styled-system/css";
import { flex } from "styled-system/patterns";
import { api } from "../../api/Axios";
import { config } from "../../config";
import { useAuthStore } from "../../store/AuthStore";
import { useOnboardingStore } from "../../store/OnboardingStore";
import { startOnboardingTour } from "../../lib/onboardingTour";
import { commandItemsFor } from "../../constants/navigation";
import type { ScanStatusResponse } from "../../types/scan";
import type { Vulnerability } from "../../types/vulnerability";
import type { Company } from "../../hooks/useCompanies";
import type { Agent } from "../agents/AgentsTable";
import { formatScanTargetName } from "../../utils/scanDisplay";

/** Above this many scans, only prefetch findings for the most recent ones. */
const MAX_FINDINGS_SCAN_FETCH = 10;

const normalize = (value: string) =>
  value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

/** Below this length, a live data search (scans, companies…) stays idle. */
const MIN_DATA_QUERY_LENGTH = 2;
const MAX_DATA_RESULTS = 5;

type Props = { open: boolean; onClose: () => void };

/** A single ⌘K row: either a page/tab to navigate to, or an action to run. */
type PaletteItem = {
  id: string;
  icon: ComponentType<{ className?: string }>;
  label: string;
  hint?: string;
  keywords?: string[];
  onSelect: () => void;
};

/** ⌘K palette: jump to any page, settings tab, or help action the current role can open. */
export const CommandPalette: React.FC<Props> = ({ open, onClose }) => {
  const navigate = useNavigate();
  const role = useAuthStore((s) => s.user?.role);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  const allowScanSearch = useMemo(
    () =>
      commandItemsFor(role).some((item) => item.path === "/vulnerabilities"),
    [role],
  );
  const allowCompanySearch = useMemo(
    () => commandItemsFor(role).some((item) => item.path === "/users"),
    [role],
  );
  // /agents returns the caller's own agents with no params: only meaningful
  // for owners here, since admins/superadmins manage client agents one
  // company at a time (no cross-company agent search endpoint exists).
  const allowAgentSearch = role === "owner";

  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [scans, setScans] = useState<ScanStatusResponse[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [vulnByScan, setVulnByScan] = useState<Record<string, Vulnerability[]>>(
    {},
  );
  const [findingsFetched, setFindingsFetched] = useState(false);

  // Debounce the query that drives network calls; keyboard/filtering on the
  // static items below still reacts to every keystroke.
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 250);
    return () => clearTimeout(timer);
  }, [query]);

  // Scans are small enough to load once per palette session and filter
  // client-side, the same way the Scans page itself does.
  useEffect(() => {
    if (!open || !allowScanSearch) return;
    let cancelled = false;
    api
      .get<ScanStatusResponse[]>("/scans")
      .then(({ data }) => {
        if (!cancelled) setScans(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [open, allowScanSearch]);

  useEffect(() => {
    const term = debouncedQuery.trim();
    if (!open || !allowCompanySearch || term.length < MIN_DATA_QUERY_LENGTH) {
      setCompanies([]);
      return;
    }
    let cancelled = false;
    const endpoint = role === "owner" ? "/companies" : "/admin/companies";
    api
      .get<Company[]>(`${endpoint}?search=${encodeURIComponent(term)}`)
      .then(({ data }) => {
        if (!cancelled) setCompanies(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (!cancelled) setCompanies([]);
      });
    return () => {
      cancelled = true;
    };
  }, [open, allowCompanySearch, debouncedQuery, role]);

  // Agents are small enough to load once per palette session too.
  useEffect(() => {
    if (!open || !allowAgentSearch) return;
    let cancelled = false;
    api
      .get<{ agents: Agent[] }>("/agents")
      .then(({ data }) => {
        if (!cancelled) setAgents(data.agents || []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [open, allowAgentSearch]);

  // Findings have no cross-scan search endpoint, so once the user actually
  // types something, prefetch the most recent scans' findings once per
  // session and filter them client-side alongside everything else.
  useEffect(() => {
    const term = debouncedQuery.trim();
    if (
      !open ||
      !allowScanSearch ||
      findingsFetched ||
      scans.length === 0 ||
      term.length < MIN_DATA_QUERY_LENGTH
    ) {
      return;
    }
    setFindingsFetched(true);
    let cancelled = false;
    const targets = scans.slice(0, MAX_FINDINGS_SCAN_FETCH);
    Promise.all(
      targets.map((scan) =>
        api
          .get<Vulnerability[]>(`/scans/${scan.id}/vulnerabilities`)
          .then(({ data }) => [scan.id, data] as const)
          .catch(() => [scan.id, []] as const),
      ),
    ).then((pairs) => {
      if (!cancelled) setVulnByScan(Object.fromEntries(pairs));
    });
    return () => {
      cancelled = true;
    };
  }, [open, allowScanSearch, debouncedQuery, findingsFetched, scans]);

  const items = useMemo<PaletteItem[]>(() => {
    const destinations = commandItemsFor(role).map((item) => ({
      id: `nav-${item.path}-${item.label}`,
      icon: item.icon,
      label: item.label,
      keywords: item.keywords,
      onSelect: () => {
        onClose();
        navigate(item.path, item.state ? { state: item.state } : undefined);
      },
    }));
    const actions: PaletteItem[] = [
      {
        id: "action-docs",
        icon: BookOpen,
        label: "Documentation",
        keywords: ["aide", "help", "guide", "docs"],
        onSelect: () => {
          onClose();
          window.open(config.docsBaseUrl, "_blank", "noopener,noreferrer");
        },
      },
      {
        id: "action-intro",
        icon: Sparkles,
        label: "Revoir l'introduction",
        keywords: ["onboarding", "intro", "video", "trailer"],
        onSelect: () => {
          onClose();
          useOnboardingStore
            .getState()
            .openTrailer(() => useOnboardingStore.getState().openIntro());
        },
      },
      {
        id: "action-tour",
        icon: Compass,
        label: "Visite guidée",
        keywords: ["tour", "onboarding", "aide", "guide"],
        onSelect: () => {
          onClose();
          if (role) startOnboardingTour(role);
        },
      },
    ];
    return [...destinations, ...actions];
  }, [role, navigate, onClose]);

  const dataItems = useMemo<PaletteItem[]>(() => {
    const q = normalize(debouncedQuery);
    if (q.length < MIN_DATA_QUERY_LENGTH) return [];

    const scanItems: PaletteItem[] = scans
      .filter((scan) => {
        const haystack = [
          formatScanTargetName(scan),
          scan.target_image,
          scan.id,
          scan.company_name,
        ]
          .filter(Boolean)
          .map((value) => normalize(String(value)));
        return haystack.some((value) => value.includes(q));
      })
      .slice(0, MAX_DATA_RESULTS)
      .map((scan) => ({
        id: `scan-${scan.id}`,
        icon: Radar,
        label: formatScanTargetName(scan),
        hint: scan.company_name || "Scan",
        onSelect: () => {
          onClose();
          navigate("/vulnerabilities", { state: { openScanId: scan.id } });
        },
      }));

    const companyItems: PaletteItem[] = companies
      .slice(0, MAX_DATA_RESULTS)
      .map((company) => ({
        id: `company-${company.id}`,
        icon: Building2,
        label: company.name,
        hint: "Entreprise",
        onSelect: () => {
          onClose();
          navigate(`/users?search=${encodeURIComponent(company.name)}`);
        },
      }));

    const agentItems: PaletteItem[] = agents
      .filter((agent) => {
        const haystack = [agent.name, agent.id, agent.status]
          .filter(Boolean)
          .map((value) => normalize(String(value)));
        return haystack.some((value) => value.includes(q));
      })
      .slice(0, MAX_DATA_RESULTS)
      .map((agent) => ({
        id: `agent-${agent.id}`,
        icon: Server,
        label: agent.name || "Agent sans nom",
        hint: "Agent",
        onSelect: () => {
          onClose();
          navigate("/agents", { state: { highlightAgentId: agent.id } });
        },
      }));

    const findingItems: PaletteItem[] = [];
    for (const scan of scans) {
      for (const vuln of vulnByScan[scan.id] || []) {
        const haystack = [
          vuln.vuln_type,
          vuln.target_endpoint,
          vuln.description,
        ]
          .filter(Boolean)
          .map((value) => normalize(String(value)));
        if (haystack.some((value) => value.includes(q))) {
          findingItems.push({
            id: `finding-${vuln.id}`,
            icon: ShieldAlert,
            label: vuln.vuln_type,
            hint: formatScanTargetName(scan),
            onSelect: () => {
              onClose();
              navigate("/vulnerabilities", {
                state: { openScanId: scan.id, openVulnerabilityId: vuln.id },
              });
            },
          });
        }
      }
      if (findingItems.length >= MAX_DATA_RESULTS) break;
    }

    return [
      ...scanItems,
      ...companyItems,
      ...agentItems,
      ...findingItems.slice(0, MAX_DATA_RESULTS),
    ];
  }, [scans, companies, agents, vulnByScan, debouncedQuery, navigate, onClose]);

  const results = useMemo(() => {
    const q = normalize(query);
    const staticResults = items.filter(
      (item) =>
        !q ||
        normalize(item.label).includes(q) ||
        (item.keywords ?? []).some((keyword) => normalize(keyword).includes(q)),
    );
    return q.length < MIN_DATA_QUERY_LENGTH
      ? staticResults
      : [...staticResults, ...dataItems];
  }, [items, dataItems, query]);

  useEffect(() => {
    if (!open) return;
    returnFocus.current = document.activeElement as HTMLElement | null;
    setQuery("");
    setDebouncedQuery("");
    setCompanies([]);
    setAgents([]);
    setVulnByScan({});
    setFindingsFetched(false);
    setActive(0);
    inputRef.current?.focus();
    return () => returnFocus.current?.focus?.();
  }, [open]);

  useEffect(() => setActive(0), [query]);

  if (!open) return null;

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((i) => (results.length ? (i + 1) % results.length : 0));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((i) =>
        results.length ? (i - 1 + results.length) % results.length : 0,
      );
    } else if (event.key === "Enter" && results[active]) {
      event.preventDefault();
      results[active].onSelect();
    }
  };

  return createPortal(
    <div
      className={css({
        position: "fixed",
        inset: 0,
        zIndex: 100,
        bg: "scrim",
        display: "flex",
        justifyContent: "center",
        alignItems: "flex-start",
        pt: "15vh",
        px: "4",
      })}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Recherche rapide"
        onKeyDown={onKeyDown}
        className={css({
          w: "full",
          maxW: "lg",
          bg: "panel",
          border: "1px solid",
          borderColor: "line2",
          borderRadius: "lg",
          overflow: "hidden",
          boxShadow: "0 40px 100px -20px oklch(0% 0 0 / 0.85)",
        })}
      >
        <div
          className={flex({
            align: "center",
            gap: "3",
            px: "4",
            borderBottom: "1px solid",
            borderColor: "line2",
          })}
        >
          <Search className={css({ w: "4", h: "4", color: "faint" })} />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Rechercher une page, un réglage, une action…"
            aria-label="Rechercher"
            role="combobox"
            aria-expanded="true"
            aria-controls="command-palette-results"
            aria-activedescendant={
              results[active] ? `command-${results[active].id}` : undefined
            }
            className={css({
              flex: 1,
              bg: "transparent",
              py: "3.5",
              fontSize: "sm",
              color: "fg",
              outline: "none",
              _placeholder: { color: "faint" },
            })}
          />
          <kbd
            className={css({
              fontSize: "2xs",
              color: "faint",
              border: "1px solid",
              borderColor: "line2",
              borderRadius: "xs",
              px: "1.5",
            })}
          >
            Échap
          </kbd>
        </div>
        <ul
          id="command-palette-results"
          role="listbox"
          className={css({ p: "2", maxH: "80", overflowY: "auto" })}
        >
          {results.length === 0 && (
            <li
              className={css({
                px: "3",
                py: "6",
                textAlign: "center",
                fontSize: "sm",
                color: "faint",
              })}
            >
              Aucun résultat pour « {query} ».
            </li>
          )}
          {results.map((item, index) => (
            <li
              key={item.id}
              id={`command-${item.id}`}
              role="option"
              aria-selected={index === active}
              onMouseMove={() => setActive(index)}
              onClick={() => item.onSelect()}
              className={cx(
                flex({
                  align: "center",
                  gap: "3",
                  px: "3",
                  py: "2.5",
                  borderRadius: "sm",
                  fontSize: "sm",
                  cursor: "pointer",
                }),
                index === active
                  ? css({ bg: "surface2", color: "fg" })
                  : css({ color: "fg2" }),
              )}
            >
              <item.icon className={css({ w: "4", h: "4" })} />
              <span className={css({ flex: 1 })}>{item.label}</span>
              {item.hint && (
                <span className={css({ fontSize: "2xs", color: "faint" })}>
                  {item.hint}
                </span>
              )}
              {index === active && (
                <CornerDownLeft
                  className={css({ w: "3.5", h: "3.5", color: "faint" })}
                />
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>,
    document.body,
  );
};
