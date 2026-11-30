// Taking money on the spot: a card QR code or link (Stripe), or a note of cash, card machine or transfer.
import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Share, View, useWindowDimensions } from "react-native";
import { Card, Col, Cols, Field, Loading, Notice, Result, Wrap, card, useConfirm } from "@/components/blocks";
import { QR } from "@/components/qr";
import { Screen, goBack } from "@/components/screen";
import { Body, Button, Chip, Display, Italic, Label } from "@/components/ui";
import { crm } from "@/lib/api";
import { text } from "@/lib/contact";
import { useAction, useApi } from "@/lib/data";
import { money, owingCents } from "@/lib/format";
import { canMoney, useMe } from "@/lib/session";
import type { Detail } from "@/lib/types";
import { c, font } from "@/theme";

const methods = [["link", "Card: QR or link"], ["cash", "Cash"], ["card", "Card machine"], ["transfer", "Bank transfer"], ["other", "Other"]] as const;

export default function Pay() {
  const { ref } = useLocalSearchParams<{ ref: string }>();
  const me = useMe();
  const { width, height } = useWindowDimensions();
  const [waiting, setWaiting] = useState(false);
  // While a link is open, ask every few seconds whether it has been paid.
  const { data, error, reload } = useApi<Detail>(`bookings/${ref}`, waiting ? 4000 : undefined);
  const act = useAction();
  const [ask, sheet] = useConfirm();
  const [method, setMethod] = useState<(typeof methods)[number][0]>("link");
  const [typed, setTyped] = useState<string | null>(null);
  const [asked, setAsked] = useState<string | null>(null); // the link we are watching
  const [paid, setPaid] = useState<number | null>(null);

  const b = data?.booking;
  const open = b?.request;
  useEffect(() => { setWaiting(!!open); if (open) setAsked(open.id); }, [open?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const received = asked ? b?.extras?.find((e) => e.id === asked) : undefined;
  useEffect(() => { if (received) { setPaid(received.cents); setAsked(null); } }, [received?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!b) return <Screen title="Take payment" subtitle={ref} back={goBack} standalone><Loading error={error} retry={reload} /></Screen>;
  if (!canMoney(me)) return <Screen title="Take payment" subtitle={ref} back={goBack} standalone><Notice>The owner hasn&apos;t switched on payments for your account.</Notice></Screen>;

  const owing = owingCents(b);
  const amount = typed ?? (owing ? String(owing / 100) : "");
  const value = Number(amount);
  const valid = Number.isFinite(value) && value >= (method === "link" ? 0.5 : 0.01) && value <= 100000;

  const create = () => act.run(async () => { await crm(`bookings/${ref}/request`, "POST", { amount: value }); await reload(); });
  const record = async () => {
    const label = methods.find((m) => m[0] === method)![1];
    if (!(await ask({ title: `Record ${money(value * 100)}?`, body: `${label}. Only record money you have actually received.`, yes: "Record payment" }))) return;
    act.run(async () => { await crm(`bookings/${ref}/payment`, "POST", { amount: value, method }); setPaid(Math.round(value * 100)); setTyped(null); await reload(); });
  };
  const withdraw = () => act.run(async () => { try { await crm(`bookings/${ref}/request`, "DELETE", {}); setAsked(null); } finally { await reload(); } }, "Link cancelled.");

  if (paid !== null) return (
    <Screen title="Paid" subtitle={`${b.name} · ${b.ref}`} back={goBack} standalone
      footer={<><Button title="Done" onPress={goBack} /><Button tone="blush" title="Take another payment" onPress={() => { setPaid(null); setTyped(null); }} /></>}>
      <View style={[card, { backgroundColor: c.butter, borderColor: c.butter, alignItems: "center", paddingVertical: 40, gap: 8 }]}>
        <Display size={64}>{money(paid)}</Display>
        <Display size={26}><Italic>received.</Italic></Display>
        <Body size={14}>{owing === null ? "No final price is set yet." : owing === 0 ? "Nothing left to pay." : `${money(owing)} still owing.`}</Body>
      </View>
    </Screen>
  );

  if (open) {
    const size = Math.min(width - 72, 320, Math.max(220, height * 0.36)); // stays in view on small phones
    const message = `Yuwa Hair World: pay ${money(open.cents)} securely here: ${open.url}`;
    return (
      <Screen title="Scan to pay" subtitle={`${b.name} · ${money(open.cents)}`} back={goBack} standalone
        footer={
          <Cols>
            <Col><Button title="Send link" onPress={() => Share.share({ message }).catch(() => act.setError("Sharing isn't available here."))} /></Col>
            {!!b.phone && <Col><Button tone="ink" title="Text it" onPress={() => text(b.phone, message)} /></Col>}
          </Cols>
        }>
        <View style={{ alignItems: "center", gap: 14 }}>
          <Display size={48} color={c.rose}>{money(open.cents)}</Display>
          <QR value={open.url} size={size} />
          <Body size={14} style={{ textAlign: "center", fontFamily: font.semi }}>The client scans this with their camera. This screen updates by itself once they&apos;ve paid.</Body>
          <Body size={12} color={c.muted} selectable style={{ textAlign: "center" }}>{open.url.length > 90 ? `${open.url.slice(0, 90)}…` : open.url}</Body>
        </View>
        {open.url.includes("/pay/test") && <Notice>Test mode: no real money. The phone that scans must be on the same Wi-Fi as the website.</Notice>}
        <Result error={act.error || error} />
        <Button tone="blush" title="Check now" onPress={reload} />
        <Button tone="blush" title="Cancel this link" disabled={act.busy} onPress={withdraw} />
      </Screen>
    );
  }

  return (
    <Screen title="Take payment" subtitle={`${b.name} · ${b.ref}`} back={goBack} standalone
      footer={<><Result error={act.error} done={act.done} />
        <Button disabled={act.busy || !valid || b.status !== "confirmed"} title={act.busy ? "Working…" : method === "link" ? `Create QR code${valid ? ` · ${money(value * 100)}` : ""}` : `Record${valid ? ` ${money(value * 100)}` : ""}`} onPress={method === "link" ? create : record} /></>}>
      {sheet}
      {b.status !== "confirmed" && <Notice>Only a confirmed booking can take a payment.</Notice>}
      <View style={[card, { backgroundColor: c.ink, borderColor: c.ink, alignItems: "center", gap: 4 }]}>
        <Label size={10} color={c.butter}>Still owing</Label>
        <Display size={52} color={c.porcelain}>{owing === null ? "Not set" : money(owing)}</Display>
        <Body size={12} color={c.dusty}>{b.price === null ? "No final price yet" : `Price ${money(b.price * 100)}`} · received {money(b.paidCents ?? 0)}</Body>
      </View>
      <Card title="How are they paying?">
        <Wrap>{methods.map(([id, label]) => <Chip key={id} title={label} active={method === id} onPress={() => { setMethod(id); act.clear(); }} />)}</Wrap>
        <Field label="Amount in dollars" value={amount} onChangeText={(x) => { setTyped(x.replace(",", ".")); act.clear(); }} keyboardType="decimal-pad" />
        <Body size={12} color={c.muted}>{method === "link" ? "Creates a secure Stripe page. They scan the code, or you send them the link." : "This records money you've taken. It doesn't charge anyone."}</Body>
      </Card>
    </Screen>
  );
}
