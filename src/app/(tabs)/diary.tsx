// The diary: one day at a time, or search every booking.
import { router } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { Empty, Field, Loading, Notice } from "@/components/blocks";
import { BookingRow, DateStrip } from "@/components/bookings";
import { Screen } from "@/components/screen";
import { Body, Button, Chip, Label, Press } from "@/components/ui";
import { useApi } from "@/lib/data";
import { addDays, prettyDate, t12 } from "@/lib/format";
import { useMe } from "@/lib/session";
import type { Booking, Options, TimeOff } from "@/lib/types";
import { c } from "@/theme";

export default function Diary() {
  const owner = useMe().role === "owner";
  const { data: options, error: optionsError, reload: retry } = useApi<Options>("options");
  const [picked, setPicked] = useState<string | null>(null);
  const [staff, setStaff] = useState("");
  const [query, setQuery] = useState("");
  const date = picked ?? options?.today ?? null;
  const from = options && addDays(options.today, -14);
  const searching = query.trim().length > 1;
  // One request covers the whole strip, so changing day is instant and days with bookings are marked.
  const range = useApi<{ bookings: Booking[] }>(from ? `bookings?from=${from}&to=${addDays(from, 104)}` : null, 60_000);
  const outside = !!date && !!from && (date < from || date > addDays(from, 104));
  const single = useApi<{ bookings: Booking[] }>(outside ? `bookings?from=${date}&to=${date}` : null);
  const found = useApi<{ bookings: Booking[] }>(searching ? `bookings?q=${encodeURIComponent(query.trim())}` : null);
  const off = useApi<{ timeOff: TimeOff[] }>("timeoff");
  const source = outside ? single : range;

  const mine = (b: Booking) => (!staff || b.staffId === staff) && b.status !== "expired";
  const day = (source.data?.bookings ?? []).filter((b) => b.date === date && mine(b));
  const live = day.filter((b) => b.status !== "cancelled"), gone = day.filter((b) => b.status === "cancelled");
  const away = (off.data?.timeOff ?? []).filter((t) => date && date >= t.from && date <= t.to && (!staff || t.staffId === null || t.staffId === staff));
  const name = (id?: string | null) => (id === null ? "Studio" : options?.staff.find((s) => s.id === id)?.name ?? "Unassigned");
  const marks = new Set((range.data?.bookings ?? []).filter((b) => mine(b) && b.status !== "cancelled").map((b) => b.date));

  return (
    <Screen title="Diary" subtitle={date ? prettyDate(date) : "Loading…"} refreshing={source.refreshing} onRefresh={() => { source.pull(); off.reload(); }}
      right={date && options && date !== options.today ? <Press onPress={() => setPicked(null)} style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: 14, borderRadius: 22, backgroundColor: c.butter }}><Label size={10}>Today</Label></Press> : undefined}
      below={options && from ? (
        <View style={{ paddingTop: 12, paddingHorizontal: 16, gap: 10 }}>
          {!searching && <DateStrip from={from} count={105} value={date} onPick={setPicked} marks={marks} />}
          {owner && !searching && options.staff.length > 1 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              <Chip title="Everyone" active={!staff} onPress={() => setStaff("")} />
              {options.staff.filter((s) => s.active && s.bookable).map((s) => <Chip key={s.id} title={s.name.split(" ")[0]} active={staff === s.id} onPress={() => setStaff(s.id)} />)}
            </ScrollView>
          )}
        </View>
      ) : undefined}>
      <Field label="Search all bookings" placeholder="Name, mobile or reference" value={query} onChangeText={setQuery} autoCorrect={false} returnKeyType="search" />
      {!options ? <Loading error={optionsError} retry={retry} /> : searching ? (
        !found.data ? <Loading error={found.error} retry={found.reload} />
          : found.data.bookings.length === 0 ? <Empty>No bookings match.</Empty>
          : [...found.data.bookings].reverse().slice(0, 40).map((b) => <BookingRow key={b.ref} b={b} who={owner ? name(b.staffId) : undefined} showDate />)
      ) : !source.data ? <Loading error={source.error} retry={source.reload} /> : (
        <>
          {!!source.error && <Notice>Couldn&apos;t refresh. Showing what was loaded earlier.</Notice>}
          {away.map((t) => <Notice key={t.id}>{name(t.staffId)} away{t.start ? ` ${t12(t.start)} to ${t12(t.end!)}` : " all day"}{t.reason ? ` · ${t.reason}` : ""}</Notice>)}
          {live.length ? live.map((b) => <BookingRow key={b.ref} b={b} who={owner ? name(b.staffId) : undefined} />) : <Empty>Nothing booked on this day.</Empty>}
          <Button title="Book this day" onPress={() => router.navigate({ pathname: "/new", params: { date: date! } })} />
          {gone.length > 0 && <Body size={12} color={c.muted} style={{ marginTop: 8 }}>Cancelled</Body>}
          {gone.map((b) => <BookingRow key={b.ref} b={b} />)}
        </>
      )}
    </Screen>
  );
}
