import { useState, useEffect, useCallback } from "react";
import { api } from "../api/Axios";

export interface Session {
  id: string;
  device_name: string;
  browser: string;
  os: string;
  ip_address: string;
  country: string;
  city: string;
  created_at: string;
  last_active_at: string;
  is_current: boolean;
}

export const useSessions = () => {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSessions = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const { data } = await api.get("/auth/sessions");
      // The backend omits empty fields (e.g. no GeoIP database), so default them.
      setSessions(
        (data.sessions || []).map((s: Partial<Session>) => ({
          ...s,
          device_name: s.device_name ?? "",
          browser: s.browser ?? "",
          os: s.os ?? "",
          ip_address: s.ip_address ?? "",
          country: s.country ?? "",
          city: s.city ?? "",
          is_current: !!s.is_current,
        })),
      );
    } catch (err: any) {
      setError(
        err.response?.data?.error || "Erreur lors du chargement des sessions",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  const revokeSession = useCallback(
    async (id: string) => {
      await api.post(`/auth/sessions/${id}/revoke`);
      await fetchSessions();
    },
    [fetchSessions],
  );

  const revokeOtherSessions = useCallback(async () => {
    await api.post("/auth/sessions/revoke-others");
    await fetchSessions();
  }, [fetchSessions]);

  return {
    sessions,
    isLoading,
    error,
    refetch: fetchSessions,
    revokeSession,
    revokeOtherSessions,
  };
};
