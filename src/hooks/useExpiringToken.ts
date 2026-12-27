import { useState, useEffect } from "react";

interface ExpiringToken {
  isExpired: boolean;
  remainingLabel: string | null;
}

const compute = (expiresAt: string | null): ExpiringToken => {
  if (expiresAt === null) {
    return { isExpired: false, remainingLabel: null };
  }
  const expiresAtMs = new Date(expiresAt).getTime();
  if (Number.isNaN(expiresAtMs)) {
    return { isExpired: false, remainingLabel: null };
  }
  const remainingMs = Math.max(0, expiresAtMs - Date.now());
  const totalSeconds = Math.ceil(remainingMs / 1000);
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return {
    isExpired: remainingMs <= 0,
    remainingLabel: `${minutes}:${seconds}`,
  };
};

export const useExpiringToken = (expiresAt: string | null): ExpiringToken => {
  const [state, setState] = useState<ExpiringToken>(() => compute(expiresAt));

  useEffect(() => {
    setState(compute(expiresAt));
    if (expiresAt === null) return;

    const interval: ReturnType<typeof setInterval> = setInterval(() => {
      setState(compute(expiresAt));
    }, 1000);

    return () => clearInterval(interval);
  }, [expiresAt]);

  return state;
};
