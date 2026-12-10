# PIVOT VLSI Workshop - Agent Instructions

## General Rules
- Don't commit or push without explicit instruction.
- All variables, class names, div IDs, and function names must be Sanskrit terms in Devanagari script.
- User-facing UI must be in English only.

## Architecture Overview

### Payment Flow
1. User fills registration form on `reserve_spot.html`
2. Frontend calls `/create-upi-qr` → backend generates unique UPI amount (₹100 + counter paise), writes to **Attempted** sheet, returns QR + `serverTime` + `expiresInSeconds`. Also cleans up Attempted sheet records with timestamps past 10 minutes — moves them to **Attempted_past** and deletes them from **Attempted**. 
3. User pays via UPI → HDFC Bank sends payment alert email
4. Gmail forwards to `info@pivotvlsi.in` (Zoho Mail)
5. Zoho Mail filter triggers Deluge function `UPI_transaction`
6. Deluge extracts amount using `indexOf`/`subString` (NOT regex — Deluge's regex engine does not support `(?s)` flag and silently fails)
7. Deluge POSTs to Catalyst backend `/mail-confirm` with amount + bank ref
8. Backend matches amount to pending transaction in **Attempted** sheet (latest match, within 5 min)
9. Confirms spot → writes to **Registered** sheet → deletes from **Attempted** sheet
10. Frontend auto-polls `/verify-mail-payment` every 10 seconds → shows success screen
11. Frontend timer syncs with backend `serverTime`; if timer is not present (page refresh), the page refreshes to a clean state
12. If QR is refreshed (user clicks "Generate Fresh QR"), frontend calls `/timeout-cleanup` to move the old transaction from Attempted → Attempted_past (if payment not made) → deletes from **Attempted** sheet
13. If 5 minutes completed on backend clock, the record is moved from Attempted → Attempted_past via `समाप्त_प्रयास_सफाई()` sweep → deletes from **Attempted** sheet
14. If page is refreshed, frontend calls `/timeout-cleanup` to move the pending transaction from Attempted → Attempted_past (if payment not made). → deletes from **Attempted** sheet

### Data Storage (Zoho Sheet — source of truth)
- **Counter** worksheet: atomic counter for unique paise amounts
- **Attempted** worksheet: pending registrations awaiting payment
- **Attempted_past** worksheet: expired registrations (moved from Attempted on timeout/refresh, or by 30-min bulk sweep)
- **Registered (13122601)**: confirmed FN slot registrations
- **Registered (13122602)**: confirmed AN slot registrations

### Backend (Zoho Catalyst Serverless — Node.js/Express)
- Path: `catalyst_backend/functions/workshop_payment/index.js`
- 3-tier lookup for transaction matching: in-memory cache → NoSQL (ZCQL) → Zoho Sheet (Attempted)
- On every `/create-upi-qr` call, backend runs `समाप्त_प्रयास_सफाई()` which sweeps all Attempted records older than **30 minutes** → moves to Attempted_past and deletes from Attempted. This is a bulk housekeeping sweep (30 min threshold, not 5 min).
- `/timeout-cleanup` endpoint: called by frontend when 300s timer expires or on QR refresh. Moves the specific transaction (by `transactionId`) from Attempted to Attempted_past immediately. Without `transactionId`, sweeps records older than 5 minutes.
- On every `/mail-confirm` call, backend also runs `समाप्त_प्रयास_सफाई()` (30 min sweep) as fallback.
- Duplicate email check scans both Registered sheets (FN + AN) — survives deploys
- Timer is backend-driven: `serverTime` sent with QR response, frontend adjusts countdown for clock drift

### Deluge Script (Zoho Mail — NOT a local file)
- Lives in Zoho Mail incoming filter, not in this repo
- Must use pure `indexOf` + `subString` for text extraction — Deluge regex is unreliable
- `getMessage("CONTENT")` returns raw HTML — must strip tags with `replaceAll("<[^>]*>","")` and replace `&nbsp;` with spaces
- `for each ch in str.toList()` is invalid in Deluge — causes "Invalid JSON Format String" error

### Frontend
- Path: `registration/reserve_spot.html`
- Auto-polling for payment confirmation (every 10s via `स्वचालित_सत्यापन_आरम्भः`)
- Timer synced to backend server clock via `serverTime` in QR response
- When the 300s timer (synced to backend clock) expires, frontend calls `/timeout-cleanup` to move the record from Attempted to Attempted_past
- On QR refresh, frontend calls `/timeout-cleanup` with the old `transactionId` before requesting a new QR
- Backend `समाप्त_प्रयास_सफाई()` (30-min bulk sweep) runs on every `/create-upi-qr` and `/mail-confirm` call as housekeeping

## Important Technical Notes

### Timestamp Parsing
- Zoho Sheet stores dates in `D/M/YYYY H:MM:SS AM/PM` format (Indian locale, 12-hour)
- JavaScript `new Date()` misparses this as US format (M/D/YYYY)
- Always use `भारतीय_समय_विश्लेषणम्()` helper for parsing sheet timestamps

### CORS
- Catalyst platform adds its own `Access-Control-Allow-Origin` header
- Setting it in app code causes duplicate header error on `pivotvlsi.in` (works on localhost)
- Known issue — do not add CORS headers manually in the Express app

### Deploy Considerations
- Each deploy wipes in-memory cache and NoSQL TTL-expired records
- All critical data must be in Zoho Sheet (Attempted + Registered)
- Duplicate check falls through to sheet as last tier — survives deploys

## Attempted Sheet Lifecycle
| Event | Attempted | Attempted_past | Registered |
|-------|-----------|----------------|------------|
| QR generated | Row added | — | — |
| Payment confirmed | Row deleted | — | Row added |
| 300s timer expires (frontend calls `/timeout-cleanup`) | Row deleted | Row copied with "Expired At (IST)" | — |
| QR refresh (frontend calls `/timeout-cleanup` for old txn) | Row deleted | Row copied with "Expired At (IST)" | — |
| Bulk sweep (record >30 min old, on `/create-upi-qr` or `/mail-confirm`) | Row deleted | Row copied with "Expired At (IST)" | — |

## Security
- 5-minute timeout cleanup + 30-minute bulk sweep on Attempted records prevents stale data and counter-rollover amount collisions
- Webhook secret (`X-Mail-Webhook-Secret`) validates Deluge → backend calls
- Duplicate email check across both slot sheets prevents double registration
- Backend sweep cleans expired records automatically