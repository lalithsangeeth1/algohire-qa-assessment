# Final status

## Requirement completion

| Requirement | Status | Evidence / note |
| --- | --- | --- |
| Read all eight assessment pages | Complete | Source PDF recovered from the candidate's assessment email and reviewed; not committed publicly |
| Part 1 product understanding | Complete | Personas, workflows, risks, assumptions in report |
| Part 2 three exploratory sessions | **Partial** | Three real timestamped short charters executed; 45–60-minute manual time boxes remain |
| Part 3 exactly 35 test cases | Complete | Required 5/5/12/7/3/3 split; 8 automation candidates |
| Part 4 API testing | Complete | 23 requests, chained CRUD, auth matrix, website replay, sanitized evidence |
| Part 5 SQL verification | Complete | Exact seed, 4 mandatory queries, 16 audit queries and actual execution evidence |
| Part 6 at least eight bugs | Complete | 10 verified bugs: 3 API + 6 website + 1 SQL data-integrity defect |
| Part 7 strategy/improvements | Complete | Pyramid, suites, checklist, data/reset/flaky policy, metrics and 5 improvements |
| Bonus automation | Complete | 4 Playwright tests executed; 2 passed, 2 failed with traces/screenshots |
| Professional PDF | Complete | Eight visually inspected A4 pages |
| Walkthrough preparation | Complete | Exact <=3-minute script and commands; video recording/link remains manual |

## Files created and modified

- Root: `README.md`, `.gitignore`, `package.json`, `package-lock.json`, `FINAL-STATUS.md`, `WALKTHROUGH.md`.
- Report: Markdown source and eight-page PDF.
- Test cases: formatted Excel workbook with Test Cases and Summary sheets.
- API: 23-request collection, blank/sanitized environment and execution README.
- SQL: exact schema/seed, four mandatory queries, 16 audit queries, runner and result evidence.
- Automation: Playwright config, four tests, dependency file and README.
- Evidence: exploratory JSON/screenshots, official docs snapshot, sanitized Newman results, Playwright JSON/traces/screenshots, message cleanup result and PDF page renders.
- Scripts: collection/evidence builders, reconnaissance/exploration, cleanup, workbook/PDF rendering and verification.

## Actual execution totals

- Designed test cases: **35** — Passed 21, Failed 11, Blocked 0, Not Run 3.
- Newman: **23 requests**, 83 assertions — Passed 79, Failed 4. Average 121 ms; maximum under 5,000 ms.
- Playwright: **4 tests** — Passed 2, Failed 2. Failures are the past/inverted date defects.
- Exploratory: **3 real short charters**, not the requested 45–60 minutes.
- SQL: **20 queries** — 4 mandatory and 16 audit queries executed successfully.
- Verified bugs: **10** — 3 standalone API, 6 website/UI API, 1 SQL.

## Cleanup and safety

- Standalone API: primary booking plus zero-night, inverted-date and negative-price probes all deleted; each cleanup returned 201.
- Website: test room ID 6 deleted with 200 and verified absent.
- Website: test message ID 6 deleted with 200 and verified absent in `evidence/exploratory/session-3/cleanup.json`.
- No company/IMRIVA repository was inspected after scope clarification, modified, committed or pushed.
- Only the personal `lalithsangeeth1/algohire-qa-assessment` repository was pushed. No company repository was modified.

## SQL verification summary

Executed the exact assessment seed in PostgreSQL-compatible PGlite using fixed timestamp `2026-03-01 00:00:00`. Four mandatory queries and 16 audits completed. Actual outputs are in `evidence/sql/results.json` and `results.md`. The most serious verified issue is overlapping confirmed bookings 1 and 2 for room 1. The audit also found invalid stays, duplicate identities, orphan references, pricing/payment inconsistencies and impossible timestamps.

## Remaining manual activities

1. Conduct three genuine 45–60-minute exploratory sessions; replace or extend the short-charter notes.
2. Run mobile, keyboard/screen-reader and automated accessibility coverage.
3. Review the report and workbook in your own words; verify findings after environment resets.
4. Record the walkthrough, add its URL to README, upload resume, and submit the Google Form.

## Personal repository

`https://github.com/lalithsangeeth1/algohire-qa-assessment`

