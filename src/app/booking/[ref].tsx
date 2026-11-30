// One booking: contact the client, take money, move, cancel, mark how it went.
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Share, View } from "react-native";
import { Card, Col, Cols, Field, Loading, Notice, Result, Row, card, useConfirm } from "@/components/blocks";
import { Pill } from "@/components/bookings";
import { Screen, goBack } from "@/components/screen";
import { TimePicker } from "@/components/time-picker";
import { Body, Button, Chip, Display, Label } from "@/components/ui";
import { crm } from "@/lib/api";
import { useAction, useApi } from "@/lib/data";
import { call, mail, text } from "@/lib/contact";
import { cap, money, owingCents, prettyDate, t12 } from "@/lib/format";
import { canMoney, useMe } from "@/lib/session";
import type { Detail, Options } from "@/lib/types";
import { useAndroidBack } from "@/lib/use-android-back";
import { c, font } from "@/theme";

type Mode = "view" | "move" | "cancel" | "price" | "refund";

export default function BookingScreen() {
  const { ref } = useLocalSearchParams<{ ref: string }>();
  const me = useMe();
  const { data, error, reload, pull, refreshing } = useApi<Detail>(`bookings/${ref}`);
  const { data: options } = useApi<Options>("options");
  const act = useAction();
  const [ask, sheet] = useConfirm();
  const [mode, setMode] = useState<Mode>("view");
  const [move, setMove] = useState({ date: "", time: "", staffId: "" });
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState<string | null>(null);
  const show = (m: Mode) => { act.clear(); setAmount(""); setMode(m); };
  useAndroidBack(mode !== "view", () => show("view"));

  if (!data || !options) return <Screen title="Booking" subtitle={ref} back={goBack} standalone><Loading error={error} retry={reload} /></Screen>;
  const b = data.booking;
  const owner = me.role === "owner", cash = canMoney(me);
  const live = b.status === "confirmed" || b.status === "pending";
  const past = b.date <= options.today;
  const online = b.payment === "paid" || b.payment === "refund_failed";
  const charge = b.charge ?? b.fee, held = charge - (b.refunded ?? 0);
  const links = (b.extras ?? []).filter((e) => e.cents > e.refunded);
  const owing = owingCents(b);
  const who = options.staff.find((s) => s.id === b.staffId)?.name ?? "Unassigned";

  /** Send a change, then show the booking as it now is. */
  const send = (path: string, body: object, done: string, method = "POST") =>
    act.run(async () => { try { await crm(`bookings/${ref}${path}`, method, body); } finally { await reload(); } setMode("view"); }, done);

  const outcome = async (value: "completed" | "no_show" | null) => {
    if (value === "no_show" && !(await ask({ title: "Mark as no-show?", body: online && charge > b.fee ? `$${b.fee} is kept and $${charge - b.fee} is refunded to the client.` : "The booking fee is kept.", yes: "Yes, no-show" }))) return;
    send("/outcome", { outcome: value }, value ? "Marked." : "Mark removed.");
  };
  const cancel = async (keep: "nothing" | "fee" | "all", body: string) => {
    if (await ask({ title: "Cancel this booking?", body, yes: "Cancel booking" })) send("/cancel", { keep }, "Booking cancelled.");
  };
  const refundLink = async (id: string, cents: number) => {
    if (await ask({ title: `Refund ${money(cents)}?`, body: "It goes back to the client's card now.", yes: "Refund" })) send("/card-refund", { id, amount: cents / 100 }, "Refunded.");
  };
  const refundOnline = async () => {
    if (await ask({ title: `Refund $${amount}?`, body: "It goes back to the client's card now. The booking stays.", yes: "Refund" })) send("/refund", { amount: Number(amount) }, "Refunded.");
  };
  const startMove = () => { setMove({ date: b.date < options.today ? options.today : b.date, time: "", staffId: b.staffId ?? "" }); show("move"); };
  const saveMove = (force: boolean) => send("/reschedule", { ...move, force }, "Booking moved. The client is emailed.");

  const footer = mode === "move" ? (
    <>
      <Result error={act.error} />
      {act.error.includes("clashes") && <Button tone="ink" title="Move it anyway" disabled={act.busy} onPress={() => saveMove(true)} />}
      <Button title={move.time ? `Move to ${prettyDate(move.date)}, ${t12(move.time)}` : "Tap a new time"} disabled={act.busy || !move.time} onPress={() => saveMove(false)} />
      <Button tone="blush" title="Keep current time" onPress={() => show("view")} />
    </>
  ) : mode === "view" && cash && b.status === "confirmed" ? (
    <Button title={owing ? `Take payment · ${money(owing)} owing` : "Take payment"} onPress={() => router.push({ pathname: "/pay/[ref]", params: { ref: b.ref } })} />
  ) : undefined;

  return (
    <Screen title={mode === "move" ? "New time" : b.name} subtitle={`Ref ${b.ref}`} back={mode === "view" ? goBack : () => show("view")} standalone footer={footer} refreshing={refreshing} onRefresh={pull}>
      {sheet}
      {mode !== "move" && <Result error={act.error} done={act.done} />}
      {!!error && <Notice>Couldn&apos;t refresh. Showing what was loaded earlier.</Notice>}

      {mode === "move" ? (
        <>
          <TimePicker serviceId={b.serviceId} today={options.today} date={move.date} time={move.time} onDate={(date) => setMove((m) => ({ ...m, date }))} onTime={(time) => setMove((m) => ({ ...m, time }))} />
          {owner && (
            <>
              <Label size={10}>Stylist</Label>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {options.staff.filter((s) => s.active && s.bookable).map((s) => <Chip key={s.id} title={s.name.split(" ")[0]} active={move.staffId === s.id} onPress={() => setMove((m) => ({ ...m, staffId: s.id }))} />)}
              </View>
            </>
          )}
        </>
      ) : (
        <>
          <View style={[card, { backgroundColor: c.blush, borderColor: c.blush, gap: 6 }]}>
            <Pill b={b} />
            <Display size={30}>{prettyDate(b.date)}, {t12(b.time)}</Display>
            <Body size={14} style={{ fontFamily: font.semi }}>{b.serviceName}</Body>
            <Body size={13} color={c.muted}>{b.mins} min · with {who} · booked {b.source === "studio" ? "by the studio" : "online"}</Body>
            {!!b.extensionColour && <Body size={13}>Extension colour: {b.extensionColour}</Body>}
            {!!b.notes && <Body size={13} selectable>Client&apos;s note: {b.notes}</Body>}
          </View>

          <Cols>
            {!!b.phone && <Col><Button tone="ink" title="Call" onPress={() => call(b.phone)} /></Col>}
            {!!b.phone && <Col><Button tone="blush" title="Text" onPress={() => text(b.phone)} /></Col>}
            {!!b.email && <Col><Button tone="blush" title="Email" onPress={() => mail(b.email)} /></Col>}
          </Cols>
          {data.client && <Row icon="user" title="Client profile" hint={data.client.tags || data.client.notes || "History and notes"} onPress={() => router.push({ pathname: "/clients/[id]", params: { id: data.client!.id } })} />}
          {data.manageLink && <Row icon="link" title="Send the client their booking link" hint="Lets them see, move or cancel it" onPress={() => Share.share({ message: data.manageLink! }).catch(() => act.setError("Sharing isn't available here."))} />}

          {mode === "view" && b.status === "confirmed" && past && (
            <Card title="How did it go?">
              <Cols>
                <Col><Button title="Completed" disabled={act.busy || b.outcome === "completed"} onPress={() => outcome("completed")} /></Col>
                <Col><Button tone="ink" title="No-show" disabled={act.busy || b.outcome === "no_show"} onPress={() => outcome("no_show")} /></Col>
              </Cols>
              {b.outcome && <Button tone="blush" title="Undo" disabled={act.busy} onPress={() => outcome(null)} />}
            </Card>
          )}

          {cash && (
            <Card title="Money">
              <Cols>
                {[["Price", b.price === null ? "Not set" : money(b.price * 100)], ["Received", money(b.paidCents ?? 0)], ["Owing", !live || owing === null ? "-" : money(owing)]].map(([k, v]) => (
                  <Col key={k}><View style={{ backgroundColor: c.blush, borderRadius: 16, padding: 10, alignItems: "center" }}><Label size={8}>{k}</Label><Display size={20} numberOfLines={1} adjustsFontSizeToFit>{v}</Display></View></Col>
                ))}
              </Cols>
              {b.request && <Button tone="butter" title={`Card link waiting: ${money(b.request.cents)}`} onPress={() => router.push({ pathname: "/pay/[ref]", params: { ref: b.ref } })} />}
              {data.payments.map((p) => (
                <View key={p.id} style={{ flexDirection: "row", justifyContent: "space-between", borderTopWidth: 1, borderColor: c.blush, paddingTop: 8, gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Body size={13} style={{ fontFamily: font.semi }}>{cap(p.kind)} · {cap(p.method)}</Body>
                    <Body size={11} color={c.muted}>{new Date(p.at).toLocaleDateString("en-AU")}{p.note ? ` · ${p.note}` : ""}</Body>
                  </View>
                  <Body size={14} color={p.cents < 0 ? c.rose : c.ink} style={{ fontFamily: font.bold }}>{money(p.cents)}</Body>
                </View>
              ))}
              {b.payment === "refund_failed" && owner && <Button title="Try the failed refund again" disabled={act.busy} onPress={() => send("/retry-refund", {}, "Refund sent.")} />}
              {owner && links.map((e) => <Button key={e.id} tone="blush" title={`Refund card link payment ${money(e.cents - e.refunded)}`} disabled={act.busy} onPress={() => refundLink(e.id, e.cents - e.refunded)} />)}
              {mode === "price" ? (
                <>
                  <Field label="Final price in dollars (empty = not set)" value={amount} onChangeText={setAmount} keyboardType="number-pad" autoFocus />
                  <Button title="Save price" disabled={act.busy} onPress={() => send("", { price: amount.trim() }, "Price updated.", "PATCH")} />
                </>
              ) : <Button tone="blush" title="Change price" onPress={() => { show("price"); setAmount(b.price === null ? "" : String(b.price)); }} />}
              {owner && (b.payment === "paid" || b.payment === "kept") && held > 0 && (mode === "refund" ? (
                <>
                  <Field label={`Refund to card, up to $${held}`} value={amount} onChangeText={setAmount} keyboardType="number-pad" autoFocus />
                  <Button title="Refund this amount" disabled={act.busy || !(Number(amount) >= 1 && Number(amount) <= held)} onPress={refundOnline} />
                </>
              ) : <Button tone="blush" title="Refund the online payment" onPress={() => show("refund")} />)}
            </Card>
          )}

          <Card title="Studio notes">
            <Field label="Only the team sees these" value={notes ?? b.staffNotes ?? ""} onChangeText={setNotes} multiline />
            {notes !== null && notes !== (b.staffNotes ?? "") && <Button title="Save notes" disabled={act.busy} onPress={() => send("", { staffNotes: notes }, "Notes saved.", "PATCH").then((ok) => { if (ok) setNotes(null); })} />}
          </Card>

          {mode === "view" && live && !b.outcome && (
            <Cols>
              <Col><Button tone="blush" title="Move" onPress={startMove} /></Col>
              {(owner || !online) && <Col><Button tone="blush" title="Cancel booking" onPress={() => show("cancel")} /></Col>}
            </Cols>
          )}

          {mode === "cancel" && (
            <Card title="Cancel booking">
              {links.length > 0 && <Notice>A card link payment is held. Refund it above first{owner ? ", or keep everything" : ""}.</Notice>}
              {online ? (
                <>
                  <Body size={13}>${held} is held from the online payment. If the studio is cancelling, refund everything. Clients need {data.options.changeHours} hours&apos; notice for a refund.</Body>
                  <Button title="Refund everything" disabled={act.busy} onPress={() => cancel("nothing", `$${held} is refunded to the client.`)} />
                  {charge > b.fee && <Button tone="blush" title={`Keep the $${b.fee} fee`} disabled={act.busy} onPress={() => cancel("fee", `$${b.fee} is kept and $${Math.max(0, held - b.fee)} is refunded.`)} />}
                  <Button tone="ink" title={charge > b.fee ? "Keep everything" : "Keep the fee"} disabled={act.busy} onPress={() => cancel("all", `You keep $${held}. Only when the terms allow it, such as a late cancellation.`)} />
                </>
              ) : <Button title="Cancel booking" disabled={act.busy} onPress={() => cancel("nothing", "No online payment is held.")} />}
              <Button tone="blush" title="Keep booking" onPress={() => show("view")} />
            </Card>
          )}
        </>
      )}
    </Screen>
  );
}
