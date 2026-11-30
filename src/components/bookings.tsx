// How a booking looks everywhere, and choosing days.
import { router } from "expo-router";
import { useEffect, useRef } from "react";
import { ScrollView, View, type ScrollViewInstance } from "react-native";
import { addDays, dateParts, money, owingCents, prettyDate, t12 } from "@/lib/format";
import type { Booking } from "@/lib/types";
import { c, font, radius } from "@/theme";
import { card } from "./blocks";
import { Body, Display, Label, Press } from "./ui";

export function statusOf(b: Pick<Booking, "status" | "outcome" | "payment">): [string, string, string] {
  if (b.payment === "refund_failed") return ["Refund failed", c.rose, c.white];
  if (b.outcome === "no_show") return ["No-show", c.ink, c.porcelain];
  if (b.outcome === "completed") return ["Completed", c.dusty, c.ink];
  return ({ pending: ["Awaiting payment", c.butter, c.ink], confirmed: ["Confirmed", c.pink, c.ink], cancelled: ["Cancelled", c.blush, c.berry], expired: ["Expired", c.blush, c.berry] } as const)[b.status] as [string, string, string];
}
export function Pill({ b }: { b: Pick<Booking, "status" | "outcome" | "payment"> }) {
  const [text, bg, fg] = statusOf(b);
  return <View style={{ alignSelf: "flex-start", backgroundColor: bg, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 }}><Label size={9} color={fg}>{text}</Label></View>;
}

export const open = (ref: string) => router.push({ pathname: "/booking/[ref]", params: { ref } });

export function BookingRow({ b, who, showDate }: { b: Booking; who?: string; showDate?: boolean }) {
  const owing = b.status === "confirmed" && b.paidCents !== undefined ? owingCents(b) : null;
  return (
    <Press onPress={() => open(b.ref)} accessibilityLabel={`${b.name}, ${prettyDate(b.date)} ${t12(b.time)}`} style={[card, { flexDirection: "row", gap: 12, padding: 12 }]}>
      <View style={{ width: 70, borderRadius: 16, backgroundColor: c.blush, alignItems: "center", justifyContent: "center", paddingVertical: 8 }}>
        <Display size={20}>{t12(b.time).split(" ")[0]}</Display>
        <Label size={9} color={c.rose}>{t12(b.time).split(" ")[1]}</Label>
        {showDate && <Label size={8} color={c.muted} style={{ marginTop: 4 }}>{dateParts(b.date).day} {dateParts(b.date).month}</Label>}
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Body size={15} numberOfLines={1} style={{ fontFamily: font.semi }}>{b.name}</Body>
        <Body size={12} color={c.muted} numberOfLines={2}>{b.serviceName.split(": ").pop()} · {b.mins} min{who ? ` · ${who}` : ""}</Body>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Pill b={b} />
          {!!owing && <Label size={9} color={c.rose}>{money(owing)} owing</Label>}
        </View>
      </View>
    </Press>
  );
}

const WIDTH = 62;
/** A row of days to choose from. The chosen one is scrolled into view. */
export function DateStrip({ from, count, value, onPick, marks }: { from: string; count: number; value: string | null; onPick: (d: string) => void; marks?: Set<string> }) {
  const scroll = useRef<ScrollViewInstance>(null);
  const days = Array.from({ length: count }, (_, i) => addDays(from, i));
  const index = value ? days.indexOf(value) : -1;
  useEffect(() => {
    const id = setTimeout(() => scroll.current?.scrollTo({ x: Math.max(0, (index - 1) * (WIDTH + 8)), animated: false }), 0);
    return () => clearTimeout(id);
  }, [from, index]);
  return (
    <ScrollView ref={scroll} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
      {days.map((d) => {
        const p = dateParts(d), on = d === value;
        return (
          <Press key={d} onPress={() => onPick(d)} accessibilityLabel={prettyDate(d)} accessibilityState={{ selected: on }} aria-selected={on}
            style={{ width: WIDTH, paddingVertical: 10, alignItems: "center", borderRadius: radius.pill, backgroundColor: on ? c.ink : c.blush }}>
            <Label size={9} color={on ? c.butter : c.muted}>{p.dow}</Label>
            <Display size={22} color={on ? c.porcelain : c.ink}>{p.day}</Display>
            <Label size={8} color={on ? c.porcelain : c.muted}>{p.month}</Label>
            <View style={{ width: 6, height: 6, borderRadius: 3, marginTop: 3, backgroundColor: marks?.has(d) ? c.rose : "transparent" }} />
          </Press>
        );
      })}
    </ScrollView>
  );
}
