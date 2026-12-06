import { useState } from "react";
import { Card, Empty, Loading, Notice, Result, Wrap } from "@/components/blocks";
import { Screen, goBack } from "@/components/screen";
import { Body, Button, Chip } from "@/components/ui";
import { crm, openTimes } from "@/lib/api";
import { useAction, useApi } from "@/lib/data";
import { prettyDate, t12 } from "@/lib/format";
import { useMe } from "@/lib/session";

type RequestEntry = {
  id: string; serviceId: number; serviceName: string; name: string; email: string;
  fromDate: string; toDate: string; offeredAt: string | null;
  offeredDate: string | null; offeredTime: string | null;
};

function Offer({ entry, close, reload }: { entry: RequestEntry; close: () => void; reload: () => Promise<unknown> }) {
  const [days, setDays] = useState<Record<string, string[]> | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const act = useAction();
  const get = () => act.run(async () => {
    const response = await openTimes(entry.serviceId);
    setDays(Object.fromEntries(Object.entries(response.days).filter(([day]) => day >= entry.fromDate && day <= entry.toDate)));
    setDate(null);
    setTime(null);
  });
  const offer = () => act.run(async () => {
    if (!date || !time) return;
    await crm(`waitlist/${entry.id}/offer`, "POST", { date, time });
    await reload();
    close();
  });

  return (
    <>
      <Result error={act.error} />
      {!days ? <Button title="Find available times" onPress={get} disabled={act.busy} /> : <>
        {Object.keys(days).length === 0 ? <Notice>No open times within the requested dates.</Notice> : <Wrap>
          {Object.keys(days).map((day) => <Chip key={day} title={prettyDate(day)} active={date === day} onPress={() => { setDate(day); setTime(null); }} />)}
        </Wrap>}
        {date && <Wrap>{days[date].map((slot) => <Chip key={slot} title={t12(slot)} active={slot === time} onPress={() => setTime(slot)} />)}</Wrap>}
        <Button title="Email this time" onPress={offer} disabled={!time || act.busy} />
        <Button title="Refresh times" tone="blush" onPress={get} disabled={act.busy} />
      </>}
      <Button title="Close" tone="blush" onPress={close} disabled={act.busy} />
    </>
  );
}

export default function Waitlist() {
  const owner = useMe().role === "owner";
  const { data, error, reload, pull, refreshing } = useApi<{ entries: RequestEntry[] }>(owner ? "waitlist" : null);
  const [selected, setSelected] = useState<string | null>(null);
  return (
    <Screen title="Waitlist" subtitle="Fill openings from customer requests" back={goBack} standalone refreshing={refreshing} onRefresh={pull}>
      {!owner ? <Notice>Waitlist management is for owners.</Notice> :
        !data ? <Loading error={error} retry={reload} /> :
        data.entries.length === 0 ? <Empty>Waitlist requests will appear here.</Empty> :
        data.entries.map((entry) => (
          <Card key={entry.id} title={entry.serviceName}>
            <Body>{entry.name} · {entry.email}</Body>
            <Body>{prettyDate(entry.fromDate)} to {prettyDate(entry.toDate)}</Body>
            {entry.offeredAt && entry.offeredDate && entry.offeredTime ? <Body>Offer emailed for {prettyDate(entry.offeredDate)} at {t12(entry.offeredTime)}</Body> :
              selected === entry.id ? <Offer entry={entry} close={() => setSelected(null)} reload={reload} /> :
                <Button title="Offer a time" onPress={() => setSelected(entry.id)} />}
          </Card>
        ))}
    </Screen>
  );
}
