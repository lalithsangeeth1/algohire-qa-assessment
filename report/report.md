# Algohire QA Engineer take-home assessment report

**Candidate:** Lalith Sangeeth Jukant  
**Execution date:** 5 December 2026 (IST)  
**Systems:** Shady Meadows website and `/ui-api`; standalone Restful-booker API  
**Status:** Web, API, SQL, automation and walkthrough video completed; manual time-box tasks disclosed below

## Executive summary

The highest risk is inconsistent booking integrity. The website and standalone API accepted impossible stays, while the supplied database contained two overlapping confirmed bookings for room 1. The standalone API also persisted a negative price. These defects can corrupt availability, revenue and reporting. Ten defects are documented with saved evidence: three standalone API, six website/UI-API and one SQL data-integrity defect. Newman executed 23 requests and 83 assertions (79 passed, 4 failed); Playwright executed four tests (2 passed, 2 failed); the SQL runner executed four mandatory queries and 16 audit queries. All records created by live testing were removed.

## 1. Product understanding

### Observed product

Shady Meadows is a single-property B&B site. Guests can browse three published rooms, filter availability by check-in/check-out, view a room’s policies and calculated price, reserve, and send a contact message. The admin area provides rooms, a booking report calendar, branding and messages. The public page reads branding and room inventory from `/ui-api`; contact messages become unread admin items and transition to read when opened.

### Personas, goals and responsibilities

1. **Prospective guest.** Finds a suitable room, understands price/policies, chooses a valid stay, supplies accurate contact details and receives a clear outcome. A guest needs trustworthy availability and must not be allowed to submit impossible dates.
2. **Property owner.** Protects revenue and reputation, configures branding and rooms, monitors bookings/messages, and ensures inventory is sellable without exposing invalid prices or duplicate rooms.
3. **Receptionist/property administrator.** Logs in, manages room inventory, reviews the booking calendar, reads enquiries, follows up, and keeps public/admin state consistent.
4. **Guest requiring an accessible room.** Needs the “Accessible” attribute to describe physical accessibility without accidentally hiding ordinary inventory or misrepresenting facilities.

### Workflows

```text
Guest: Home → enter dates → availability API → room list → room detail
      → price summary → guest details → booking API → confirmation

Contact: Public form → message API → unread admin count → message list
       → open message → mark read → follow-up/cleanup

Admin: Login → token validation → rooms/report/messages/branding
     ├─ Rooms → create/inspect/delete own room
     ├─ Report → review booking calendar
     └─ Messages → inspect unread → open → read state
```

### Top five business risks

1. **Invalid stay dates (P0).** Impossible or past ranges can corrupt availability, price and occupancy logic and mislead guests.
2. **Invalid financial values (P0).** The standalone API persisted a negative total, creating direct reporting and reconciliation risk.
3. **Admin/public inventory divergence (P1).** A room marked `accessible=false` existed in admin/API but disappeared from the public catalogue, potentially suppressing revenue inventory.
4. **Shared-environment data collisions (P1).** The demo resets and is used by others; IDs and inventory change during testing, so dynamic data and immediate cleanup are essential.
5. **Weak client validation and error association (P2).** Unconstrained text inputs and generic messages increase booking abandonment and bad data retries.

### Assumptions and product-owner questions

- “Accessible” is assumed to describe disability accessibility, not room publication. Confirm whether a separate active/published flag is intended.
- Confirm whether same-day stays are ever valid; current pricing calls equal dates “0 nights,” so rejection is recommended.
- Confirm the earliest bookable date and maximum stay length.
- Confirm whether cleaning/service fees are fixed, configurable or taxable.
- Should a successful room create return the created resource/ID for traceability?
- What is the retention/deletion policy for messages and bookings?
- Are duplicate room names/numbers prohibited? The live admin/API showed duplicate room number 103 during one observation.

## 2. Exploratory testing

The requested 45–60-minute time boxes could not honestly be completed in this run. Three real, timestamped automated charters were executed and saved. They lasted seconds to roughly 1.5 minutes; the remaining manual time is listed in Final Status. No duration is inflated.

### Session 1 — guest booking and date validation

- **Charter:** availability, date selection, reservation validation.
- **Actual window:** 11:04:10–11:05:42 IST (combined availability and reservation passes).
- **Environment:** Windows, headless Chrome 158, desktop 1440 × 900.
- **Techniques:** boundary-value analysis, state transitions and SFDIPOT inputs/data.
- **Data/actions:** same-day 10 Apr 2027; inverted 12→10 Apr 2027; past 1→2 Jan 2020; valid 12→14 Mar 2027; empty guest form.
- **Results:** all invalid availability queries returned 200 and inventory. Empty reservation returned 400 with seven errors; no booking was created. Guest fields lacked HTML constraints.
- **Surprises:** the room API returned more inventory than the home page rendered; room detail showed an additional £1 room in similar rooms.
- **Skipped:** successful booking creation, payment (not present), mobile and cross-browser.
- **Evidence:** `evidence/exploratory/session-1/`.

### Session 2 — admin and room/report management

- **Charter:** invalid/valid login, room lifecycle, negative price, public/admin visibility, booking report.
- **Actual window:** 11:06:38–11:06:47 IST; cleanup verified later at 11:14 IST.
- **Environment:** Windows, headless Chrome 158, desktop 1440 × 900.
- **Data/actions:** invalid credentials; runtime demo credentials; uniquely named room `QA003036`; negative-price probe `QN003036`.
- **Results:** invalid login returned 401; valid login reached `/admin/rooms`; negative price returned 400. The positive-price `accessible=false` room was created and visible in API/admin but not public. Room ID 6 was deleted and verified absent.
- **Skipped:** branding edits and destructive operations on unrelated rooms/bookings.
- **Evidence:** `evidence/exploratory/session-2/` plus cleanup command result recorded in Final Status.

### Session 3 — integration, network and state recovery

- **Charter:** public/admin message state, captured network replay, malformed-date recovery.
- **Actual window:** 11:11:41–11:12:20 IST; message cleanup verified 11:14:02 IST.
- **Environment:** Windows, headless Chrome 158, desktop 1440 × 900.
- **Data/actions:** fictional subject `QA lifecycle 302233`; capture POST; observe unread count; open; delete only own message; malformed date replay.
- **Results:** POST returned 200; unread count showed 6, then opening issued PUT `/message/6/read` and count became 5. Cleanup DELETE returned 200 and the message was absent. The malformed-date room query did not respond within 30 seconds.
- **Skipped:** unrelated messages and any external communication.
- **Evidence:** `evidence/exploratory/session-3/`.

## 3. Test-case design and execution

`test-cases/test-cases.xlsx` contains exactly 35 cases: UI 5, UX 5, Functional 12, Negative and edge 7, Integration 3, Non-functional 3. Exactly eight are marked automation candidates with risk/value reasons. Current status is 23 Passed, 12 Failed and 0 Not Run. The workbook includes all required columns, filters, frozen headers, wrapped text, status colors and a summary sheet.

### Mobile and automated accessibility follow-up

Read-only checks covered the public home page at 375×812, 768×1024 and 1440×900. No horizontal overflow, console errors or HTTP 4xx/5xx responses occurred. Observed LCP was 560–1,324 ms and CLS was 0.000. Visual regression remains inconclusive because no approved baseline exists.

Axe found four unique serious/critical WCAG rule groups: an unnamed mobile menu button, unlabeled date/message controls, unnamed social links and insufficient footer-link contrast. The first 18 keyboard targets followed a logical order and exposed a visible focus indicator. Eight to ten visible targets per viewport measured below 24×24 CSS pixels. Automated verdict: **DO NOT SHIP**. This audit covers only part of WCAG; a manual screen-reader and complete keyboard journey remain required. Evidence is in `evidence/mobile-accessibility/`.

## 4. API testing

The official rendered documentation was captured before testing. The collection uses dynamic variables for token, IDs and fictional names. The main chain authenticated, created a booking, retrieved it, performed full and partial updates, verified persistence, deleted it and confirmed 404. Token cookie and Basic authentication succeeded; missing/invalid auth returned 403; invalid credentials returned 200 with a semantic error. Every request asserted response time under 5,000 ms and the Server header, plus request-specific status/body values.

The final run executed 23 requests and 83 assertions. Four assertions failed: zero-night booking accepted, inverted stay accepted, negative price accepted, and the website API replay accepted inverted dates. All created records were deleted with 201 responses. Sanitized evidence is `evidence/api/newman-results.json`.

### Documentation differences

| # | Documented expectation | Observed request/response | Impact |
| --- | --- | --- | --- |
| 1 | PartialUpdate endpoint is PATCH, but its curl example says `-X PUT` | Partial PUT returned 400; PATCH returned 200 | Copying the example produces a broken client/test |
| 2 | Ping section label says “Success 200”; example says 201 | GET `/ping` returned 201 Created | Status-based health tests are ambiguous |
| 3 | Delete section label says “Success 200”; example says 201 | DELETE own booking returned 201 Created | Client contracts can disagree |
| 4 | Only successful auth is documented | Invalid credentials returned 200 with `reason=Bad credentials` | Status-only clients may treat auth as successful |

## 5. SQL data verification

The exact assessment schema and seed were recovered from the candidate's assessment email. The source PDF is employer material and is not included in the public repository. Execution used PGlite 0.6.1, a PostgreSQL-compatible WASM engine reporting PostgreSQL 19.0, with fixed time `2026-03-01 00:00:00`. All 20 queries completed; machine-readable and rendered outputs are in `evidence/sql/`.

Mandatory results: Q1 retained every room, including zero-booking rooms; Q2 returned guests 1, 2 and 6 with multiple bookings; Q3 returned rooms 2, 3, 4, 5 and 7 for the half-open stay `[2026-03-12, 2026-03-14)`; Q4 returned March confirmed nights `1=7, 2=3, 3=0, 4=3, 5=0, 6=1, 7=0`.

The audit found overlapping bookings 1/2 for room 1; invalid stays 3/4; duplicate room 101; normalized duplicate guests 1/4; mixed-case status; orphan booking/message/payment references; invalid contact and room-price values; booking 8 priced 1,500 high; duplicate payments 2/3; overpayments; deposit/payment mismatches; a cancelled paid booking without a refund; and impossible timestamps. `sql/README.md` maps each finding to an application hypothesis and database control. The API analogue tests independently confirmed that the standalone API accepts zero-night and inverted stays.

## 6. Verified bug reports

### BUG-DATA-001 — Confirmed bookings overlap for the same room

- **Category/environment:** SQL data integrity; exact assessment seed on PostgreSQL-compatible PGlite.
- **Precondition:** fixed assessment dataset loaded unchanged.
- **Steps:** run audit A1 using half-open stay overlap logic for normalized `confirmed` statuses.
- **Expected/source:** a physical room cannot have two confirmed stays whose occupied date ranges overlap.
- **Actual:** room 1 has booking 1 for 10–14 Mar 2026 and booking 2 for 12–15 Mar 2026; overlap is 12–14 Mar.
- **Severity/priority:** Critical, P0; creates double-booking, guest displacement and revenue/reputation risk.
- **Reproducibility:** deterministic from supplied seed.
- **Evidence:** `evidence/sql/results.json`, `evidence/sql/results.md`, query A1.
- **Likely cause:** non-atomic availability/write flow and no database exclusion constraint.
- **Fix:** use one transaction plus a GiST exclusion constraint on `room_id` and `daterange(checkin, checkout, '[)')` for confirmed stays; return a clear conflict response.

### BUG-API-001 — Standalone API persists zero-night bookings

- **Category/environment:** API validation; Restful-booker production playground, 5 Dec 2026.
- **Precondition:** API available; unique fictional payload.
- **Steps:** POST `/booking` with check-in and checkout both `2027-04-10`; inspect response; delete returned ID.
- **Expected/source:** a stay must contain at least one night; test oracle is booking-domain invariant and price calculation safety.
- **Actual:** 200 with a persisted booking; cleanup returned 201.
- **Severity/priority:** High, P0; invalid occupancy/revenue records.
- **Reproducibility:** 1/1.
- **Evidence:** `evidence/api/newman-results.json`, request 14.
- **Fix:** enforce `checkout > checkin` server-side and return structured 400/422.

### BUG-API-002 — Standalone API persists checkout before check-in

- **Category/environment:** API validation; Restful-booker.
- **Steps:** POST check-in `2027-04-12`, checkout `2027-04-10`; delete created ID.
- **Expected/source:** chronological booking invariant.
- **Actual:** 200 and persisted record; cleanup 201.
- **Severity/priority:** Critical, P0; negative nights can corrupt availability and reporting.
- **Reproducibility:** 1/1.
- **Evidence:** request 15 in sanitized Newman result.
- **Fix:** shared date-range validator at command boundary and database check where supported.

### BUG-API-003 — Standalone API persists negative total price

- **Category/environment:** API/business validation; Restful-booker.
- **Steps:** POST valid dates with `totalprice=-1`; delete created ID.
- **Expected/source:** monetary totals cannot be negative without an explicit credit/refund model.
- **Actual:** 200 and persisted negative price; cleanup 201.
- **Severity/priority:** Critical, P0; financial/reconciliation corruption.
- **Reproducibility:** 1/1.
- **Evidence:** request 16 in sanitized Newman result.
- **Fix:** require non-negative/positive bounded decimal; database CHECK and API validation.

### BUG-WEB-001 — Website availability returns rooms for zero-night stay

- **Category/environment:** website/API integration; Chrome 158.
- **Steps:** enter `10/04/2027` for both dates; Check Availability.
- **Expected/source:** price summary and booking domain require at least one night.
- **Actual:** GET room query returned 200 and inventory; no message.
- **Severity/priority:** High, P0; invalid booking funnel state.
- **Reproducibility:** 1/1.
- **Evidence:** `evidence/exploratory/session-1/same-day.png` and session JSON.
- **Fix:** validate in UI and `/ui-api/room` before querying inventory.

### BUG-WEB-002 — Website accepts inverted availability range

- **Category/environment:** cross-layer date validation; Chrome 158 and Newman replay.
- **Steps:** check-in `12/04/2027`, checkout `10/04/2027`; replay captured GET.
- **Expected/source:** check-out must follow check-in.
- **Actual:** 200 with rooms in UI and request 23; Playwright test failed.
- **Severity/priority:** Critical, P0; impossible stays presented as bookable.
- **Reproducibility:** 3/3 across exploratory, Playwright and Newman.
- **Evidence:** session-1 screenshot, Playwright trace, Newman request 23.
- **Fix:** one shared validation rule, structured 400 and inline message.

### BUG-WEB-003 — Website accepts historical availability dates

- **Category/environment:** boundary validation; Chrome 158.
- **Steps:** submit 1–2 Jan 2020 on 5 Dec 2026.
- **Expected/source:** guest booking starts today or later unless an admin backfill feature exists.
- **Actual:** 200 with inventory; no warning; Playwright test failed.
- **Severity/priority:** High, P0; nonsensical booking funnel and reporting risk.
- **Reproducibility:** 2/2.
- **Evidence:** `past-dates.png` and automation trace.
- **Fix:** minimum date in picker plus server-side `checkin >= today`.

### BUG-WEB-004 — Non-accessible room is hidden from public catalogue

- **Category/environment:** admin/public state inconsistency.
- **Steps:** create own room with `accessible=false`, price 123; verify admin/API; load public home; clean room.
- **Expected/source:** admin label “Accessible” denotes a facility attribute, not publication state (assumption requiring PO confirmation).
- **Actual:** room present in admin/API but absent from public catalogue.
- **Severity/priority:** Medium, P1; valid inventory can become unsellable. Classified as potential business-rule issue until PO confirms semantics.
- **Reproducibility:** 1/1.
- **Evidence:** session-2 JSON/screenshots.
- **Fix:** separate `accessible` from `published/active`; show accessibility clearly.

### BUG-WEB-005 — Malformed availability date hangs beyond 30 seconds

- **Category/environment:** API error recovery; `/ui-api/room`.
- **Steps:** replay captured GET with `checkin=not-a-date` and valid checkout.
- **Expected/source:** malformed input returns 400 quickly.
- **Actual:** client timed out after 30,000 ms without response.
- **Severity/priority:** High, P1; ties up clients/resources and yields poor recovery.
- **Reproducibility:** 1/1.
- **Evidence:** sanitized session-3 JSON.
- **Fix:** strict parser before downstream work, bounded server timeout, structured 400.

### BUG-WEB-006 — Reservation fields lack browser constraints and errors are unassociated

- **Category/environment:** UX/accessibility validation; reservation page.
- **Steps:** expand form; inspect inputs; submit empty.
- **Expected/source:** semantic email/phone fields, required/length metadata and field-associated errors.
- **Actual:** four unconstrained text inputs; seven generic messages appear together after 400.
- **Severity/priority:** Medium, P2; increases errors and impairs assistive-technology use.
- **Reproducibility:** 1/1.
- **Evidence:** reservation form JSON and empty-validation screenshot.
- **Fix:** semantic input types/attributes, labels, `aria-describedby`, per-field error mapping and summary focus.

## 7. Test strategy and improvements

### Test pyramid and ownership

Keep most coverage in unit/component tests for validators, fee calculations and state reducers. API contract tests cover auth, booking/message/room boundaries and cleanup. A small UI suite covers one guest booking journey, contact-to-admin transition and admin smoke. Exploratory charters target ambiguity, shared-state behavior and new risks each release.

### Suites and release checklist

- **Smoke:** health; home/rooms; valid availability; invalid date rule; admin login; dynamic API CRUD/cleanup; contact message state.
- **Regression:** all validators and fee rules, auth matrix, CRUD permissions, availability overlap/checkout-day behavior, room publication/accessibility, message read state, supported browsers/viewports and accessibility scan.
- **Release checklist:** environment/version recorded; data reset known; smoke green; P0/P1 reviewed; migrations verified; secrets scan clean; evidence linked; rollback owner identified.

### Data, resets and flaky tests

Use run-scoped fictional names, capture generated IDs and delete only those IDs. Never depend on shared fixed records beyond documented seed. Detect environment resets and skip cleanup only after verifying 404. Replace sleeps with response/UI conditions, retain traces on first failure, quarantine only with an owner/expiry, and track retry rate separately from pass rate.

### Metrics

1. **Escaped-defect rate by risk area:** shows whether booking/date/payment controls prevent customer impact.
2. **Critical-path pass rate with first-run flake rate:** distinguishes product instability from unreliable tests.
3. **Defect detection-to-fix/retest time for P0/P1:** measures response effectiveness, not raw bug volume.

### Prioritized improvements

| Priority | Improvement | Effort | Value |
| --- | --- | --- | --- |
| 1 | Centralize `today <= checkin < checkout` validation in UI/API | Medium | Very high |
| 2 | Add database/API monetary and date constraints | Medium | Very high |
| 3 | Separate room accessibility from publication state | Medium | High |
| 4 | Fix API docs status/method examples and publish an OpenAPI contract | Low–medium | High |
| 5 | Add semantic form constraints and accessible error mapping | Low | Medium–high |

## Limitations and required manual completion

- Complete three 45–60-minute manual exploratory sessions, retaining genuine start/end times and expanding/skipping coverage explicitly.
- Run a manual screen-reader and complete keyboard journey; automated mobile/axe coverage is complete.
- Review every finding and the 2:30 walkthrough video personally, upload the resume and submit the Google Form.

