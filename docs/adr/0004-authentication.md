# ADR-0004: Authentication — phone OTP for customers, password for admins, JWT sessions

- **Status:** Accepted
- **Date:** 2026-12-03

## Context
Two kinds of users authenticate:
- **Customers** on mobile. In Saudi Arabia, phone numbers are the expected identity; passwords add friction and get forgotten.
- **Admins** on the web dashboard. A small number of staff accounts created by the company.

Both clients call the same stateless API. Requirements: NFR-SEC-02, -03, -04, -06.

## Decision

### Customers: phone + OTP
- `POST /auth/otp/request` generates a 6-digit code, stores only its **hash**, valid for **5 minutes**, max **5** verify attempts.
- Rate limits: 1 request / 60 s per phone, and a per-IP limit to stop SMS-cost abuse.
- First successful verification creates the customer account.

### Admins: email + password
- Passwords hashed with **argon2id**.
- Account locked for 15 minutes after 5 failed attempts.
- Admin accounts are created by a seed script or by another admin; no public sign-up.

### Sessions: JWT access token + rotating refresh token
- **Access token:** JWT signed with HS256 (secret from env), **15 minutes**, contains `sub` (user id) and `role`.
- **Refresh token:** random opaque string (not a JWT), **30 days**, stored hashed in `refresh_tokens`.
- **Rotation:** every refresh revokes the old token and issues a new one in the same `family_id`. If a revoked token is reused, we assume theft and **revoke the whole family**, forcing re-login.
- **Storage on clients:** Flutter uses `flutter_secure_storage` (Keychain / Keystore). The dashboard keeps both tokens in `HttpOnly`, `Secure`, `SameSite=Strict` cookies set on the Next.js server (a server action for login, the proxy (`src/proxy.ts`) for refresh), so JavaScript can't read them. The browser never calls the API directly.
- **Authorization:** a global guard validates the JWT. `@Roles('ADMIN')` protects `/admin/*`. Ownership checks happen in services.

## Alternatives considered

| Option | Why not |
|---|---|
| Firebase Auth / Auth0 | Faster setup, but adds an external dependency and cost per user, and hides an important engineering area that this project wants to demonstrate. Could be reconsidered if SMS delivery becomes a problem. |
| Server-side sessions (session ID + DB/Redis lookup on every request) | Works well, but needs a lookup on every request. Short-lived JWTs avoid this, and refresh tokens still give us revocation. |
| Long-lived JWTs only (no refresh) | Can't be revoked before expiry; a stolen token is valid for a long time. |
| Password login for customers | Worse UX for the target users; password resets would need SMS anyway. |

## Consequences
- ✅ Stateless request authentication; revocation possible within 15 minutes via refresh tokens.
- ✅ Same token format for mobile and web.
- ⚠️ Depends on an SMS provider for customer login. In development, a console adapter prints the OTP.
- ⚠️ Changing a user's role takes effect after the current access token expires (max 15 min). Acceptable.
- 🔁 **Changed on 2026-12-23 (US-23):** the guard also checks that the account still exists and is active, with one primary-key lookup per request. A deleted account must be out at once, not after up to 15 minutes. The lookup this ADR first avoided is cheap next to the queries each request already makes. The role still comes from the token.
- 🔁 Revisit if we add a technician app (new role) or need 2FA for admins.
