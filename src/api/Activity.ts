import { api } from "./Axios";
import type { ActivityEntry, ActivityPage } from "../types/auth";

/** Fetches one page of the caller's account activity. */
export const getMyActivity = async (
  limit: number,
  offset: number,
): Promise<ActivityPage> => {
  const { data } = await api.get("/auth/activity", {
    params: { limit, offset },
  });
  // The gateway omits zero/false fields, so default them.
  const entries: ActivityEntry[] = (data?.entries ?? []).map(
    (e: Partial<ActivityEntry>) => ({
      id: String(e.id ?? ""),
      action: e.action ?? "",
      ip_address: e.ip_address ?? "",
      timestamp: e.timestamp ?? "",
      actor_is_me: !!e.actor_is_me,
    }),
  );
  return { entries, total: Number(data?.total ?? 0) };
};
