# Yuwa Studio - staff phone app (Android and iPhone)

Expo SDK 58 · React Native · Expo Router · TypeScript. For the owner and stylists: bookings and payments on the go.
It is a **native phone app**; the web preview is only a development aid.

## Run it on your phone

Start the website first (it holds the diary), then this app:

```
cd ../Yuwa && npm run dev            # port 3000
cd ../Yuwa-studio && npm start       # port 8083; scan the QR code with Expo Go
```

Phone and computer on the same Wi-Fi. Sign in with the email and password made at the website's `/admin`.
If it cannot reach the server, allow Node through the Windows firewall on private networks.

## Screens
| Tab | Does |
|---|---|
| Today | New online bookings and client cancellations since you last looked, who's next, totals, unmarked visits |
| Diary | Day by day (dots mark busy days), filter by stylist, search every booking |
| New | Phone and walk-in bookings: service, time, client; warns about clashes |
| Money (owner) | Takings and refunds for today, 7 days, this or last month |
| More | Clients, time off, messages (owner), web studio, sign out |

A booking: call, text or email; send the client their link; take payment; change the price; refund; move; cancel;
mark completed or no-show; studio notes.

**Take payment:** a Stripe page shown as a QR code or sent as a link (the screen updates when it is paid), or a record
of cash, card machine, bank transfer or other. Without Stripe keys the link opens the website's pretend payment page.

## How it connects
Everything uses the website's CRM API (`../Yuwa/lib/crm.ts`) with the header `x-yuwa-app: studio` and a sign-in key kept
in the phone's encrypted storage (30 days). Roles are enforced by the server: stylists see their own diary and clients,
take payments only if allowed, and never refund or see takings. No booking data is stored on the phone.

## Rules worth knowing
- A booking holding a card-link payment can't be cancelled or marked no-show until that payment is refunded (or the
  owner keeps everything). Clients can't cancel it online.
- A link expires after 23 hours, and only one is open per booking.
- "Alerts" are in-app only: checked every minute while the app is open. No push notifications.

## Layout
`src/app/` screens · `src/components/` frame, cards, booking rows, QR · `src/lib/` API, sign-in, loading, alerts.
Pink design system shared with the customer app; the header is dark so staff can tell the apps apart.

## Before a store release
Live https website address in `EXPO_PUBLIC_API_URL`, Apple and Google developer accounts, bundle identifiers.
Not built: push notifications, editing hours or content (web studio), Tap to Pay, offline use.
