// What the CRM API sends (see ../Yuwa/lib/crm.ts).
export type Status = "pending" | "confirmed" | "cancelled" | "expired";
export type Payment = "none" | "due" | "paid" | "refunded" | "kept" | "refund_failed";
export type Booking = {
  ref: string; serviceId: number; serviceName: string; mins: number; price: number | null;
  date: string; time: string; name: string; email: string; phone: string; notes: string; extensionColour: string;
  staffId?: string; clientId?: string; staffNotes?: string; source?: "online" | "studio";
  status: Status; outcome?: "completed" | "no_show"; createdAt: string;
  fee: number; payment: Payment; charge?: number; refunded?: number; paidCents?: number;
  request?: { id: string; cents: number; url: string; createdAt: string };
  extras?: { id: string; cents: number; refunded: number }[];
};
export type Entry = { id: string; ref: string; at: string; kind: "fee" | "full" | "balance" | "refund"; method: string; cents: number; note: string };
export type Client = { id: string; email: string; phone: string; name: string; notes: string; tags: string };
export type ClientSummary = Client & { visits: number; noShows: number; next: string | null; last: string | null; spentCents: number | null };
export type Me = { id: string; name: string; email: string; role: "owner" | "stylist"; canTakePayments: boolean };
export type Staff = { id: string; name: string; active: boolean; bookable: boolean };
export type Service = { slug: string; title: string; variants: { id: number; name: string; mins: number; price: number | null }[] };
export type Options = { today: string; services: Service[]; staff: Staff[] };
export type Activity = { ref: string; what: "booked" | "cancelled"; at: string; name: string; serviceName: string; date: string; time: string };
export type Overview = {
  today: Booking[]; upcoming: Booking[]; unmarked: Booking[]; activity: Activity[];
  monthCents?: number; newEnquiries?: number; failedRefunds?: Booking[];
};
export type Detail = { booking: Booking; client?: Client; payments: Entry[]; options: { changeHours: number }; manageLink: string | null };
export type TimeOff = { id: string; staffId: string | null; from: string; to: string; start: string | null; end: string | null; reason: string };
export type Enquiry = { id: string; at: string; name: string; email: string; message: string; handled: number };
export type Ledger = {
  from: string; to: string; total: number; byMethod: Record<string, number>; byKind: Record<string, number>;
  entries: (Entry & { date: string; name: string; service: string })[];
};
