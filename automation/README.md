# Playwright automation

This suite covers high-risk availability and reservation validation. It uses stable roles/text and response predicates, has no fixed sleeps, creates no records, and retains traces/screenshots only for failures.

## Install and run

From the repository root:

```powershell
npm install
.\node_modules\.bin\playwright.cmd test --config automation\playwright.config.js
```

Chrome is selected through Playwright's installed `chrome` channel. Results are written to `evidence/automation/`. Two negative cases intentionally fail while the verified defects remain present.
