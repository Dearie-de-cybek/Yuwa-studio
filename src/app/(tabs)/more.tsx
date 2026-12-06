import { router } from "expo-router";
import { Linking, View } from "react-native";
import { Row, Section, card, useConfirm } from "@/components/blocks";
import { Screen } from "@/components/screen";
import { Body, Display, Label } from "@/components/ui";
import { API } from "@/lib/api";
import { useSession } from "@/lib/session";
import { c } from "@/theme";

export default function More() {
  const { user, signOut } = useSession();
  const [ask, sheet] = useConfirm();
  if (!user) return null;
  const owner = user.role === "owner";
  const web = `${API || (globalThis.location?.origin ?? "")}/admin`;
  return (
    <Screen title="More" subtitle="Clients, time off and your account">
      {sheet}
      <View style={[card, { backgroundColor: c.ink, borderColor: c.ink, gap: 4 }]}>
        <Label size={10} color={c.butter}>{user.role}</Label>
        <Display size={28} color={c.porcelain}>{user.name}</Display>
        <Body size={13} color={c.dusty}>{user.email}</Body>
      </View>
      <Section title="Studio" />
      <Row icon="user" title="Clients" hint="History, notes and contact" onPress={() => router.push("/clients")} />
      <Row icon="clock" title="Time off" hint="Days off, holidays and blocked time" onPress={() => router.push("/time-off")} />
      {owner && <Row icon="clock" title="Waitlist" hint="Offer open appointments" onPress={() => router.push("/waitlist")} />}
      {owner && <Row icon="chat" title="Messages" hint="From the website's contact form" onPress={() => router.push("/messages")} />}
      <Row icon="web" title="Open the web studio" hint={owner ? "Website, app content, team and reports" : "Your diary and hours"} onPress={() => Linking.openURL(web)} />
      <Section title="Account" />
      <Row icon="exit" title="Sign out" onPress={async () => { if (await ask({ title: "Sign out?", body: "You'll need your email and password to get back in.", yes: "Sign out" })) signOut(); }} />
      <Body size={12} color={c.muted} style={{ textAlign: "center" }}>Change your password or hours under Team &amp; hours in the web studio.</Body>
    </Screen>
  );
}
