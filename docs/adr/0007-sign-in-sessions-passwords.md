# 0007. Sign-in, sessions and password storage

Status: **accepted 2026-12-14 (G3, DEC-53)**. History: proposed (G3). Revised 2026-12-14 (review 2) for ASP.NET Core (ADR-0016). Session design unchanged; password hashing moved from Node scrypt to PBKDF2 at the current OWASP setting.
Date: 2026-12-13
Related: FR-001, FR-003, FR-005…FR-007, BR-02…BR-05, NFR-003, NFR-004, DEC-21

## Context
- Sign-in is username + password (DEC-01).
- Every protected request must use the user's **current** status and role. So a deactivation or a role change applies from the next request (BR-02, FR-005 AC2, FR-006 AC2).
- Passwords:
  - are case-sensitive;
  - are set or reset only by an Admin;
  - are never stored or shown in readable form (NFR-004).
- Storage, protection and policy are an engineering decision (DEC-21).

## Considered options
**Session mechanism**

| Option | Pros | Cons | Cost | Effort |
|---|---|---|---|---|
| **A. Server-side session.** A random 256-bit id in an `HttpOnly; Secure; SameSite=Strict` cookie. The `Sessions` table stores the SHA-256 of the id. A custom ASP.NET Core `AuthenticationHandler` loads the session **and the current user row** on every request | BR-02 is exact by design. Sign-out and deactivation end the session at once. `[Authorize(Roles=…)]` policies work as usual | One indexed database read per request (trivial at this size) | Free | Low |
| B. ASP.NET Core cookie auth with claims in the cookie | Built in | Role and status in the cookie are stale until it is reissued. It breaks BR-02 unless the database is read anyway | Free | Low |
| C. JWT bearer | Stateless | Same staleness as B. Revocation is hard. Token storage in the browser | Free | Medium |

**Password hashing**

| Option | Pros | Cons | Cost | Effort |
|---|---|---|---|---|
| **A. `PasswordHasher<T>` from `Microsoft.Extensions.Identity.Core`.** Format V3: PBKDF2-HMAC-SHA512, 128-bit salt, 256-bit subkey. **`IterationCount` = 220,000** | Microsoft-maintained. Constant-time compare. The hash records its own iteration count, so it can be raised later: `SuccessRehashNeeded` re-hashes at the next sign-in | The default is 100,000, below OWASP. **It must be set explicitly** (checked in source, 2026-12-14) | MIT | Low |
| B. Argon2id (`Konscious.Security.Cryptography`) | OWASP's first choice | Third-party package; parameters tuned by hand | MIT | Low–medium |
| C. BCrypt.Net | Common | 72-byte input limit; older | MIT | Low |

OWASP Password Storage Cheat Sheet (checked 2026-12-14): "PBKDF2-HMAC-SHA512: 220,000 iterations".

## Decision + why
**Sessions: A.**
- Cookie name: `ga_sid`.
- An idle session lasts **8 hours**. `LastSeenAt` is updated at most once a minute, to limit writes.
- Sign-out deletes the session row.
- Deactivation deletes all of that user's sessions, in the same transaction (tech spec P-03).

**Hashing: A.** PBKDF2-HMAC-SHA512 with 220,000 iterations. It follows OWASP with no third-party dependency.

**Policy** (engineering, DEC-21, following NIST SP 800-63B-4):
- Length: at least **15** characters and at most 128. Any characters are allowed, including spaces and Arabic.
- Case-sensitive.
- **Never trimmed** (DEC-49).
- No composition rules and no expiry.
- Refused if it is on a blocklist of common passwords. The list file is chosen at T-06; its licence is checked before it is added (Ask first).
- Admins set passwords (DEC-21), so a four-word passphrase is the expected pattern.

**Sign-in throttling:**
- After 10 failed attempts for the same username + IP within 15 minutes, sign-in is temporarily refused with the same generic message (FR-001 AC4).
- The counter is kept in memory, which is enough for one process.
- A restart resets it. This is accepted and written in the run guide.

## Consequences
- **Good:** BR-02 and FR-006 AC2 hold by construction. One authentication handler and two policies (`AnyUser`, `Admin`) guard every route.
- **Sessions survive a restart** because they are stored in the database. This is intended.
- **CSRF protection:**
  - the cookie is `SameSite=Strict`;
  - change requests (POST/PATCH/PUT/DELETE) must be `application/json`, or a same-origin multipart upload whose `Origin` header is checked;
  - so no cross-site form can call the API.
- The 15-character minimum is visible to users. It was shown to the BO at G3 review 1.
- Rejected option: a minimum of 8 characters. It is below NIST's rule for passwords used as the only sign-in factor.
