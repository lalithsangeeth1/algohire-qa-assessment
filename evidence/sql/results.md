# SQL execution evidence

- Engine: PostgreSQL 19.0 (PGlite 0.6.1) on wasm32-unknown-emscripten, compiled by emcc (Emscripten gcc/clang-like replacement + linker emulating GNU ld) 6.0.13 (e13ee988ce3d87a738dd8f3661d02223308c412a), 32-bit
- Executed: 2026-12-05T07:57:27.529Z
- Fixed assessment clock: 2026-03-01 00:00:00
- Dataset: exact schema and seed from the assessment PDF

## Q1: Every room, confirmed booking count, and total booked value.

Rows: 7

| id | room_number | room_type | confirmed_booking_count | total_booked_value |
| --- | --- | --- | --- | --- |
| 1 | 101 | Single | 2 | 17500 |
| 2 | 102 | Double | 3 | 28000 |
| 3 | 103 | Twin | 1 | 3800 |
| 4 | 201 | Family | 2 | 40500 |
| 5 | 202 | Suite | 0 | 0 |
| 6 | 101 | Double | 1 | 4000 |
| 7 | 203 | Single | 0 | 0 |

## Q2: Guests with more than one booking.

Rows: 3

| id | firstname | lastname | booking_count | booking_ids |
| --- | --- | --- | --- | --- |
| 1 | Rahul | Verma | 2 | 1,10 |
| 2 | Meera | Nair | 2 | 2,8 |
| 6 | Daniel | Joseph | 2 | 5,11 |

## Q3: Rooms free for the whole [2026-03-12, 2026-03-14) stay.

Rows: 5

| id | room_number | room_type |
| --- | --- | --- |
| 2 | 102 | Double |
| 3 | 103 | Twin |
| 4 | 201 | Family |
| 5 | 202 | Suite |
| 7 | 203 | Single |

## Q4: Confirmed nights intersecting March 2026. Invalid stays count as zero.

Rows: 7

| id | room_number | march_nights |
| --- | --- | --- |
| 1 | 101 | 7 |
| 2 | 102 | 3 |
| 3 | 103 | 0 |
| 4 | 201 | 3 |
| 5 | 202 | 0 |
| 6 | 101 | 1 |
| 7 | 203 | 0 |

## A1: Overlapping confirmed bookings. Half-open intervals allow same-day turnover.

Rows: 1

| room_id | booking_a | booking_b | a_checkin | a_checkout | b_checkin | b_checkout |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 1 | 2 | 2026-03-10T00:00:00Z | 2026-03-14T00:00:00Z | 2026-03-12T00:00:00Z | 2026-03-15T00:00:00Z |

## A2: Zero-night and inverted stays.

Rows: 2

| id | room_id | guest_id | checkin | checkout | nights |
| --- | --- | --- | --- | --- | --- |
| 3 | 2 | 3 | 2026-03-05T00:00:00Z | 2026-03-03T00:00:00Z | -2 |
| 4 | 3 | 4 | 2026-03-20T00:00:00Z | 2026-03-20T00:00:00Z | 0 |

## A3: Duplicate room numbers.

Rows: 1

| room_number | duplicate_count | room_ids |
| --- | --- | --- |
| 101 | 2 | 1,6 |

## A4: Duplicate guests after email normalization.

Rows: 1

| normalized_email | duplicate_count | guest_ids |
| --- | --- | --- |
| rahul.verma@example.com | 2 | 1,4 |

## A5: Case-inconsistent booking statuses.

Rows: 1

| normalized_status | stored_variants | row_count |
| --- | --- | --- |
| confirmed | Confirmed,confirmed | 10 |

## A6: Booking references with no matching room or guest.

Rows: 2

| id | room_id | guest_id | missing_room | missing_guest |
| --- | --- | --- | --- | --- |
| 6 | 9 | 7 | true | false |
| 7 | 2 | 42 | false | true |

## A7: Message references with no matching guest.

Rows: 1

| id | guest_id | subject |
| --- | --- | --- |
| 3 | 99 | Refund request |

## A8: Missing or malformed guest contacts.

Rows: 2

| id | email | phone | email_issue | phone_issue |
| --- | --- | --- | --- | --- |
| 3 | arjun.mehta@example.com | NULL | NULL | missing phone |
| 5 | fatima.khanexample.com | 9800000005 | invalid email | NULL |

## A9: Missing or non-positive room prices.

Rows: 2

| id | room_number | room_type | price_per_night |
| --- | --- | --- | --- |
| 5 | 202 | Suite | NULL |
| 7 | 203 | Single | 0 |

## A10: Booking total differs from room rate multiplied by valid nights.

Rows: 1

| id | room_id | totalprice | nights | price_per_night | expected_total | difference |
| --- | --- | --- | --- | --- | --- | --- |
| 8 | 4 | 21000 | 3 | 6500 | 19500 | 1500 |

## A11: Exact duplicate payment events.

Rows: 1

| booking_id | amount | kind | status | paid_at | duplicate_count | payment_ids |
| --- | --- | --- | --- | --- | --- | --- |
| 2 | 7500 | charge | captured | 2026-02-03T06:01:00Z | 2 | 2,3 |

## A12: Captured charge total differs from booking total.

Rows: 7

| id | totalprice | captured_amount | difference |
| --- | --- | --- | --- |
| 2 | 7500 | 15000 | 7500 |
| 3 | 8000 | 0 | -8000 |
| 4 | 3800 | 0 | -3800 |
| 7 | 12000 | 0 | -12000 |
| 8 | 21000 | 25000 | 4000 |
| 10 | 8000 | 0 | -8000 |
| 11 | 4000 | 0 | -4000 |

## A13: Payment references with no matching booking.

Rows: 1

| id | booking_id | amount | status |
| --- | --- | --- | --- |
| 7 | 15 | 4000 | captured |

## A14: Deposit marked paid without a captured charge.

Rows: 2

| id | depositpaid | captured_payments |
| --- | --- | --- |
| 7 | true | 0 |
| 11 | true | 0 |

## A15: Cancelled booking has a captured charge and no captured refund.

Rows: 1

| id | charges | refunds |
| --- | --- | --- |
| 9 | 7600 | 0 |

## A16: Impossible or suspicious timestamps against fixed assessment clock.

Rows: 2

| issue | record_id | event_time | reference_time |
| --- | --- | --- | --- |
| booking_created_after_checkout | 5 | 2026-02-20T06:30:00Z | 2026-02-12T18:30:00Z |
| payment_before_booking_creation | 9 | 2026-02-15T03:10:00Z | 2026-02-15T03:15:00Z |
