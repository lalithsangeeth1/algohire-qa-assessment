# SQL verification status

SQL execution is blocked because `take-home_assessment_____qa_engineer__1_.pdf` was absent from the workspace, the supplied attachment folder, and the local attachment cache. The request requires the exact PDF schema and seed data; substituting a guessed dataset would violate the assessment rules.

No SQLite or fabricated PostgreSQL output is presented. `schema-and-seed.sql` and `queries.sql` preserve the required file structure and state the exact remaining work. After the PDF is attached:

1. Extract the SQL verbatim and verify all eight pages.
2. Execute it in PostgreSQL with `TIMESTAMP '2026-03-01 00:00:00'` as the fixed current time.
3. Implement the four mandatory queries using the real identifiers.
4. Run every audit query and save unedited outputs under `evidence/sql/`.
5. Add affected IDs, constraints, hypotheses and impact only for observed rows.
6. Test two analogous problems against Restful-booker and add the most serious SQL bug report.

