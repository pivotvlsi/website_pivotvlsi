# PIVOT VLSI Subscription — Comprehensive Test Cases (`TESTCASE.md`)

**Target System:** `subscription/subscription.html`, `subscription/subscription.js`, and Catalyst Backend (`POST /subscription/send-otp`, `POST /subscription/verify-otp`) with Catalyst NoSQL table `Subscribers` (`pk`, `sk`, `ttl_epoch`).

---

## 1. Frontend UI & Plan Selection

| ID | Test Case | Steps | Expected Result |
| :--- | :--- | :--- | :--- |
| **UI-01** | Default page load | Open `subscription/subscription.html`. | Standard header (`#शीर्षपट्टिका`), 3 plan cards, email form, and 4-column footer render cleanly. Default status shows `Selected plan: Starter`. OTP input row (`#ओटीपी-सत्यापन-पङ्क्तिः`) is hidden. |
| **UI-02** | Select a plan card | Click **Notify Me** on `Pro Learner`. | Status updates to `Selected plan: Pro Learner. Enter your email below to verify via OTP.`, page scrolls smoothly to `#विपत्र-निवेशः`, and focuses the email input. |
| **UI-03** | Empty / invalid email | Leave email blank or enter `abc@` and click **Send OTP**. | Error message `Please enter a valid email address.` appears in red (`.स्थिति-दोषः`). No network request is sent. |
| **UI-04** | Button loading state (Send OTP) | Enter valid email and click **Send OTP**. | Button disables and displays `Sending...` during the request, then re-enables as `Resend OTP`. |
| **UI-05** | Invalid OTP format | After OTP row appears, enter `123` or `abcdef` and click **Verify & Subscribe**. | Error message `Please enter a valid 6-digit OTP.` appears in red. No network request is sent. |
| **UI-06** | Button loading state (Verify) | Enter 6 digits and click **Verify & Subscribe**. | Button disables and displays `Verifying...`, then re-enables as `Verify & Subscribe`. |
| **UI-07** | Responsive layout | Resize viewport to mobile width (`< 900px`). | Plan cards stack cleanly, email/OTP form wraps without overflow, and footer collapses to 1 column. |

---

## 2. Backend API — `POST /subscription/send-otp`

| ID | Test Case | Input / Condition | Expected Result |
| :--- | :--- | :--- | :--- |
| **API-S01** | Valid email & plan | `{ "email": "test@example.com", "plan": "Starter" }` | Returns `200 OK` with `{ "success": true, "message": "OTP sent..." }`. 6-digit OTP email is delivered to inbox. |
| **API-S02** | Email normalization | `{ "email": "  TEST@Example.COM  ", "plan": "Starter" }` | Trims whitespace and lowercases to `test@example.com` before hashing and saving to NoSQL. |
| **API-S03** | Missing / malformed email | `{ "email": "not-an-email" }` or `{}` | Returns `400 Bad Request` with `{ "success": false, "error": "Please enter a valid email address." }`. |
| **API-S04** | Resend OTP | Call `/subscription/send-otp` twice for the same email. | Generates a new 6-digit OTP, overwrites `PENDING_OTP#<email>` in NoSQL and memory cache, invalidating the previous OTP. |
| **API-S05** | Mail delivery failure | Simulate Catalyst Mail & Zoho Mail unavailable. | Returns `502 Bad Gateway` with `{ "success": false, "error": "Unable to send OTP email right now. Please try again shortly." }`. |
| **API-S06** | Rate limiting | Send >20 requests within 15 minutes from the same IP. | Returns `429 Too Many Requests` with rate-limit error message. |
| **API-S07** | CORS preflight | Send `OPTIONS` from `https://pivotvlsi.in` vs unauthorized origin `https://evil.example`. | Allowed origin returns `200 OK`; unauthorized origin returns `403 Forbidden`. |

---

## 3. Backend API — `POST /subscription/verify-otp`

| ID | Test Case | Input / Condition | Expected Result |
| :--- | :--- | :--- | :--- |
| **API-V01** | Happy path verification | Valid `email` + matching 6-digit `otp` within 10 minutes. | Returns `200 OK` with `{ "success": true, "message": "Email verified! You are now subscribed to PIVOT VLSI (...)." }`. |
| **API-V02** | Wrong OTP | Valid `email` + incorrect 6-digit `otp` (e.g. `000000`). | Returns `400 Bad Request` with `{ "success": false, "error": "Invalid OTP. Please check and try again." }`. |
| **API-V03** | Malformed OTP | `otp: "12ab56"` or `otp: "12345"`. | Returns `400 Bad Request` with `{ "success": false, "error": "Please enter a valid email and 6-digit OTP." }`. |
| **API-V04** | Expired OTP (>10 min) | Wait >10 minutes after sending OTP, then submit it. | Returns `400 Bad Request` with `{ "success": false, "error": "OTP has expired. Please request a new OTP." }`. |
| **API-V05** | Unrequested email | Submit OTP for an email that never requested one. | Returns `400 Bad Request` with `{ "success": false, "error": "OTP not found or expired. Please request a new OTP." }`. |
| **API-V06** | OTP replay attack | Submit the exact same valid OTP a second time after successful verification. | Returns `400 Bad Request` (`OTP not found or expired`) because the OTP was removed from cache and `PENDING_OTP#<email>` was deleted from NoSQL. |
| **API-V07** | Cold-start NoSQL fallback | Send OTP, restart/cold-start function (clears in-memory map), then verify OTP. | Backend reads `(pk="SUBSCRIBER", sk="PENDING_OTP#<email>")` from Catalyst NoSQL with `consistent_read: true` and succeeds (`200 OK`). |

---

## 4. Catalyst NoSQL (`Subscribers`) Data Verification

| ID | Test Case | Verification Steps | Expected Result |
| :--- | :--- | :--- | :--- |
| **DB-01** | Pending OTP item created | After `send-otp`, inspect `Subscribers` table in Catalyst Console. | Row exists with `pk = "SUBSCRIBER"`, `sk = "PENDING_OTP#<email>"`, `status = "PENDING_OTP"`, `otp_hash` (64-char hex, **no plaintext OTP**), `otp_expires_at`, and `ttl_epoch`. |
| **DB-02** | Verified item persisted | After `verify-otp`, inspect `Subscribers` table. | Row exists with `pk = "SUBSCRIBER"`, `sk = "VERIFIED#<email>"`, `email`, `plan`, `status = "VERIFIED"`, `subscribed_at` (ISO-8601), and **no `ttl_epoch`** (permanent). |
| **DB-03** | Pending item cleaned up | After `verify-otp`, check for `sk = "PENDING_OTP#<email>"`. | The `PENDING_OTP#<email>` row is deleted. |
| **DB-04** | Unverified TTL auto-cleanup | Send OTP and do not verify; check table after 10+ minutes. | Catalyst NoSQL TTL automatically purges the `PENDING_OTP#<email>` row. |
| **DB-05** | Query all verified emails | Query `Subscribers` where `pk = "SUBSCRIBER"` and `BEGINS_WITH(sk, "VERIFIED#")`. | Returns all verified subscriber emails without any pending OTP rows. |

---

## 5. Security & Edge Cases

| ID | Test Case | Steps | Expected Result |
| :--- | :--- | :--- | :--- |
| **SEC-01** | Plaintext OTP never stored | Inspect NoSQL item and server logs after `send-otp`. | Only `SHA-256(email:otp)` is stored in NoSQL; plaintext OTP is never written to DB. |
| **SEC-02** | Long / crafted `plan` field | Send `plan` string >60 characters. | Truncated safely to 60 characters on the backend. |
| **SEC-03** | Re-subscribing an existing email | Run `send-otp` + `verify-otp` again for an already-verified email with a new plan. | Updates `VERIFIED#<email>` cleanly with the new `plan` and updated `subscribed_at` without creating duplicate rows. |
