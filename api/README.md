# Restful-booker API testing

The collection contains 23 requests and covers health, valid and invalid authentication, CRUD, token-cookie and Basic authentication, missing/invalid credentials, public endpoints with irrelevant credentials, three semantic boundary probes, cleanup, and a captured website availability replay.

## Run

Set the published demo credentials in the current PowerShell session, then run Newman without saving them:

```powershell
$env:RBP_USERNAME = '<demo username>'
$env:RBP_PASSWORD = '<demo password>'
.\node_modules\.bin\newman.cmd run api\collection.json -e api\environment.json --env-var username=$env:RBP_USERNAME --env-var password=$env:RBP_PASSWORD --reporters cli,json --reporter-json-export evidence\api\newman-results.raw.json
node scripts\sanitize-newman.js
```

The exported `environment.json` intentionally contains blank credentials, token and generated IDs. The sanitizer redacts authorization, cookies, tokens and passwords, writes `evidence/api/newman-results.json`, and removes the raw report.

## Verified run (5 December 2026)

- 23 requests, 83 assertions.
- 79 assertions passed; 4 failed on verified defects.
- Average response time 121 ms; all responses under the 5,000 ms shared-environment threshold.
- The chained booking and three invalid probes were deleted; each cleanup returned 201.
- Official docs snapshot: `evidence/api/official-api-docs.json` and `.png`.

## Documentation differences

1. **Partial-update example method:** The PartialUpdate section names `PATCH`, but its curl example says `-X PUT`. Literal partial PUT returned 400; PATCH returned 200. Consumers copying the example receive a failure.
2. **Ping status label:** The section is labeled “Success 200,” while the example and observed response are 201 Created. Contract tests written from the label fail.
3. **Delete status label:** The section is labeled “Success 200,” while the example and observed response are 201 Created. Client handling is ambiguous.
4. **Invalid authentication is undocumented:** Invalid credentials returned HTTP 200 with `{"reason":"Bad credentials"}` rather than an HTTP authentication error. Clients that check status only can treat authentication as successful.

The API also accepted zero-night, inverted-date and negative-price bookings. These are verified validation defects rather than claims that the documentation explicitly promises those business rules.

