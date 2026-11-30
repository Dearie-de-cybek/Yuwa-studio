// Loading and changing data. Screens refresh whenever they come back into view.
import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { AppState } from "react-native";
import { crm, type ApiError } from "./api";

/** `every` also refreshes on a timer (milliseconds) while the screen is showing. */
export function useApi<T>(path: string | null, every?: number) {
  const [state, setState] = useState<{ path: string | null; data: T | null; error: string }>({ path, data: null, error: "" });
  const [refreshing, setRefreshing] = useState(false);
  const latest = useRef(0);

  const reload = useCallback(async () => {
    if (!path) return;
    const mine = ++latest.current; // only the newest request may answer
    try {
      const data = await crm<T>(path);
      if (mine === latest.current) setState({ path, data, error: "" });
    } catch (e) {
      // Keep showing what we have for this screen; say that it may be old.
      if (mine === latest.current) setState((s) => ({ path, data: s.path === path ? s.data : null, error: (e as ApiError).message }));
    }
  }, [path]);

  useFocusEffect(useCallback(() => {
    reload();
    const sub = AppState.addEventListener("change", (s) => { if (s === "active") reload(); });
    const timer = every ? setInterval(() => { if (AppState.currentState === "active") reload(); }, every) : undefined;
    return () => { sub.remove(); if (timer) clearInterval(timer); };
  }, [reload, every]));

  const pull = useCallback(() => { setRefreshing(true); reload().finally(() => setRefreshing(false)); }, [reload]);
  const current = state.path === path;
  return { data: current ? state.data : null, error: current ? state.error : "", reload, pull, refreshing };
}

/** One change at a time, with what happened afterwards. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const running = useRef(false);
  const run = useCallback(async (work: () => Promise<unknown>, message = "") => {
    if (running.current) return false;
    running.current = true; setBusy(true); setError(""); setDone("");
    try { await work(); setDone(message); return true; }
    catch (e) { setError((e as Error).message); return false; }
    finally { running.current = false; setBusy(false); }
  }, []);
  const clear = useCallback(() => { setError(""); setDone(""); }, []);
  return { busy, error, done, run, clear, setError };
}
