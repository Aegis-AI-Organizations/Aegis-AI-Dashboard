import { useState, useCallback } from "react";
import { api } from "../api/Axios";

export interface TotpEnrollment {
  secret: string;
  otpauth_uri: string;
}

export const useTotp = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(
    async <T>(action: () => Promise<T>, fallback: string): Promise<T> => {
      setIsLoading(true);
      setError(null);
      try {
        return await action();
      } catch (err: any) {
        setError(err.response?.data?.error || fallback);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  const startEnrollment = useCallback(
    () =>
      run(async () => {
        const { data } = await api.post("/auth/totp/enroll/start");
        return data as TotpEnrollment;
      }, "Erreur lors de l'activation de la 2FA"),
    [run],
  );

  const confirmEnrollment = useCallback(
    (code: string) =>
      run(async () => {
        const { data } = await api.post("/auth/totp/enroll/confirm", { code });
        return (data?.recovery_codes ?? []) as string[];
      }, "Erreur lors de la confirmation du code"),
    [run],
  );

  const disable = useCallback(
    (password: string, code: string) =>
      run(async () => {
        await api.post("/auth/totp/disable", { password, code });
      }, "Erreur lors de la désactivation de la 2FA"),
    [run],
  );

  const regenerateRecoveryCodes = useCallback(
    (password: string, code: string) =>
      run(async () => {
        const { data } = await api.post("/auth/totp/recovery/regenerate", {
          password,
          code,
        });
        return (data?.recovery_codes ?? []) as string[];
      }, "Erreur lors de la régénération des codes de récupération"),
    [run],
  );

  return {
    startEnrollment,
    confirmEnrollment,
    regenerateRecoveryCodes,
    disable,
    isLoading,
    error,
  };
};
