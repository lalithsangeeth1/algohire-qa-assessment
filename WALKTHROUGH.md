# Three-minute walkthrough script

## 0:00–0:20 — scope

Show the root README and say: “I tested the public Shady Meadows website and its website API separately from the standalone Restful-booker API. I executed 23 API requests, four Playwright tests and 35 designed cases. All test-created records were cleaned up. SQL remains explicitly blocked because the required PDF was not attached.”

## 0:20–1:40 — chained API workflow

Open a PowerShell window in the repository and demonstrate:

```powershell
$env:RBP_USERNAME = '<demo username>'
$env:RBP_PASSWORD = '<demo password>'
.\node_modules\.bin\newman.cmd run api\collection.json -e api\environment.json --env-var username=$env:RBP_USERNAME --env-var password=$env:RBP_PASSWORD
```

Point to requests 02 and 05–09: dynamic token, generated booking ID, create, retrieve, PUT, PATCH and verification. Then show 18–19: delete returns 201 and the next GET returns 404. Explain the 5,000 ms threshold, response headers, field assertions and runtime-only credentials.

## 1:40–2:40 — most important defect

Run:

```powershell
.\node_modules\.bin\playwright.cmd test --config automation\playwright.config.js --grep "checkout before"
```

Show the failure screenshot/trace under `evidence/automation/test-results/`. Explain that the website sends `GET /ui-api/room?checkin=2027-04-12&checkout=2027-04-10`, receives 200, and displays inventory. Then open request 23 in the Postman collection to show the captured request replay and failed 4xx assertion.

## 2:40–3:00 — impact and recommendation

Say: “Invalid stays can progress toward booking and corrupt availability or revenue logic. Enforce `today <= checkin < checkout` in both the UI and backend, return a structured 400 response, and keep the three date-boundary checks in smoke automation. Before submission I will attach the source PDF, complete PostgreSQL verification, add the SQL defect, and insert the final video URL.”

