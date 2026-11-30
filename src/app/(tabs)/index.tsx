// Today: what's new, who's next, and anything that needs attention.
import { router } from "expo-router";
import { View } from "react-native";
import { Col, Cols, Empty, Loading, Notice, Row, Section, Stat, card } from "@/components/blocks";
import { BookingRow, open } from "@/components/bookings";
import { Screen } from "@/components/screen";
import { Body, Button, Display, Label, Press } from "@/components/ui";
import { useAlerts } from "@/lib/alerts";
import { call } from "@/lib/contact";
import { useApi } from "@/lib/data";
import { ago, money, prettyDate, t12 } from "@/lib/format";
import { useMe } from "@/lib/session";
import type { Options } from "@/lib/types";
import { c, font } from "@/theme";

export default function Today() {
  const me = useMe();
  const { data, error, reload, pull, refreshing, fresh, markSeen } = useAlerts();
  const { data: options } = useApi<Options>("options");
  const owner = me.role === "owner";
  const who = (id?: string) => (owner ? options?.staff.find((s) => s.id === id)?.name ?? "Unassigned" : undefined);
  const next = data?.today.find((b) => b.status === "confirmed" && !b.outcome) ?? data?.upcoming.find((b) => b.status === "confirmed");

  return (
    <Screen title={`Hi, ${me.name.split(" ")[0]}`} subtitle={options ? prettyDate(options.today) : "Loading…"} refreshing={refreshing} onRefresh={pull}>
      {!data ? <Loading error={error} retry={reload} /> : (
        <>
          {!!error && <Notice>Couldn&apos;t refresh. Showing what was loaded earlier.</Notice>}

          {fresh.length > 0 && (
            <View style={{ backgroundColor: c.butter, borderRadius: 24, padding: 14, gap: 10 }}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <Display size={22}>{fresh.length} new since you looked</Display>
                <Press onPress={markSeen} style={{ minHeight: 44, justifyContent: "center", paddingLeft: 12 }}><Label size={10}>Got it</Label></Press>
              </View>
              {fresh.slice(0, 6).map((a) => (
                <Press key={`${a.ref}-${a.what}`} onPress={() => open(a.ref)} style={{ backgroundColor: c.porcelain, borderRadius: 16, padding: 12 }}>
                  <Label size={9} color={c.rose}>{a.what === "booked" ? "New booking" : "Cancelled by client"} · {ago(a.at)}</Label>
                  <Body size={14} style={{ fontFamily: font.semi }}>{a.name} · {prettyDate(a.date)}, {t12(a.time)}</Body>
                  <Body size={12} color={c.muted} numberOfLines={1}>{a.serviceName.split(": ").pop()}</Body>
                </Press>
              ))}
            </View>
          )}

          {next ? (
            <View style={[card, { backgroundColor: c.rose, borderColor: c.rose, gap: 8 }]}>
              <Label size={10} color={c.butter}>Next in the chair</Label>
              <Press onPress={() => open(next.ref)}>
                <Display size={32} color={c.white}>{next.name}</Display>
                <Body size={14} color={c.white} style={{ fontFamily: font.semi }}>{prettyDate(next.date)}, {t12(next.time)} · {next.serviceName.split(": ").pop()}</Body>
              </Press>
              <Cols>
                <Col><Button tone="butter" title="Open" onPress={() => open(next.ref)} /></Col>
                {!!next.phone && <Col><Button tone="blush" title="Call" onPress={() => call(next.phone)} /></Col>}
              </Cols>
            </View>
          ) : <Empty>No appointments coming up this week.</Empty>}

          <Cols>
            <Col><Stat tone="blush" label="Today" value={String(data.today.length)} hint="appointments" onPress={() => router.navigate("/diary")} /></Col>
            <Col><Stat tone="butter" label="Next 7 days" value={String(data.upcoming.length)} hint="booked" onPress={() => router.navigate("/diary")} /></Col>
          </Cols>
          {owner && (
            <Cols>
              <Col><Stat tone="ink" label="This month" value={money(data.monthCents!)} hint="received" onPress={() => router.navigate("/money")} /></Col>
              <Col><Stat tone="pink" label="Messages" value={String(data.newEnquiries)} hint="waiting" onPress={() => router.push("/messages")} /></Col>
            </Cols>
          )}

          {!!data.failedRefunds?.length && (
            <>
              <Section title="Refunds to fix" />
              {data.failedRefunds.map((b) => <BookingRow key={b.ref} b={b} showDate />)}
            </>
          )}

          <Section title="Today" action="Diary" onAction={() => router.navigate("/diary")} />
          {data.today.length ? data.today.map((b) => <BookingRow key={b.ref} b={b} who={who(b.staffId)} />) : <Empty>Nothing booked today.</Empty>}

          {data.unmarked.length > 0 && (
            <>
              <Section title="How did these go?" />
              <Body size={12} color={c.muted}>Open each one and mark it completed or no-show.</Body>
              {data.unmarked.slice(-8).map((b) => <BookingRow key={b.ref} b={b} who={who(b.staffId)} showDate />)}
            </>
          )}

          {data.upcoming.length > 0 && (
            <>
              <Section title="Coming up" />
              {data.upcoming.slice(0, 6).map((b) => <BookingRow key={b.ref} b={b} who={who(b.staffId)} showDate />)}
            </>
          )}
          <Row icon="plus" title="Add a booking" hint="Phone call or walk-in" onPress={() => router.navigate("/new")} />
        </>
      )}
    </Screen>
  );
}
