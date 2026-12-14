# shared/ — rules and test vectors read by both C# and TypeScript (tech spec P-14)

| File | Source | Read by |
|---|---|---|
| `rules.json` | Field limits and patterns: approved business spec §4 (BR-05, BR-08, BR-10, BR-14), password length ADR-0007, image bytes ADR-0009 | `Domain/Rules.cs` (server, at start-up) · `src/client/rules.ts` (Vite, at build time) |

Lengths are counted in Unicode code points as typed (tech spec §3). A parity test on each side fails if a value
here is not read the same way. Change a limit here only through a change request (methodology §5).
