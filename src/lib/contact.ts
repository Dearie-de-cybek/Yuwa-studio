// Handing off to the phone's own dialler, messages and mail.
import { Alert, Linking, Platform } from "react-native";

const number = (phone: string) => phone.replace(/[^\d+]/g, ""); // spaces and brackets break the link on iPhones
const go = (url: string, what: string) =>
  Linking.openURL(url).catch(() => Alert.alert(`Couldn't open ${what}`, "This device has no app set up for it."));

export const call = (phone: string) => go(`tel:${number(phone)}`, "the phone");
export function text(phone: string, body?: string) {
  // iPhones join the message with "&", Android with "?".
  const message = body ? `${Platform.OS === "ios" ? "&" : "?"}body=${encodeURIComponent(body)}` : "";
  return go(`sms:${number(phone)}${message}`, "messages");
}
export const mail = (email: string, subject?: string) => go(`mailto:${email}${subject ? `?subject=${encodeURIComponent(subject)}` : ""}`, "mail");
