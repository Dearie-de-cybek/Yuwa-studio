// Days off, holidays and blocked hours. Online booking stops offering that time at once.
import { useState } from "react";
import { Card, Col, Cols, Empty, Field, Loading, Notice, Result, Row, Section, Wrap, useConfirm } from "@/components/blocks";
import { DateStrip } from "@/components/bookings";
import { Screen, goBack } from "@/components/screen";
import { Button, Chip, Label } from "@/components/ui";
import { crm } from "@/lib/api";
import { useAction, useApi } from "@/lib/data";
import { prettyDate, readTime, t12 } from "@/lib/format";
import { useMe } from "@/lib/session";
import type { Options, TimeOff } from "@/lib/types";

export default function TimeOffScreen() {
  const me = useMe();
  const owner = me.role === "owner";
  const options = useApi<Options>("options");
  const list = useApi<{ timeOff: TimeOff[] }>("timeoff");
  const act = useAction();
  const [ask, sheet] = useConfirm();
  const [staffId, setStaff] = useState(owner ? "" : me.id);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [whole, setWhole] = useState(true);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [reason, setReason] = useState("");
  const [clashes, setClashes] = useState<string[]>([]);
  const name = (id: string | null) => (id === null ? "Whole studio" : options.data?.staff.find((s) => s.id === id)?.name ?? "Former team member");
  const timesOk = whole || (!!readTime(start) && !!readTime(end) && readTime(end)! > readTime(start)!);

  const add = () => act.run(async () => {
    const r = await crm<{ clashes: string[] }>("timeoff", "POST", { staffId, from, to: to || from, start: whole ? "" : readTime(start), end: whole ? "" : readTime(end), reason });
    setClashes(r.clashes); setFrom(""); setTo(""); setReason(""); setStart(""); setEnd(""); setWhole(true);
    await list.reload();
  }, "Time off added.");
  const remove = async (t: TimeOff) => {
    if (await ask({ title: "Remove this time off?", body: "Clients will be able to book that time again.", yes: "Remove" })) act.run(async () => { await crm(`timeoff/${t.id}`, "DELETE", {}); await list.reload(); }, "Removed.");
  };

  return (
    <Screen title="Time off" subtitle="Block days or hours" back={goBack} standalone refreshing={list.refreshing} onRefresh={list.pull}>
      {sheet}
      <Result error={act.error} done={act.done} />
      {clashes.length > 0 && <Notice>These bookings fall in that time and have not been moved: {clashes.join("; ")}</Notice>}
      {!options.data ? <Loading error={options.error} retry={options.reload} /> : (
        <Card title="Add time off">
          {owner && (
            <>
              <Label size={10}>Who</Label>
              <Wrap>
                <Chip title="Whole studio" active={!staffId} onPress={() => setStaff("")} />
                {options.data.staff.filter((s) => s.active).map((s) => <Chip key={s.id} title={s.name.split(" ")[0]} active={staffId === s.id} onPress={() => setStaff(s.id)} />)}
              </Wrap>
            </>
          )}
          <Label size={10}>First day</Label>
          <DateStrip from={options.data.today} count={180} value={from || null} onPick={(d) => { setFrom(d); setTo((t) => (t < d ? d : t)); }} />
          {!!from && (
            <>
              <Label size={10}>Last day</Label>
              <DateStrip from={from} count={60} value={to || from} onPick={setTo} />
            </>
          )}
          <Wrap>
            <Chip title="Whole day" active={whole} onPress={() => setWhole(true)} />
            <Chip title="Some hours" active={!whole} onPress={() => setWhole(false)} />
          </Wrap>
          {!whole && (
            <Cols>
              <Col><Field label="From (24-hour)" placeholder="12:00" value={start} onChangeText={setStart} keyboardType="numbers-and-punctuation" /></Col>
              <Col><Field label="To" placeholder="14:00" value={end} onChangeText={setEnd} keyboardType="numbers-and-punctuation" /></Col>
            </Cols>
          )}
          <Field label="Reason (optional)" value={reason} onChangeText={setReason} />
          <Button title={from ? "Add time off" : "Choose the first day"} disabled={act.busy || !from || !timesOk} onPress={add} />
        </Card>
      )}
      <Section title="Coming up" />
      {!list.data ? <Loading error={list.error} retry={list.reload} /> : list.data.timeOff.length === 0 ? <Empty>No time off coming up.</Empty> : list.data.timeOff.map((t) => (
        <Row key={t.id} icon="clock" title={`${name(t.staffId)} · ${prettyDate(t.from)}${t.to !== t.from ? ` to ${prettyDate(t.to)}` : ""}`}
          hint={[t.start ? `${t12(t.start)} to ${t12(t.end!)}` : "All day", t.reason, owner || t.staffId === me.id ? "Tap to remove" : ""].filter(Boolean).join(" · ")}
          onPress={owner || t.staffId === me.id ? () => remove(t) : undefined} />
      ))}
    </Screen>
  );
}
