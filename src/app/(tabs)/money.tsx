// What came in and went out. Owners only.
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { Card, Col, Cols, Empty, Loading, Notice, Stat, card } from "@/components/blocks";
import { open } from "@/components/bookings";
import { Screen } from "@/components/screen";
import { Body, Chip, Press } from "@/components/ui";
import { useApi } from "@/lib/data";
import { addDays, cap, money, prettyDate } from "@/lib/format";
import { useMe } from "@/lib/session";
import type { Ledger, Options } from "@/lib/types";
import { c, font } from "@/theme";

const ranges = ["Today", "7 days", "This month", "Last month"] as const;
const kinds: Record<string, string> = { fee: "Booking fees", full: "Paid in full online", balance: "In person and by link", refund: "Refunds" };

function span(range: (typeof ranges)[number], today: string): [string, string] {
  const first = `${today.slice(0, 8)}01`;
  if (range === "Today") return [today, today];
  if (range === "7 days") return [addDays(today, -6), today];
  if (range === "This month") return [first, today];
  const end = addDays(first, -1);
  return [`${end.slice(0, 8)}01`, end];
}

const Split = ({ title, data, names }: { title: string; data: Record<string, number>; names?: Record<string, string> }) => (
  <Card title={title}>
    {Object.keys(data).length === 0 ? <Body size={13} color={c.muted}>Nothing yet.</Body> : Object.entries(data).map(([k, v]) => (
      <View key={k} style={{ flexDirection: "row", justifyContent: "space-between", gap: 10 }}>
        <Body size={14}>{names?.[k] ?? cap(k)}</Body>
        <Body size={14} color={v < 0 ? c.rose : c.ink} style={{ fontFamily: font.bold }}>{money(v)}</Body>
      </View>
    ))}
  </Card>
);

export default function Money() {
  const owner = useMe().role === "owner";
  const options = useApi<Options>("options");
  const [range, setRange] = useState<(typeof ranges)[number]>("This month");
  const [from, to] = options.data ? span(range, options.data.today) : [null, null];
  const ledger = useApi<Ledger>(owner && from ? `payments?from=${from}&to=${to}` : null);
  const l = ledger.data;
  const sum = (test: (n: number) => boolean) => (l?.entries ?? []).reduce((n, e) => (test(e.cents) ? n + e.cents : n), 0);

  return (
    <Screen title="Money" subtitle={from ? (from === to ? prettyDate(from) : `${prettyDate(from)} to ${prettyDate(to!)}`) : "Loading…"} refreshing={ledger.refreshing} onRefresh={ledger.pull}
      below={
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingTop: 12 }}>
          {ranges.map((r) => <Chip key={r} title={r} active={range === r} onPress={() => setRange(r)} />)}
        </ScrollView>
      }>
      {!owner ? <Notice>Takings are for owners.</Notice> : !l ? <Loading error={ledger.error || options.error} retry={() => { options.reload(); ledger.reload(); }} /> : (
        <>
          {!!ledger.error && <Notice>Couldn&apos;t refresh. Showing what was loaded earlier.</Notice>}
          <Stat tone="rose" height={170} label="Net received" value={money(l.total)} hint={`${l.entries.length} ${l.entries.length === 1 ? "transaction" : "transactions"}`} />
          <Cols>
            <Col><Stat tone="butter" label="Money in" value={money(sum((n) => n > 0))} /></Col>
            <Col><Stat tone="ink" label="Refunded" value={money(Math.abs(sum((n) => n < 0)))} /></Col>
          </Cols>
          <Split title="By type" data={l.byKind} names={kinds} />
          <Split title="By method" data={l.byMethod} />
          {l.entries.some((e) => e.method === "test") && <Notice>Entries marked &quot;Test&quot; are pretend payments made while Stripe isn&apos;t connected.</Notice>}
          {l.entries.length === 0 ? <Empty>No payments in these dates.</Empty> : l.entries.slice(0, 100).map((e) => (
            <Press key={e.id} onPress={() => open(e.ref)} style={[card, { flexDirection: "row", alignItems: "center", gap: 12, padding: 12 }]}>
              <View style={{ flex: 1 }}>
                <Body size={14} numberOfLines={1} style={{ fontFamily: font.semi }}>{e.name || e.ref}</Body>
                <Body size={12} color={c.muted}>{prettyDate(e.date)} · {cap(e.kind)} · {cap(e.method)}</Body>
              </View>
              <Body size={16} color={e.cents < 0 ? c.rose : c.ink} style={{ fontFamily: font.bold }}>{money(e.cents)}</Body>
            </Press>
          ))}
          {l.entries.length > 100 && <Body size={12} color={c.muted} style={{ textAlign: "center" }}>Showing the latest 100. Download the full list from the web studio.</Body>}
        </>
      )}
    </Screen>
  );
}
