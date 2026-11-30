// "New since you last looked": online bookings and client cancellations, checked every minute while the app is open.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, use, useCallback, useEffect, useState, type ReactNode } from "react";
import { useApi } from "./data";
import { useMe } from "./session";
import type { Activity, Overview } from "./types";

type Alerts = ReturnType<typeof useApi<Overview>> & { fresh: Activity[]; markSeen: () => void };
const Ctx = createContext<Alerts | null>(null);

export function AlertsProvider({ children }: { children: ReactNode }) {
  const me = useMe();
  const overview = useApi<Overview>("overview", 60_000);
  const key = `yuwa.studio.seen.${me.id}`;
  const [seen, setSeen] = useState<string | null>(null);

  useEffect(() => {
    // First time on this phone: only the last day counts as new.
    const dayAgo = new Date(Date.now() - 86400_000).toISOString();
    AsyncStorage.getItem(key).then((v) => setSeen(v ?? dayAgo)).catch(() => setSeen(dayAgo));
  }, [key]);

  const fresh = seen ? (overview.data?.activity ?? []).filter((a) => a.at > seen) : [];
  const newest = overview.data?.activity[0]?.at;
  const markSeen = useCallback(() => {
    if (!newest) return;
    setSeen(newest);
    AsyncStorage.setItem(key, newest).catch(() => {});
  }, [key, newest]);

  return <Ctx value={{ ...overview, fresh, markSeen }}>{children}</Ctx>;
}

export function useAlerts() {
  const a = use(Ctx);
  if (!a) throw new Error("useAlerts must be used inside AlertsProvider");
  return a;
}
