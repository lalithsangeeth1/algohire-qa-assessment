-- Fixed assessment clock: TIMESTAMP '2026-03-01 00:00:00'.

-- Q1. Every room, confirmed booking count, and total booked value.
SELECT r.id, r.room_number, r.room_type, COUNT(b.id) AS confirmed_booking_count,
       COALESCE(SUM(b.totalprice), 0) AS total_booked_value
FROM rooms r LEFT JOIN bookings b
  ON b.room_id = r.id AND LOWER(b.status) = 'confirmed'
GROUP BY r.id, r.room_number, r.room_type ORDER BY r.id;

-- Q2. Guests with more than one booking.
SELECT g.id, g.firstname, g.lastname, COUNT(b.id) AS booking_count,
       ARRAY_AGG(b.id ORDER BY b.id) AS booking_ids
FROM guests g JOIN bookings b ON b.guest_id = g.id
GROUP BY g.id, g.firstname, g.lastname
HAVING COUNT(b.id) > 1 ORDER BY g.id;

-- Q3. Rooms free for the whole [2026-03-12, 2026-03-14) stay.
SELECT r.id, r.room_number, r.room_type FROM rooms r
WHERE NOT EXISTS (
  SELECT 1 FROM bookings b
  WHERE b.room_id = r.id AND LOWER(b.status) = 'confirmed'
    AND b.checkin < DATE '2026-03-14' AND b.checkout > DATE '2026-03-12'
) ORDER BY r.id;

-- Q4. Confirmed nights intersecting March 2026. Invalid stays count as zero.
SELECT r.id, r.room_number,
       COALESCE(SUM(CASE WHEN b.id IS NULL THEN 0 ELSE GREATEST(0,
         LEAST(b.checkout, DATE '2026-04-01') -
         GREATEST(b.checkin, DATE '2026-03-01')) END), 0) AS march_nights
FROM rooms r LEFT JOIN bookings b
  ON b.room_id = r.id AND LOWER(b.status) = 'confirmed'
  AND b.checkin < DATE '2026-04-01' AND b.checkout > DATE '2026-03-01'
GROUP BY r.id, r.room_number ORDER BY r.id;

-- A1. Overlapping confirmed bookings. Half-open intervals allow same-day turnover.
SELECT a.room_id, a.id AS booking_a, b.id AS booking_b,
       a.checkin AS a_checkin, a.checkout AS a_checkout,
       b.checkin AS b_checkin, b.checkout AS b_checkout
FROM bookings a JOIN bookings b ON a.room_id = b.room_id AND a.id < b.id
WHERE LOWER(a.status) = 'confirmed' AND LOWER(b.status) = 'confirmed'
  AND a.checkin < b.checkout AND b.checkin < a.checkout
ORDER BY a.room_id, a.id, b.id;

-- A2. Zero-night and inverted stays.
SELECT id, room_id, guest_id, checkin, checkout, checkout - checkin AS nights
FROM bookings WHERE checkout <= checkin ORDER BY id;

-- A3. Duplicate room numbers.
SELECT room_number, COUNT(*) AS duplicate_count,
       ARRAY_AGG(id ORDER BY id) AS room_ids
FROM rooms GROUP BY room_number HAVING COUNT(*) > 1;

-- A4. Duplicate guests after email normalization.
SELECT LOWER(email) AS normalized_email, COUNT(*) AS duplicate_count,
       ARRAY_AGG(id ORDER BY id) AS guest_ids
FROM guests GROUP BY LOWER(email) HAVING COUNT(*) > 1;

-- A5. Case-inconsistent booking statuses.
SELECT LOWER(status) AS normalized_status,
       ARRAY_AGG(DISTINCT status ORDER BY status) AS stored_variants,
       COUNT(*) AS row_count
FROM bookings GROUP BY LOWER(status) HAVING COUNT(DISTINCT status) > 1;

-- A6. Booking references with no matching room or guest.
SELECT b.id, b.room_id, b.guest_id,
       (r.id IS NULL) AS missing_room, (g.id IS NULL) AS missing_guest
FROM bookings b LEFT JOIN rooms r ON r.id = b.room_id
LEFT JOIN guests g ON g.id = b.guest_id
WHERE r.id IS NULL OR g.id IS NULL ORDER BY b.id;

-- A7. Message references with no matching guest.
SELECT m.id, m.guest_id, m.subject
FROM messages m LEFT JOIN guests g ON g.id = m.guest_id
WHERE g.id IS NULL ORDER BY m.id;

-- A8. Missing or malformed guest contacts.
SELECT id, email, phone,
       CASE WHEN email IS NULL OR email !~ '^[^@ ]+@[^@ ]+\.[^@ ]+$' THEN 'invalid email' END AS email_issue,
       CASE WHEN phone IS NULL OR BTRIM(phone) = '' THEN 'missing phone' END AS phone_issue
FROM guests
WHERE email IS NULL OR email !~ '^[^@ ]+@[^@ ]+\.[^@ ]+$'
   OR phone IS NULL OR BTRIM(phone) = '' ORDER BY id;

-- A9. Missing or non-positive room prices.
SELECT id, room_number, room_type, price_per_night
FROM rooms WHERE price_per_night IS NULL OR price_per_night <= 0 ORDER BY id;

-- A10. Booking total differs from room rate multiplied by valid nights.
SELECT b.id, b.room_id, b.totalprice, (b.checkout - b.checkin) AS nights,
       r.price_per_night, (b.checkout - b.checkin) * r.price_per_night AS expected_total,
       b.totalprice - ((b.checkout - b.checkin) * r.price_per_night) AS difference
FROM bookings b JOIN rooms r ON r.id = b.room_id
WHERE b.checkout > b.checkin AND r.price_per_night > 0
  AND b.totalprice <> (b.checkout - b.checkin) * r.price_per_night ORDER BY b.id;

-- A11. Exact duplicate payment events.
SELECT booking_id, amount, kind, status, paid_at, COUNT(*) AS duplicate_count,
       ARRAY_AGG(id ORDER BY id) AS payment_ids
FROM payments GROUP BY booking_id, amount, kind, status, paid_at HAVING COUNT(*) > 1;

-- A12. Captured charge total differs from booking total.
SELECT b.id, b.totalprice,
       COALESCE(SUM(p.amount) FILTER (WHERE LOWER(p.kind) = 'charge' AND LOWER(p.status) = 'captured'), 0) AS captured_amount,
       COALESCE(SUM(p.amount) FILTER (WHERE LOWER(p.kind) = 'charge' AND LOWER(p.status) = 'captured'), 0) - b.totalprice AS difference
FROM bookings b LEFT JOIN payments p ON p.booking_id = b.id
GROUP BY b.id, b.totalprice
HAVING COALESCE(SUM(p.amount) FILTER (WHERE LOWER(p.kind) = 'charge' AND LOWER(p.status) = 'captured'), 0) <> b.totalprice
ORDER BY b.id;

-- A13. Payment references with no matching booking.
SELECT p.id, p.booking_id, p.amount, p.status
FROM payments p LEFT JOIN bookings b ON b.id = p.booking_id
WHERE b.id IS NULL ORDER BY p.id;

-- A14. Deposit marked paid without a captured charge.
SELECT b.id, b.depositpaid,
       COUNT(p.id) FILTER (WHERE LOWER(p.status) = 'captured') AS captured_payments
FROM bookings b LEFT JOIN payments p ON p.booking_id = b.id
WHERE b.depositpaid = TRUE GROUP BY b.id, b.depositpaid
HAVING COUNT(p.id) FILTER (WHERE LOWER(p.status) = 'captured') = 0 ORDER BY b.id;

-- A15. Cancelled booking has a captured charge and no captured refund.
SELECT b.id,
       COALESCE(SUM(p.amount) FILTER (WHERE LOWER(p.kind) = 'charge' AND LOWER(p.status) = 'captured'), 0) AS charges,
       COALESCE(SUM(p.amount) FILTER (WHERE LOWER(p.kind) = 'refund' AND LOWER(p.status) = 'captured'), 0) AS refunds
FROM bookings b LEFT JOIN payments p ON p.booking_id = b.id
WHERE LOWER(b.status) = 'cancelled' GROUP BY b.id
HAVING COALESCE(SUM(p.amount) FILTER (WHERE LOWER(p.kind) = 'charge' AND LOWER(p.status) = 'captured'), 0) >
       COALESCE(SUM(p.amount) FILTER (WHERE LOWER(p.kind) = 'refund' AND LOWER(p.status) = 'captured'), 0);

-- A16. Impossible or suspicious timestamps against fixed assessment clock.
SELECT 'booking_created_after_checkout' AS issue, b.id AS record_id,
       b.created_at AS event_time, b.checkout::timestamp AS reference_time
FROM bookings b WHERE b.created_at > b.checkout::timestamp
UNION ALL
SELECT 'payment_before_booking_creation', p.id, p.paid_at, b.created_at
FROM payments p JOIN bookings b ON b.id = p.booking_id WHERE p.paid_at < b.created_at
UNION ALL
SELECT 'future_created_or_paid_at', b.id, b.created_at, TIMESTAMP '2026-03-01 00:00:00'
FROM bookings b WHERE b.created_at > TIMESTAMP '2026-03-01 00:00:00'
UNION ALL
SELECT 'future_created_or_paid_at', p.id, p.paid_at, TIMESTAMP '2026-03-01 00:00:00'
FROM payments p WHERE p.paid_at > TIMESTAMP '2026-03-01 00:00:00'
ORDER BY issue, record_id;
