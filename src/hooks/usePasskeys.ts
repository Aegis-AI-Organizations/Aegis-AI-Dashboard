import { useState, useCallback } from "react";
import {
  startAuthentication,
  startRegistration,
} from "@simplewebauthn/browser";
import { api } from "../api/Axios";
import { saveDeviceTokenFrom, withDeviceToken } from "../utils/deviceToken";

export interface Passkey {
  id: string;
  name: string;
  created_at?: string;
  last_used_at?: string | null;
}

export interface PasskeyLoginResult {
  access_token: string;
  user?: unknown;
}

// Closing or refusing the browser dialog is not an error worth showing.
export const isPasskeyCancelled = (err: unknown) => {
  const name = (err as { name?: string } | null)?.name;
  return name === "NotAllowedError" || name === "AbortError";
};

export const usePasskeys = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(
    async <T>(action: () => Promise<T>, fallback: string): Promise<T> => {
      setIsLoading(true);
      setError(null);
      try {
        return await action();
      } catch (err: any) {
        if (!isPasskeyCancelled(err)) {
          setError(err.response?.data?.error || fallback);
        }
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  const list = useCallback(
    () =>
      run(async () => {
        const { data } = await api.get("/auth/passkeys");
        return (data?.passkeys ?? []) as Passkey[];
      }, "Erreur lors du chargement des passkeys"),
    [run],
  );

  // Returns the recovery codes issued with the first passkey, or [].
  // A cancelled browser dialog resolves to [] without an error.
  const register = useCallback(
    async (name: string, password: string): Promise<string[]> => {
      try {
        return await run(async () => {
          const { data: start } = await api.post(
            "/auth/passkey/register/start",
            { password },
          );
          const credential = await startRegistration({
            optionsJSON: start.options,
          });
          const { data } = await api.post("/auth/passkey/register/finish", {
            credential,
            name,
          });
          return (data?.recovery_codes ?? []) as string[];
        }, "Impossible d'ajouter la passkey");
      } catch (err) {
        if (isPasskeyCancelled(err)) return [];
        throw err;
      }
    },
    [run],
  );

  const remove = useCallback(
    (id: string, password: string) =>
      run(async () => {
        await api.delete(`/auth/passkeys/${encodeURIComponent(id)}`, {
          data: { password },
        });
      }, "Impossible de supprimer la passkey"),
    [run],
  );

  const authenticate = useCallback(
    async (mfaToken?: string): Promise<PasskeyLoginResult | null> => {
      try {
        return await run(async () => {
          const { data: start } = await api.post(
            "/auth/passkey/login/start",
            mfaToken ? { mfa_token: mfaToken } : {},
          );
          const credential = await startAuthentication({
            optionsJSON: start.options,
          });
          const { data } = await api.post(
            "/auth/passkey/login/finish",
            withDeviceToken({
              challenge_id: start.challenge_id,
              credential,
            }),
          );
          saveDeviceTokenFrom(data);
          return data as PasskeyLoginResult;
        }, "Connexion par passkey impossible");
      } catch (err) {
        if (isPasskeyCancelled(err)) return null;
        throw err;
      }
    },
    [run],
  );

  const loginWithPasskey = useCallback(() => authenticate(), [authenticate]);
  const verifyMfaWithPasskey = useCallback(
    (mfaToken: string) => authenticate(mfaToken),
    [authenticate],
  );

  return {
    list,
    register,
    remove,
    loginWithPasskey,
    verifyMfaWithPasskey,
    isLoading,
    error,
  };
};
