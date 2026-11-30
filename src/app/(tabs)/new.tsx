// Phone calls and walk-ins: service, time, client.
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { View, type ScrollViewInstance } from "react-native";
import { Card, Field, Loading, Result, Row, Wrap, card } from "@/components/blocks";
import { Screen } from "@/components/screen";
import { TimePicker } from "@/components/time-picker";
import { Body, Button, Chip, Display, Label, Press } from "@/components/ui";
import { crm } from "@/lib/api";
import { useAction, useApi } from "@/lib/data";
import { prettyDate, t12 } from "@/lib/format";
import { useMe } from "@/lib/session";
import type { ClientSummary, Options } from "@/lib/types";
import { useAndroidBack } from "@/lib/use-android-back";
import { c, font } from "@/theme";

const blank = { name: "", phone: "", email: "", extensionColour: "", notes: "" };
const titles = [["Choose a service", "What are they coming for?"], ["Pick a time", "Marked days have open times"], ["Who is it for?", "No online payment is taken"]];

export default function NewBooking() {
  const params = useLocalSearchParams<{ date?: string; clientId?: string }>();
  const me = useMe();
  const { data: options, error, reload } = useApi<Options>("options");
  const clients = useApi<{ clients: ClientSummary[] }>("clients");
  const act = useAction();
  const scroll = useRef<ScrollViewInstance>(null);
  const [group, setGroup] = useState("");
  const [serviceId, setService] = useState<number | null>(null);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [staffId, setStaff] = useState("");
  const [timed, setTimed] = useState(false);
  const [f, setF] = useState(blank);
  const [search, setSearch] = useState("");

  const step = !serviceId ? 1 : !timed ? 2 : 3;
  const col = options?.services.find((s) => s.slug === group) ?? options?.services[0];
  const variant = options?.services.flatMap((s) => s.variants).find((v) => v.id === serviceId);
  const { clear } = act;

  const reset = useCallback(() => { setService(null); setDate(""); setTime(""); setTimed(false); setF(blank); setStaff(""); setSearch(""); clear(); }, [clear]);
  useEffect(() => { scroll.current?.scrollTo({ y: 0, animated: false }); }, [step]);
  // Arriving from the diary or a client prefills that part. Params are cleared so the same tap works again.
  useEffect(() => { if (params.date) { setDate(params.date); setTime(""); setTimed(false); router.setParams({ date: undefined }); } }, [params.date]);
  useEffect(() => {
    if (!params.clientId || !clients.data) return;
    const x = clients.data.clients.find((k) => k.id === params.clientId);
    if (x) setF({ ...blank, name: x.name, phone: x.phone, email: x.email });
    router.setParams({ clientId: undefined });
  }, [params.clientId, clients.data]);
  const back = () => { clear(); if (step === 3) setTimed(false); else reset(); };
  useAndroidBack(step > 1, back);

  const create = (force: boolean) => act.run(async () => {
    const r = await crm<{ booking: { ref: string } }>("bookings", "POST", { ...f, serviceId, date, time, staffId, force });
    reset();
    router.push({ pathname: "/booking/[ref]", params: { ref: r.booking.ref } });
  });
  const clash = act.error.includes("clashes");
  const matches = search.trim() ? (clients.data?.clients ?? []).filter((x) => `${x.name} ${x.phone}`.toLowerCase().includes(search.trim().toLowerCase())).slice(0, 5) : [];

  return (
    <Screen title={titles[step - 1][0]} subtitle={titles[step - 1][1]} back={step > 1 ? back : undefined} scrollRef={scroll}
      footer={step === 2 ? (
        <>
          <Body size={13} style={{ textAlign: "center", fontFamily: font.semi }}>{date && time ? `${prettyDate(date)}, ${t12(time)}` : "Tap a day, then a time"}</Body>
          <Button title="Continue  →" disabled={!date || !time} onPress={() => setTimed(true)} />
        </>
      ) : step === 3 ? (
        <>
          <Result error={act.error} />
          {clash && <Button tone="ink" title="Book it anyway" disabled={act.busy} onPress={() => create(true)} />}
          <Button title={act.busy ? "Booking…" : "Create booking"} disabled={act.busy || f.name.trim().length < 2} onPress={() => create(false)} />
        </>
      ) : undefined}>
      {!options ? <Loading error={error} retry={reload} /> : (
        <>
          {step === 1 && (
            <>
              <Wrap>{options.services.map((s) => <Chip key={s.slug} title={s.title} active={col?.slug === s.slug} onPress={() => setGroup(s.slug)} />)}</Wrap>
              {col?.variants.map((v) => (
                <Press key={v.id} onPress={() => { setService(v.id); setDate((d) => d || options.today); }} style={[card, { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 68 }]}>
                  <View style={{ flex: 1 }}>
                    <Body size={15} style={{ fontFamily: font.semi }}>{v.name}</Body>
                    <Body size={12} color={c.muted}>{v.mins} min</Body>
                  </View>
                  <Display size={22} color={c.rose}>{v.price === null ? "TBC" : `$${v.price}`}</Display>
                </Press>
              ))}
            </>
          )}

          {step > 1 && variant && (
            <View style={[card, { backgroundColor: c.blush, gap: 2 }]}>
              <Display size={20}>{variant.name}</Display>
              <Body size={13}>{variant.mins} min · {variant.price === null ? "Price set at appointment" : `$${variant.price}`}{step === 3 ? ` · ${prettyDate(date)}, ${t12(time)}` : ""}</Body>
            </View>
          )}

          {step === 2 && serviceId && (
            <>
              <TimePicker serviceId={serviceId} today={options.today} date={date || options.today} time={time} onDate={setDate} onTime={setTime} />
              {me.role === "owner" && (
                <>
                  <Label size={10}>Stylist</Label>
                  <Wrap>
                    <Chip title="Whoever is free" active={!staffId} onPress={() => setStaff("")} />
                    {options.staff.filter((s) => s.active && s.bookable).map((s) => <Chip key={s.id} title={s.name.split(" ")[0]} active={staffId === s.id} onPress={() => setStaff(s.id)} />)}
                  </Wrap>
                </>
              )}
            </>
          )}

          {step === 3 && (
            <>
              <Field label="Find a returning client" placeholder="Name or mobile" value={search} onChangeText={setSearch} autoCorrect={false} />
              {matches.map((x) => <Row key={x.id} icon="user" title={x.name} hint={x.phone || x.email} onPress={() => { setF({ ...f, name: x.name, phone: x.phone, email: x.email }); setSearch(""); }} />)}
              <Card title="Client">
                <Field label="Name" value={f.name} onChangeText={(name) => setF({ ...f, name })} autoCapitalize="words" />
                <Field label="Mobile" value={f.phone} onChangeText={(phone) => setF({ ...f, phone })} keyboardType="phone-pad" />
                <Field label="Email (for a confirmation)" value={f.email} onChangeText={(email) => setF({ ...f, email })} keyboardType="email-address" autoCapitalize="none" />
                <Field label="Extension colour" value={f.extensionColour} onChangeText={(extensionColour) => setF({ ...f, extensionColour })} />
                <Field label="Notes" value={f.notes} onChangeText={(notes) => setF({ ...f, notes })} multiline />
              </Card>
            </>
          )}
        </>
      )}
    </Screen>
  );
}
