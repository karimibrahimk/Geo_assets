# 0007. Sign-in, sessions and password storage

Status: proposed (G3)      Date: 2026-12-13      Related: FR-001, FR-003, FR-005…FR-007, BR-02…BR-05, NFR-003, NFR-004, DEC-21

## Context
Username + password sign-in (DEC-01). Every protected request must use the user's **current** status and role,
so deactivation or a role change applies from the next request (BR-02, FR-005 AC2, FR-006 AC2). Passwords are
case-sensitive, set / reset only by an Admin, never stored or shown readable (NFR-004); "storage / protection /
policy = engineering decision" (DEC-21).

## Considered options
**Session mechanism**
| Option | Pros | Cons | Cost | Effort |
|---|---|---|---|---|
| **A. Server-side session: random 256-bit id in an `HttpOnly; Secure; SameSite=Strict` cookie, session row in SQLite; each request loads session + current user** | BR-02 exact by design (current state read every time); sign-out / deactivation end the session at once | One DB read per request (trivial at this size) | Free | Low |
| B. Signed JWT (stateless) | No session table | Role / status in the token are stale until expiry → breaks BR-02 unless the DB is read anyway (then JWT adds nothing); revocation is hard | Free | Medium |

**Password hashing**
| Option | Pros | Cons | Cost | Effort |
|---|---|---|---|---|
| **A. scrypt from Node's built-in `crypto`, per-user random salt, constant-time compare** | Memory-hard, listed as acceptable by OWASP Password Storage Cheat Sheet; no extra dependency | Parameters must be set deliberately | Free | Low |
| B. Argon2id (`argon2` npm package) | OWASP's first choice | Native dependency to build / ship | MIT | Low-medium |
| C. bcrypt | Common | 72-byte input limit; older | MIT | Low |

## Decision + why
Sessions **A**; hashing **A (scrypt)** — meets NFR-004 with no extra native module. Parameters per OWASP Password
Storage Cheat Sheet (its choice when Argon2id is not used; checked 2026-12-13): N = 2^17, r = 8, p = 1, 16-byte salt,
64-byte key (≈ 128 MB memory per hash — sign-in only, so fine for 50–250 users). Policy (engineering, DEC-21), following NIST SP 800-63B-4 (checked 2026-12-13): passwords are the only sign-in
factor here, and NIST requires **at least 15 characters** for single-factor passwords (8 only when part of MFA) and
forbids composition rules. So: minimum 15, maximum 128, any characters incl. spaces and Arabic, case-sensitive; no
composition or expiry rules; refused if on a short list of common / breached passwords (NIST "blocklist" rule).
Admins set the passwords (DEC-21), so a passphrase such as four words is the expected pattern. Sign-in throttling:
10 failed attempts per username + IP per 15 min → temporary refusal with the same generic message (FR-001 AC4).
Session idle timeout: 8 hours; sign-out deletes the session row.

## Consequences
- Good: BR-02 and FR-006 AC2 hold by construction; one place (`requireUser(role)`) guards every protected route.
- Bad: a server restart keeps sessions (stored in DB) — intended.
- CSRF: `SameSite=Strict` cookie + JSON-only API (`Content-Type: application/json` required, uploads checked for the
  same-origin header) — no cross-site form can call the API.
- The password rules are an engineering policy (DEC-21), shown to Admins as a field rule; the BO is informed at G3
  because the 15-character minimum is visible to users. Option considered and rejected: minimum 8 (shorter, but below
  NIST's single-factor rule).
