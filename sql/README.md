# SQL verification

The exact assessment schema and seed are in `schema-and-seed.sql`. `queries.sql` contains four mandatory queries and 16 audit queries. Execution used PGlite 0.6.1, a PostgreSQL-compatible WASM build reporting PostgreSQL 19.0. The fixed assessment clock was `2026-03-01 00:00:00`.

Run `npm run sql:test`. Actual outputs are saved in `evidence/sql/results.json` and `evidence/sql/results.md`.

## Mandatory query results

- Q1 retained all seven rooms. Confirmed booking counts by room ID: `1=2, 2=3, 3=1, 4=2, 5=0, 6=1, 7=0`.
- Q2 found three guests with multiple bookings: guest 1 `[1,10]`, guest 2 `[2,8]`, guest 6 `[5,11]`.
- Q3 found rooms 2, 3, 4, 5 and 7 free for the full half-open stay `[2026-03-12, 2026-03-14)`.
- Q4 March confirmed nights by room ID: `1=7, 2=3, 3=0, 4=3, 5=0, 6=1, 7=0`.

## Audit conclusions and controls

| Audit finding | Observed IDs | Likely application defect | Recommended database control |
| --- | --- | --- | --- |
| Overlapping confirmed stays | Bookings 1 and 2, room 1 | Non-atomic availability check or race | GiST exclusion constraint on `room_id` and half-open `daterange` |
| Invalid stay ranges | Bookings 3 and 4 | Missing shared date validator | `CHECK (checkout > checkin)` |
| Duplicate room number | Rooms 1 and 6 (`101`) | No uniqueness validation | `UNIQUE (room_number)` |
| Duplicate normalized email | Guests 1 and 4 | Case-sensitive duplicate check | Unique index on `LOWER(email)` after merge policy |
| Status case mismatch | Booking 8 | Free-text status storage | Enum/domain or normalized status `CHECK` |
| Orphan references | Bookings 6/7, message 3, payment 7 | Missing foreign keys | Foreign keys with deliberate delete behavior |
| Bad contact data | Guest 3 missing phone; guest 5 invalid email | Weak API/form validation | `NOT NULL` where required; API format validation |
| Invalid room prices | Room 5 NULL; room 7 zero | Missing pricing rule | `NOT NULL CHECK (price_per_night > 0)` |
| Incorrect booking total | Booking 8 is 1,500 high | Client-supplied or stale total | Calculate server-side; validate rate snapshot |
| Duplicate/incorrect payments | Payments 2/3 duplicate; bookings 2/8 overpaid | No idempotency/reconciliation | Unique payment event key; transactional reconciliation |
| Deposit/payment mismatch | Bookings 7 and 11 | Boolean updated without captured payment | Derive state or enforce transactional update |
| Cancelled but not refunded | Booking 9 | Cancellation omits refund workflow | Reconciliation job and explicit refund state machine |
| Impossible timestamps | Booking 5; payment 9 | Late import or clock/order defect | Transaction ordering and timestamp validation |

The most serious observed defect is double-booking room 1. Recommended PostgreSQL control:

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;
ALTER TABLE bookings ADD CONSTRAINT no_confirmed_room_overlap
EXCLUDE USING gist (
  room_id WITH =,
  daterange(checkin, checkout, '[)') WITH &&
) WHERE (LOWER(status) = 'confirmed');
```

This must accompany an atomic application transaction and a clear conflict response.
