// Who is signed in. The sign-in key lives in the phone's encrypted storage (Keychain / Keystore).
import * as SecureStore from "expo-secure-store";
import { createContext, use, useCallback, useEffect, useState, type ReactNode } from "react";
import { Platform } from "react-native";
import { ApiError, crm, onSignedOut, setKey } from "./api";
import type { Me } from "./types";

const KEY = "yuwa.studio.key";
// The browser preview has no secure storage: the key lasts as long as the tab.
const web = Platform.OS === "web";
const read = async () => (web ? globalThis.sessionStorage?.getItem(KEY) ?? null : SecureStore.getItemAsync(KEY));
const write = async (value: string | null) => {
  if (web) { if (value) globalThis.sessionStorage?.setItem(KEY, value); else globalThis.sessionStorage?.removeItem(KEY); return; }
  if (value) await SecureStore.setItemAsync(KEY, value); else await SecureStore.deleteItemAsync(KEY);
};

type Session = {
  ready: boolean; user: Me | null; offline: boolean; setupNeeded: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  retry: () => void;
};
const Ctx = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<Me | null>(null);
  const [offline, setOffline] = useState(false);
  const [setupNeeded, setSetup] = useState(false);

  const forget = useCallback(() => { setKey(""); setUser(null); write(null).catch(() => {}); }, []);

  const restore = useCallback(async () => {
    setOffline(false);
    try {
      const saved = await read().catch(() => null);
      setKey(saved ?? "");
      const me = await crm<{ user: Me | null; setup: boolean }>("me");
      setSetup(me.setup);
      if (me.user) setUser(me.user); else if (saved) forget();
    } catch (e) {
      // No connection: keep the key and let them try again.
      if ((e as ApiError).status === 401) forget(); else setOffline(true);
    } finally { setReady(true); }
  }, [forget]);

  useEffect(() => { onSignedOut(forget); restore(); }, [forget, restore]);

  const signIn = useCallback(async (email: string, password: string) => {
    setKey("");
    const r = await crm<{ user: Me; token: string }>("login", "POST", { email, password });
    setKey(r.token);
    await write(r.token).catch(() => {}); // if storage fails they simply sign in again next time
    setOffline(false); setUser(r.user);
  }, []);

  const signOut = useCallback(async () => {
    await crm("logout", "POST", {}).catch(() => {});
    forget();
  }, [forget]);

  return <Ctx value={{ ready, user, offline, setupNeeded, signIn, signOut, retry: restore }}>{children}</Ctx>;
}

export function useSession() {
  const s = use(Ctx);
  if (!s) throw new Error("useSession must be used inside SessionProvider");
  return s;
}
/** The signed-in person, on screens that are only shown when there is one. */
export const useMe = () => useSession().user!;
export const canMoney = (u: Me) => u.role === "owner" || u.canTakePayments;
