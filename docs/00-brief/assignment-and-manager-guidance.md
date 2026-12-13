# Assignment & Manager Guidance (summary)

> Source: assignment sheet "AI-Assisted Software Development Assignment — GeoAssets" + 5 manager voice notes.
> This file is our understanding of **how** we must work. It is not a business requirement.

## 1. Lifecycle (mandatory, in order)

| Phase | Output (must be written and approved) |
|---|---|
| 01 Business Analysis | Approved Business Spec + Feature list |
| 02 Product Design | Approved Design, each screen linked to Features |
| 03 Engineering Planning | Technical Spec + Tasks linked to Features |
| — | **STOP: review with manager ("Sunday")** |
| 04 Implementation | Code + Unit Tests |
| 05 Testing & QA | Test Cases, Test Report, Bug Reports linked to Tasks |
| 06 Release | Frontend build + Backend build + Release Notes listing Features |

After the review: ~2 days for Implementation + Testing + Release.

## 2. Traceability (voice note 5)

```
Analysis → Features (F)
Design   → linked to F
Planning → Tasks (T) linked to F
Testing  → Bugs (BUG) linked to T (→ F)
Release  → lists the F it ships
```

## 3. Rules from the manager

1. **No assumptions.** The brief has intentional gaps. Business questions go back to the Business Owner (the manager).
   Never approve business content he did not give.
2. **Act as a consultant, not an executor.** When asking, present options with pros/cons and a recommendation.
   Pure business decisions = question only.
3. **Document everything** as approved outputs per phase. Use GitHub for history.
4. **Evaluated on**: process understanding, quality of each phase output, quality of AI usage and Skills,
   quality of technical decisions ("why did you choose this?"), product quality, time/effort efficiency.
5. **Out of scope for now:** Epics / governance / follow-up process (explicitly deferred by manager).
6. **Avoid unnecessary complexity.**

## 4. Final submission

- Runnable application
- GitHub repository
- All phase outputs
- All Skills / Instructions / Workflows used
- Short report: experience, time spent, challenges, results (`docs/ai-log.md` feeds it)
