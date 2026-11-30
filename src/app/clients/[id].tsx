import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Card, Col, Cols, Empty, Field, Loading, Result, Section } from "@/components/blocks";
import { BookingRow } from "@/components/bookings";
import { Screen, goBack } from "@/components/screen";
import { Button } from "@/components/ui";
import { crm } from "@/lib/api";
import { call, mail, text } from "@/lib/contact";
import { useAction, useApi } from "@/lib/data";
import type { Booking, Client } from "@/lib/types";

export default function ClientScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, reload } = useApi<{ client: Client; bookings: Booking[] }>(`clients/${id}`);
  const act = useAction();
  const [edit, setEdit] = useState<Partial<Client>>({});
  if (!data) return <Screen title="Client" back={goBack} standalone><Loading error={error} retry={reload} /></Screen>;
  const c = data.client;
  const notes = edit.notes ?? c.notes, tags = edit.tags ?? c.tags;
  const changed = notes !== c.notes || tags !== c.tags;
  return (
    <Screen title={c.name} subtitle={`${data.bookings.length} ${data.bookings.length === 1 ? "booking" : "bookings"}`} back={goBack} standalone
      footer={<Button title="Book them in  →" onPress={() => router.navigate({ pathname: "/new", params: { clientId: c.id } })} />}>
      <Cols>
        {!!c.phone && <Col><Button tone="ink" title="Call" onPress={() => call(c.phone)} /></Col>}
        {!!c.phone && <Col><Button tone="blush" title="Text" onPress={() => text(c.phone)} /></Col>}
        {!!c.email && <Col><Button tone="blush" title="Email" onPress={() => mail(c.email)} /></Col>}
      </Cols>
      <Card title="About them">
        <Field label="Tags" placeholder="VIP, student…" value={tags} onChangeText={(t) => setEdit({ ...edit, tags: t })} />
        <Field label="Notes: hair, preferences, allergies" value={notes} onChangeText={(t) => setEdit({ ...edit, notes: t })} multiline />
        <Result error={act.error} done={act.done} />
        {changed && <Button title="Save" disabled={act.busy} onPress={() => act.run(async () => { await crm(`clients/${id}`, "PATCH", { notes, tags }); await reload(); setEdit({}); }, "Saved.")} />}
      </Card>
      <Section title="History" />
      {data.bookings.length ? data.bookings.map((b) => <BookingRow key={b.ref} b={b} showDate />) : <Empty>No bookings yet.</Empty>}
    </Screen>
  );
}
