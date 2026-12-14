# shared/ — rules and test vectors used by the server and the client (tech spec P-14, ADR-0019)

| File | Source | Read by |
|---|---|---|
| `rules.json` | Field limits and patterns: approved business spec §4 (BR-05, BR-08, BR-10, BR-14), password length ADR-0007, image bytes ADR-0009 | `src/common/rules.ts`, imported by the server and the client |
| `fold-cases.json` | Search folding of ADR-0012 / BR-16 | `tests/server/unit/domain.test.ts` against `src/common/fold.ts` |
| `ksa-points.json` | ADR-0006 verification points | `tests/server/unit/domain.test.ts` against the server's border check |

Lengths are counted in Unicode code points as typed (tech spec §3). A test fails if a value here is not read unchanged. Change a limit here only through a change request (methodology §5).
