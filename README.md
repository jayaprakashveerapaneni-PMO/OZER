# OZER — Sprint 1 Scaffold (Booking + Dispatch)

> **Status: written but NOT executed by Claude.** The sandbox used to run
> `npm install` / `npm test` was unavailable (host disk-space issue) for this
> session. Every file below was hand-written against the documented
> requirements and Gherkin acceptance criteria, but nobody has run it yet.
> **Please run the verification steps below yourself before trusting it**,
> and treat any Jira subtask referenced here as still open until you confirm
> the tests actually pass.

## What this is

A Node.js/TypeScript monorepo implementing the two epics prioritized for
Sprint 1 in Jira project **OZER**:

- **OZER-1 — Booking, Catalog & Scheduling**
- **OZER-2 — Dispatch, Live Tracking & Cancellation Policy**

It's a dev-mode scaffold: in-memory data stores stand in for the production
Postgres/PostGIS + geospatial index described in the Confluence
[Technical & Non-Functional Requirements](https://samaras-ai.atlassian.net/wiki/spaces/OZER/pages/29491222)
page, and a seeded worker/catalog/service-area list stands in for real admin
data entry and third-party integrations (maps, verification, payments).
Every production substitution is called out inline in code comments.

## Layout

```
ozer/
  packages/
    shared-types/    Core data model (Booking, Worker, ServiceCatalogItem, ...)
                      — mirrors Confluence page "10. Data Model (ERD)"
    dispatch-core/    Pure, framework-free matching / ETA / backup-dispatch logic
  services/
    booking-service/  Express API: POST /v1/bookings, GET /v1/bookings/:id,
                       POST /v1/bookings/:id/cancel
    dispatch-service/ Express API: POST /v1/dispatch/match, POST /v1/dispatch/backup
                       (per Confluence page "11. API Specification")
```

## Traceability — code to requirements to Jira

| File | Functional Requirement | Jira |
|---|---|---|
| `packages/dispatch-core/src/matching.ts` | FR-05 (nearest eligible worker) | OZER-53 (subtask), OZER-16 (story) |
| `packages/dispatch-core/src/eta.ts` | FR-06 (live ETA) | OZER-56 (subtask), OZER-17 (story) |
| `packages/dispatch-core/src/backupDispatch.ts` | FR-07 (backup dispatch on lateness) | OZER-59/60 (subtasks), OZER-18 (story) |
| `services/dispatch-service/src/app.ts` | FR-05, FR-07 as HTTP endpoints | OZER-54 (subtask) |
| `services/booking-service/src/app.ts` | FR-01–04, FR-08, FR-09 | OZER-50/51/52 (subtasks), OZER-11/OZER-19 (stories) |
| `services/booking-service/src/catalog.ts` | FR-34, FR-35 (Home Cook rules, catalog) | OZER-12 (story) |
| `services/booking-service/src/serviceAreas.ts` | FR-36 (serviceable areas) | OZER-14 (story) |
| `services/booking-service/src/quote.ts` | FR-02, FR-33 (itemized multi-task quote) | OZER-11 (story) |

Each test file's `describe`/`test` names include the Gherkin acceptance
criteria they cover, e.g. `booking.test.ts` → "OZER-11 AC1/AC2", so you can
trace a failing test straight back to the Jira story.

## What's deliberately NOT here yet

Per the [AI-Assisted Development Workflow](https://samaras-ai.atlassian.net/wiki/spaces/OZER/pages/29851649)
and [Engineering Practices](https://samaras-ai.atlassian.net/wiki/spaces/OZER/pages/29818881)
pages, these are intentionally out of scope for this first slice and tracked
as their own subtasks/stories:

- Real database (Postgres), real geospatial index, real maps/geocoding API
- Real Aadhaar/PAN verification integration (Epic OZER-3)
- Real payments/refunds (Epic OZER-4)
- Auth (OTP), notifications (Epic OZER-8)
- Any of Epics 5–10 (worker experience, support, admin console, privacy, growth)

## How to verify this yourself

```bash
cd ozer
npm install
npm run build
npm test
```

Expected: all four test suites pass —
`packages/dispatch-core/test/{matching,eta,backupDispatch}.test.ts` and
`services/{booking-service,dispatch-service}/test/*.test.ts`.

To run the services locally:

```bash
npm run dev:dispatch   # http://localhost:4002
npm run dev:booking    # http://localhost:4001
```

Example request:

```bash
curl -X POST http://localhost:4001/v1/bookings \
  -H "Content-Type: application/json" \
  -d '{
    "customerId": "cust-1",
    "pickup": { "lat": 12.936, "lng": 77.615 },
    "instant": true,
    "durationMinutes": 90,
    "tasks": [{ "catalogItemId": "dishwashing" }, { "catalogItemId": "kitchen-cleaning" }]
  }'
```

## If tests fail

Please report back what failed (paste the Jest output) and I'll fix it —
per the AI-Assisted Development Workflow, generated code doesn't get marked
done until it's actually been reviewed and verified, by a human or by a
working test run.

## Next steps (once this is verified)

1. Push this to `github.com/jayaprakashveerapaneni-PMO/OZER` (the repo
   wasn't reachable from this session — either it doesn't exist yet or
   access needs to be granted).
2. Pick up the remaining Sprint 1 Critical subtasks: OZER-62 to OZER-88
   (Verification, Payments, SOS, Ops Dashboard, OTP auth, Consent center).
3. Wire booking-service → dispatch-service over real HTTP instead of the
   direct in-process call, per ADR-004.
