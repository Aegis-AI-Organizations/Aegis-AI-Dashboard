import { vi } from "vitest";

// Node's experimental global localStorage can shadow jsdom's and is unusable
// without a backing file: install a plain in-memory Storage instead.
export const installMemoryStorage = (): Storage => {
  const data = new Map<string, string>();
  const storage = {
    getItem: (k: string) => (data.has(k) ? data.get(k)! : null),
    setItem: (k: string, v: string) => void data.set(k, String(v)),
    removeItem: (k: string) => void data.delete(k),
    clear: () => data.clear(),
    key: (i: number) => [...data.keys()][i] ?? null,
    get length() {
      return data.size;
    },
  } as Storage;
  vi.stubGlobal("localStorage", storage);
  return storage;
};
