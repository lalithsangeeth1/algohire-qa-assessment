# SQL evidence

- `results.json`: machine-readable outputs for all 20 queries, engine metadata, execution time, and source paths.
- `results.md`: human-readable tables for four mandatory queries and 16 audit queries.

Regenerate with `npm run sql:test`. The runner creates a fresh in-memory PostgreSQL-compatible database from the exact assessment seed on every run.
