# Algohire QA Engineer take-home assessment

This personal assessment tests the Shady Meadows website, its separate website API, the standalone Restful-booker API, and the supplied SQL exercise. Live testing was performed on 5 December 2026 using fictional data; every record created by these tests was removed.

## Deliverables

| Deliverable | Location |
| --- | --- |
| Main report (Markdown and PDF) | `report/report.md`, `report/report.pdf` |
| Exactly 35 test cases | `test-cases/test-cases.xlsx` |
| Postman collection and sanitized environment | `api/collection.json`, `api/environment.json` |
| API, exploratory and automation evidence | `evidence/` |
| SQL scripts, audit and execution evidence | `sql/`, `evidence/sql/` |
| Playwright suite | `automation/` |
| Walkthrough script | `WALKTHROUGH.md` |
| Completion audit | `FINAL-STATUS.md` |

## Environment and execution

- Windows, Chrome 158, desktop viewport 1440 × 900.
- Website: `https://automationintesting.online/`
- Standalone API: `https://restful-booker.herokuapp.com/`
- Install: `npm install`
- Playwright: `npm test`
- Newman (PowerShell): `.\node_modules\.bin\newman.cmd run api\collection.json -e api\environment.json --env-var username=$env:RBP_USERNAME --env-var password=$env:RBP_PASSWORD`
- Rebuild workbook: `node scripts/build-workbook.js`
- Execute SQL audit: `npm run sql:test`
- Execute mobile/accessibility audit: `npm run qa:mobile-a11y`

Walkthrough video: [play or download the 2:30 narrated MP4](walkthrough/algohire-qa-walkthrough.mp4).

## AI usage disclosure

AI assisted with test design, scripting, document structure and evidence summarization. Live responses, screenshots and execution results were collected from the named environments. Findings were kept only when supported by saved evidence. Secrets were supplied at runtime and redacted. The candidate must review the final submission and complete the listed manual work.

