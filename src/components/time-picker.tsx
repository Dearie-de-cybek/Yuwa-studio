// Pick a day and a start time: the times open online, or any other time typed in.
import { useEffect, useState } from "react";
import { openTimes } from "@/lib/api";
import { readTime, t12 } from "@/lib/format";
import { Field, Wrap } from "./blocks";
import { DateStrip } from "./bookings";
import { Body, Chip, Label } from "./ui";
import { c } from "@/theme";

type Props = { serviceId: number; today: string; date: string; time: string; onDate: (d: string) => void; onTime: (t: string) => void };

export function TimePicker({ serviceId, today, date, time, onDate, onTime }: Props) {
  const [days, setDays] = useState<Record<string, string[]> | null>(null);
  const [typed, setTyped] = useState("");

  useEffect(() => {
    let current = true;
    setDays(null);
    openTimes(serviceId).then((a) => current && setDays(a.days)).catch(() => current && setDays({}));
    return () => { current = false; };
  }, [serviceId]);

  const open = days?.[date] ?? [];
  return (
    <>
      <DateStrip from={today} count={90} value={date} onPick={(d) => { onDate(d); onTime(""); setTyped(""); }} marks={days ? new Set(Object.keys(days)) : undefined} />
      <Label size={10}>Open times (Adelaide)</Label>
      {!days ? <Body size={13} color={c.muted}>Loading open times…</Body>
        : open.length === 0 ? <Body size={13} color={c.muted}>Nothing is open online this day. You can still type a time.</Body>
        : <Wrap>{open.map((t) => <Chip key={t} title={t12(t)} active={time === t && !typed} onPress={() => { onTime(t); setTyped(""); }} />)}</Wrap>}
      <Field label="Or another time (24-hour, e.g. 17:30)" value={typed} keyboardType="numbers-and-punctuation"
        onChangeText={(x) => { setTyped(x); onTime(readTime(x) ?? ""); }} />
      {!!typed && !readTime(typed) && <Body size={12} color={c.rose}>Type the time like 09:30 or 17:00.</Body>}
    </>
  );
}
