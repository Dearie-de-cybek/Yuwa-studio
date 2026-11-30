// Everything goes through the website's CRM API, so the phone and the web studio are always the same diary.
import Constants from "expo-constants";
import { Platform } from "react-native";

// Dev on a phone: the website is assumed to run on the same computer as Expo, port 3000.
// For a store build set EXPO_PUBLIC_API_URL to the live https address.
const devHost = Constants.expoConfig?.hostUri?.split(":")[0] ?? "localhost";
export const API =
  process.env.EXPO_PUBLIC_API_URL ??
  (__DEV__ ? (Platform.OS === "web" ? "" : `http://${devHost}:3000`) : "https://yuwahairworld.com.au");

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

let key = "";
let signedOut = () => {};
export const setKey = (next: string) => { key = next; };
export const onSignedOut = (fn: () => void) => { signedOut = fn; };

async function send<T>(path: string, method: string, body?: object): Promise<T> {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 20000);
  const sentKey = key;
  try {
    const r = await fetch(`${API}${path}`, {
      method, signal: stop.signal,
      headers: { "x-yuwa-app": "studio", ...(sentKey && { Authorization: `Bearer ${sentKey}` }), ...(body && { "Content-Type": "application/json" }) },
      body: body && JSON.stringify(body),
      credentials: "omit",
    });
    const j = await r.json();
    if (!r.ok) {
      // Only the key that was refused is thrown away: a late reply must not sign out a fresh sign-in.
      if (r.status === 401 && sentKey && sentKey === key) signedOut();
      throw new ApiError(j.message ?? "Something went wrong.", r.status);
    }
    return j as T;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError("Can't reach the studio server. Check your connection and try again.", 0);
  } finally {
    clearTimeout(timer);
  }
}

/** A staff request, e.g. crm("bookings/YW-1/cancel", "POST", { keep: "fee" }). */
export const crm = <T = unknown>(path: string, method = "GET", body?: object) => send<T>(`/api/crm/${path}`, method, body);
/** Open times, as clients see them. */
export const openTimes = (serviceId: number) => send<{ today: string; days: Record<string, string[]> }>(`/api/availability?service=${serviceId}`, "GET");
