# Architecture Decision Records

One file per technical decision (`NNNN-title.md`), MADR-lite (see `tech-planner` skill). Numbers are never reused;
an accepted ADR is not edited — a change is a new ADR that supersedes it.

**Status of this set (2026-12-13):** all ADRs are `proposed` and go to the manager with the Engineering Planning
review (G3). They become `accepted` on explicit approval (DEC-43). ADRs that carry a cost or change behaviour need
the BO's decision (NFR-010, DEC-19, DEC-28) and say so in their status line.

| ADR | Decision | Needs BO decision |
|---|---|---|
| 0001 | One web application: SPA + JSON API served by one Node.js process | — |
| 0002 | Front end: React + TypeScript + Vite, CSS from the design system | — |
| 0003 | Back end: Node.js 24 LTS + Fastify + TypeScript | — |
| 0004 | Database: SQLite (one file), spatial checks in code | — |
| 0005 | Map library and basemap sources (team standard: OpenFreeMap + Esri World Imagery) | — (no cost; licence risk noted) |
| 0006 | Saudi border dataset and inside-KSA check | — |
| 0007 | Sign-in, sessions and password storage | — |
| 0008 | Asset number format and generation | — |
| 0009 | Image storage and validation | — |
| 0010 | Concurrent edits (NFR-012, needs study) | **Yes — DEC-28** |
| 0011 | Technical, security and operational logs (NFR-008) | — |
| 0012 | Search, filter and map data delivery | — |
| 0013 | Test tooling and quality gates | — |
| 0014 | Build artifacts, run and delivery (NFR-011) | — |
| 0015 | Language, dates and the date input | — |
