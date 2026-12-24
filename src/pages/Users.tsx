import React, { useState, useEffect, useCallback, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { Building2, Search, UserPlus } from "lucide-react";
import { useAuthStore } from "../store/AuthStore";
import { api } from "../api/Axios";
import { useTeamsSSE } from "../hooks/useTeamsSSE";
import {
  Button,
  Card,
  EmptyState,
  IconInput,
  Page,
  PageHeader,
  SkeletonRows,
} from "../components/ui/kit";
import { CreateCompanyModal } from "../components/users/CreateCompanyModal";
import { CreateUserModal } from "../components/users/CreateUserModal";
import { SuccessModal } from "../components/users/SuccessModal";
import { TeamsTable } from "../components/users/TeamsTable";
import type { Company } from "../components/users/types";

export const Users: React.FC = () => {
  const { user: currentUser } = useAuthStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSearch = searchParams.get("search") || "";
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const expandedIdsRef = useRef<Set<string>>(expandedIds);
  expandedIdsRef.current = expandedIds;
  const [loading, setLoading] = useState(true);
  const [memberActionId, setMemberActionId] = useState<string | null>(null);

  // Reference to prevent unnecessary refetches of members during company list updates
  const companiesRef = useRef<Company[]>([]);
  companiesRef.current = companies;

  // Modals state
  const [isNewCompanyOpen, setIsNewCompanyOpen] = useState(false);
  const [isNewUserOpen, setIsNewUserOpen] = useState(false);
  const [successData, setSuccessData] = useState<any>(null);
  const actionHandledRef = useRef(false);

  const isAegisUser = ["superadmin", "admin"].includes(currentUser?.role || "");

  // Handle auto-open modals from search params
  useEffect(() => {
    if (actionHandledRef.current) return;

    const action = searchParams.get("action");
    if (action === "new-company" && isAegisUser) {
      setIsNewCompanyOpen(true);
      actionHandledRef.current = true;
    } else if (action === "new-user" && isAegisUser) {
      setIsNewUserOpen(true);
      actionHandledRef.current = true;
    }
  }, [searchParams, isAegisUser]);
  const isTenantOwner = currentUser?.role === "owner";

  const fetchCompanies = useCallback(
    async (query: string = "") => {
      setLoading(true);
      try {
        const endpoint = isAegisUser
          ? `/admin/companies?search=${query}`
          : `/companies?search=${query}`;
        const { data } = await api.get(endpoint);
        const results = Array.isArray(data) ? data : data?.companies || [];

        // If searching, auto-expand all found companies
        if (query && results.length > 0) {
          const resultIds = results.map((c: Company) => c.id);
          setExpandedIds((prev) => {
            const next = new Set(prev);
            resultIds.forEach((id: string) => next.add(id));
            return next;
          });
        }

        setCompanies((prev) => {
          return results.map((c: Company) => {
            const old = prev.find((pc) => pc.id === c.id);
            return {
              ...c,
              isExpanded: query ? true : expandedIdsRef.current.has(c.id),
              members: old?.members,
            };
          });
        });
      } catch (err) {
        console.error("Failed to fetch companies", err);
        setCompanies([]); // Clear results on error to avoid showing stale data
      } finally {
        setLoading(false);
      }
    },
    [isAegisUser],
  );

  // Sync search with URL
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCompanies(searchQuery);
      if (searchQuery) {
        setSearchParams(
          (prev) => {
            const next = new URLSearchParams(prev);
            next.set("search", searchQuery);
            return next;
          },
          { replace: true },
        );
      } else {
        setSearchParams(
          (prev) => {
            const next = new URLSearchParams(prev);
            next.delete("search");
            return next;
          },
          { replace: true },
        );
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, fetchCompanies, setSearchParams]);

  // Auto-refresh members for expanded companies when search query or expanded set changes
  useEffect(() => {
    expandedIds.forEach((id) => {
      fetchMembers(id, searchQuery);
    });
    // fetchMembers is recreated on each render: listing it would refetch in a loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expandedIds, searchQuery]);

  // Real-time updates via SSE
  useTeamsSSE(() => {
    fetchCompanies(searchQuery);
  });

  const toggleCompany = async (companyId: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(companyId)) {
        next.delete(companyId);
      } else {
        next.add(companyId);
        // Fetch members if not already present
        const comp = companies.find((c) => c.id === companyId);
        if (!comp?.members) {
          fetchMembers(companyId, searchQuery);
        }
      }
      return next;
    });

    setCompanies((prev) =>
      prev.map((c) => {
        if (c.id === companyId) {
          return { ...c, isExpanded: !c.isExpanded };
        }
        return c;
      }),
    );
  };

  const fetchMembers = async (companyId: string, query: string = "") => {
    try {
      const endpoint = isTenantOwner
        ? `/users?search=${query}`
        : `/admin/users?company_id=${companyId}&search=${query}`;
      let data;
      try {
        const response = await api.get(endpoint);
        data = response.data;
      } catch (err: any) {
        if (!isTenantOwner || err.response?.status !== 404) {
          throw err;
        }

        const fallbackResponse = await api.get(
          `/admin/users?company_id=${companyId}&search=${query}`,
        );
        data = fallbackResponse.data;
      }
      setCompanies((prev) =>
        prev.map((c) => (c.id === companyId ? { ...c, members: data } : c)),
      );
    } catch (err) {
      console.error("Failed to fetch members", err);
      setCompanies((prev) =>
        prev.map((c) => (c.id === companyId ? { ...c, members: [] } : c)),
      );
    }
  };

  const refreshExpandedMembers = (companyId: string) => {
    fetchMembers(companyId, searchQuery);
  };

  const updateMemberRole = async (
    companyId: string,
    memberId: string,
    role: string,
  ) => {
    setMemberActionId(memberId);
    try {
      const endpoint = isAegisUser
        ? `/admin/users/${memberId}/role`
        : `/users/${memberId}/role`;
      await api.patch(endpoint, {
        role,
        company_id: companyId,
      });
      setCompanies((prev) =>
        prev.map((company) =>
          company.id !== companyId
            ? company
            : {
                ...company,
                members: company.members?.map((member) =>
                  member.id === memberId ? { ...member, role } : member,
                ),
              },
        ),
      );
    } catch (err) {
      console.error("Failed to update member role", err);
      refreshExpandedMembers(companyId);
    } finally {
      setMemberActionId(null);
    }
  };

  const setMemberActive = async (
    companyId: string,
    memberId: string,
    isActive: boolean,
  ) => {
    setMemberActionId(memberId);
    try {
      try {
        const endpoint = isAegisUser
          ? `/admin/users/${memberId}/status`
          : `/users/${memberId}/status`;
        await api.patch(endpoint, {
          is_active: isActive,
          company_id: companyId,
        });
      } catch (err: any) {
        if (err.response?.status !== 404 || isActive) {
          throw err;
        }

        await api.delete(`/users/${memberId}`);
      }

      setCompanies((prev) =>
        prev.map((company) =>
          company.id !== companyId
            ? company
            : {
                ...company,
                members: company.members?.map((member) =>
                  member.id === memberId
                    ? { ...member, is_active: isActive }
                    : member,
                ),
              },
        ),
      );
    } catch (err) {
      console.error("Failed to deactivate member", err);
      refreshExpandedMembers(companyId);
    } finally {
      setMemberActionId(null);
    }
  };

  // RBAC Helpers - Consolidated management hub for Platform Admins and Organization Owners
  const canCreateCompany = ["superadmin", "admin"].includes(
    currentUser?.role || "",
  );
  const canCreateUser = ["superadmin", "admin"].includes(
    currentUser?.role || "",
  );
  const canManageTenantCollaborators =
    isAegisUser || currentUser?.role === "owner";

  return (
    <Page>
      <PageHeader
        title="Équipes"
        description="Gérez vos entités clientes et les comptes collaborateurs directement depuis ce portail centralisé."
        actions={
          <>
            {canCreateCompany && (
              <Button onClick={() => setIsNewCompanyOpen(true)}>
                <Building2 />
                Nouvelle Entreprise
              </Button>
            )}
            {canCreateUser && (
              <Button variant="primary" onClick={() => setIsNewUserOpen(true)}>
                <UserPlus />
                Créer un utilisateur
              </Button>
            )}
          </>
        }
      />

      <IconInput
        icon={Search}
        type="text"
        aria-label="Rechercher une entreprise ou un collaborateur"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        placeholder="Rechercher une entreprise (Nom, ID) ou un collaborateur (Nom, Email, ID)..."
      />

      <Card aria-label="Entreprises et collaborateurs">
        {loading && !companies.length ? (
          <SkeletonRows rows={6} label="Chargement des données..." />
        ) : companies.length === 0 ? (
          <EmptyState
            icon={Search}
            title="Aucun résultat correspondant à votre recherche."
          />
        ) : (
          <TeamsTable
            companies={companies}
            onToggle={toggleCompany}
            currentUserId={currentUser?.id}
            busyMemberId={memberActionId}
            canManage={canManageTenantCollaborators}
            onRoleChange={updateMemberRole}
            onActiveChange={setMemberActive}
          />
        )}
      </Card>

      {/* MODAL: Create Company */}
      {isNewCompanyOpen && (
        <CreateCompanyModal
          onClose={() => setIsNewCompanyOpen(false)}
          onSuccess={(data) => {
            setIsNewCompanyOpen(false);
            setSuccessData(data);
            fetchCompanies(searchQuery);
          }}
        />
      )}
      {/* MODAL: Create User */}
      {isNewUserOpen && (
        <CreateUserModal
          onClose={() => setIsNewUserOpen(false)}
          onSuccess={(data) => {
            setIsNewUserOpen(false);
            setSuccessData(data);
            fetchCompanies(searchQuery);
            // Also refresh members for all expanded companies to show the new user
            expandedIds.forEach((id) => fetchMembers(id, searchQuery));
          }}
          currentUser={currentUser}
          companies={companies}
        />
      )}
      {/* MODAL: Success Result */}
      {successData && (
        <SuccessModal data={successData} onClose={() => setSuccessData(null)} />
      )}
    </Page>
  );
};
