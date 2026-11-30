import { router } from "expo-router";
import { useState } from "react";
import { Empty, Field, Loading, Row } from "@/components/blocks";
import { Screen, goBack } from "@/components/screen";
import { useApi } from "@/lib/data";
import { money, prettyDate } from "@/lib/format";
import type { ClientSummary } from "@/lib/types";

export default function Clients() {
  const [q, setQ] = useState("");
  const { data, error, reload, pull, refreshing } = useApi<{ clients: ClientSummary[] }>("clients");
  const shown = (data?.clients ?? []).filter((c) => `${c.name} ${c.phone} ${c.email} ${c.tags}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <Screen title="Clients" subtitle={data ? `${shown.length} ${shown.length === 1 ? "person" : "people"}` : "Loading…"} back={goBack} standalone refreshing={refreshing} onRefresh={pull}>
      <Field label="Search" placeholder="Name, mobile, email or tag" value={q} onChangeText={setQ} autoCorrect={false} />
      {!data ? <Loading error={error} retry={reload} /> : shown.length === 0 ? <Empty>{q ? "No one matches." : "Clients appear after their first booking."}</Empty> : shown.slice(0, 80).map((c) => (
        <Row key={c.id} icon="user" title={c.name}
          hint={[c.next ? `Next ${prettyDate(c.next)}` : c.last ? `Last ${prettyDate(c.last)}` : c.phone || c.email, c.spentCents !== null ? money(c.spentCents) : "", c.noShows ? `${c.noShows} no-show` : ""].filter(Boolean).join(" · ")}
          onPress={() => router.push({ pathname: "/clients/[id]", params: { id: c.id } })} />
      ))}
    </Screen>
  );
}
