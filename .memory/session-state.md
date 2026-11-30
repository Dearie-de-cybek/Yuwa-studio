# Session state: Yuwa Studio staff app (saved 2026-11-29)

## Intent
Native phone app for Yuwa staff to manage bookings and take payments on the go. The user reminded us it is a mobile
app: verify for phones first.

## Read first
`README.md`, `AGENTS.md`. Server side: `../Yuwa/lib/crm.ts`, `lib/auth.ts`, `lib/bookings.ts`.

## State
- Built 2026-11-29. Uncommitted; the folder is not a git repository yet.
- Checks: type check, Android and iOS bundles, 42 website tests (include app sign-in and card links). Web preview on
  test data: sign in, Today, open booking, create payment QR.
- Not verified: any real phone, scanning the QR with a camera, secure storage, call/text/share, real Stripe.
  Screens not viewed: Diary, New, Money, More, clients, time off, messages.
- expo-doctor 19/20: newer SDK 58 patch releases exist; not upgraded.

## User's choices
Record and refund plus card QR/link; in-app alerts only; expo-secure-store approved.
