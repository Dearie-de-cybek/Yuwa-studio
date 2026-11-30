import { View } from "react-native";
import { Col, Cols, Empty, Loading, Notice, Result, card } from "@/components/blocks";
import { Screen, goBack } from "@/components/screen";
import { Body, Button, Label } from "@/components/ui";
import { crm } from "@/lib/api";
import { mail } from "@/lib/contact";
import { useAction, useApi } from "@/lib/data";
import { ago } from "@/lib/format";
import { useMe } from "@/lib/session";
import type { Enquiry } from "@/lib/types";
import { c, font } from "@/theme";

export default function Messages() {
  const owner = useMe().role === "owner";
  const { data, error, reload, pull, refreshing } = useApi<{ enquiries: Enquiry[] }>(owner ? "enquiries" : null);
  const act = useAction();
  const waiting = data?.enquiries.filter((e) => !e.handled).length ?? 0;
  return (
    <Screen title="Messages" subtitle={data ? `${waiting} waiting for a reply` : "From the website"} back={goBack} standalone refreshing={refreshing} onRefresh={pull}>
      <Result error={act.error} />
      {!owner ? <Notice>Messages are for owners.</Notice> : !data ? <Loading error={error} retry={reload} /> : data.enquiries.length === 0 ? <Empty>Messages from the contact form appear here.</Empty> : data.enquiries.map((e) => (
        <View key={e.id} style={[card, { gap: 8, opacity: e.handled ? 0.6 : 1 }]}>
          <Label size={9} color={c.rose}>{e.handled ? "Handled" : "Waiting"} · {ago(e.at)}</Label>
          <Body size={15} style={{ fontFamily: font.semi }}>{e.name} · {e.email}</Body>
          <Body size={14} selectable>{e.message}</Body>
          <Cols>
            <Col><Button title="Reply" onPress={() => mail(e.email, "Your message to Yuwa")} /></Col>
            <Col><Button tone="blush" title={e.handled ? "Reopen" : "Handled"} disabled={act.busy} onPress={() => act.run(async () => { await crm(`enquiries/${e.id}`, "PATCH", { handled: !e.handled }); await reload(); })} /></Col>
          </Cols>
        </View>
      ))}
    </Screen>
  );
}
