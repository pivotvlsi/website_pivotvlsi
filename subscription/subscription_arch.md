# PIVOT VLSI Subscription Architecture (`subscription_arch.md`)

## 1. Overview
The PIVOT VLSI Subscription system allows users to select a subscription plan, verify their email address via a 6-digit One-Time Password (OTP), and persist verified subscribers in a dedicated **Zoho Catalyst NoSQL** table (`Subscribers`).

---

## 2. System Components

| Layer | Location | Responsibility |
| :--- | :--- | :--- |
| **Frontend UI** | `subscription/subscription.html`<br>`subscription/subscription.css`<br>`subscription/subscription.js` | Displays plans, collects email & 6-digit OTP, calls backend REST endpoints, and renders verification status. |
| **Backend API** | `workshop/catalyst_backend/functions/workshop_payment/index.js` | Express app hosted on Zoho Catalyst Serverless (`POST /subscription/send-otp`, `POST /subscription/verify-otp`). |
| **NoSQL Storage** | Catalyst NoSQL Table: `Subscribers` | Stores pending OTP hashes (with 10-min TTL) and permanent verified subscriber records. |
| **Email Delivery** | Catalyst Mail SDK → Zoho Mail REST API (fallback) | Sends the 6-digit HTML OTP email to the user. |

---

## 3. End-to-End Sequence Flow

```mermaid
sequenceDiagram
    actor User
    participant UI as subscription.html / .js
    participant API as Catalyst Serverless (index.js)
    participant DB as Catalyst NoSQL (Subscribers)
    participant Mail as Catalyst Mail / Zoho Mail

    User->>UI: Select Plan & Enter Email, click "Send OTP"
    UI->>API: POST /subscription/send-otp { email, plan }
    API->>API: Validate email, generate 6-digit OTP & SHA-256 hash
    API->>DB: Insert PENDING_OTP item (ttl_epoch = now + 10m)
    API->>Mail: Send 6-digit OTP email
    Mail-->>User: Delivers OTP email
    API-->>UI: 200 OK { success: true }

    User->>UI: Enter 6-digit OTP, click "Verify & Subscribe"
    UI->>API: POST /subscription/verify-otp { email, otp, plan }
    API->>DB: Fetch item by partition key (email)
    API->>API: Compare SHA-256(email:otp) & check expiry
    API->>DB: Upsert VERIFIED subscriber item (no ttl_epoch)
    API-->>UI: 200 OK { success: true, message }
```

---

## 4. API Specification

**Base URL:** `https://pasupathi-vlsi-60087793496.development.catalystserverless.in/server/workshop_payment`

### `POST /subscription/send-otp`
- **Request Body:**
  ```json
  { "email": "user@example.com", "plan": "Starter" }
  ```
- **Behavior:**
  - Validates email format.
  - Generates a cryptographically random 6-digit OTP (`crypto.randomInt(100000, 1000000)`).
  - Computes `SHA-256(email + ":" + otp)`.
  - Writes a `PENDING_OTP` record to `Subscribers` with a 10-minute `ttl_epoch` (and caches in memory).
  - Sends OTP email via Catalyst Mail SDK, falling back to Zoho Mail REST API if needed.
- **Responses:** `200 OK` on success, `400 Bad Request` on invalid email, `502 Bad Gateway` if mail fails.

### `POST /subscription/verify-otp`
- **Request Body:**
  ```json
  { "email": "user@example.com", "otp": "123456", "plan": "Starter" }
  ```
- **Behavior:**
  - Validates email and 6-digit numeric OTP.
  - Retrieves stored OTP hash from memory cache or Catalyst NoSQL (`consistent_read: true`).
  - Verifies expiry (`Date.now() <= expires_at`) and hash match.
  - Overwrites the `Subscribers` item with `status: "VERIFIED"` and `subscribed_at` (ISO-8601), omitting `ttl_epoch` so the verified record is retained permanently.
- **Responses:** `200 OK` on success, `400 Bad Request` on invalid/expired OTP.

---

## 5. Catalyst NoSQL Schema (`Subscribers`)

Create in **Zoho Catalyst Console → Cloud Scale → NoSQL → Create Table**:
- **Table Name:** `Subscribers` (overrideable via `NOSQL_SUBSCRIPTION_TABLE`)
- **Partition Key:** `pk` (`String`, constant `"SUBSCRIBER"`)
- **Sort Key:** `sk` (`String`, `<STATUS>#<email>`)
- **TTL Attribute:** `ttl_epoch` (`Number`, Unix epoch seconds)

### Query Patterns
- **List all subscribers (all statuses):** Query `pk = "SUBSCRIBER"`
- **List only verified subscribers:** Query `pk = "SUBSCRIBER"` AND `BEGINS_WITH(sk, "VERIFIED#")`
- **List pending OTPs:** Query `pk = "SUBSCRIBER"` AND `BEGINS_WITH(sk, "PENDING_OTP#")`
- **Exact lookup:** Get `(pk = "SUBSCRIBER", sk = "VERIFIED#<email>")`

### Record States
1. **Pending OTP (Auto-Expires in 10 minutes):**
   ```json
   {
     "pk": "SUBSCRIBER",
     "sk": "PENDING_OTP#user@example.com",
     "email": "user@example.com",
     "plan": "Starter",
     "status": "PENDING_OTP",
     "otp_hash": "<sha256-hex>",
     "otp_expires_at": "1797778000000",
     "ttl_epoch": 1797778000
   }
   ```
2. **Verified Subscriber (Permanent; pending OTP row is deleted on verification):**
   ```json
   {
     "pk": "SUBSCRIBER",
     "sk": "VERIFIED#user@example.com",
     "email": "user@example.com",
     "plan": "Starter",
     "status": "VERIFIED",
     "subscribed_at": "2026-12-20T14:40:00.000Z"
   }
   ```

---

## 6. Security & Deployment
- **Origin & Rate Limiting:** Protected by the existing Express CORS allowlist (`pivotvlsi.in`, `localhost`) and 20 requests / 15 min per-IP rate limiter.
- **OTP Protection:** Plaintext OTPs are never stored in NoSQL; only `SHA-256(email:otp)` is persisted.
- **Environment Variables:**
  - `NOSQL_SUBSCRIPTION_TABLE` (optional, defaults to `Subscribers`)
  - `SUBSCRIPTION_FROM_EMAIL` (optional, defaults to `info@pivotvlsi.in`)
- **Deploy Command** (from `workshop/catalyst_backend`):
  ```powershell
  catalyst deploy
  ```
