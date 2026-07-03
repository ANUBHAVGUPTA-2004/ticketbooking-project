# System Design Write-up — TicketBooking Platform

## Overview
TicketBooking is a full-stack ticket booking platform designed to handle high-demand events with real-time seat management, concurrency protection, and automated waitlist assignment.

---

## 1. Seat Hold & TTL Mechanism

When a customer selects a seat, the system places a temporary hold with a configurable Time-To-Live (TTL) of 10 minutes. This prevents the seat from being purchased by another user while the current user is in the checkout flow.

**Implementation:**
- The `show_seats` table contains a `status` column (`available`, `held`, `booked`), a `held_by` (user ID), and a `held_until` (timestamp) column.
- When a seat is held, the system sets `status = 'held'`, `held_by = user_id`, and `held_until = NOW() + 10 minutes`.
- A Node.js cron job (using `node-cron`) runs every minute and executes:
  ```sql
  UPDATE show_seats SET status = 'available', held_by = NULL, held_until = NULL
  WHERE status = 'held' AND held_until < NOW()
  ```
- This auto-releases expired holds and makes seats available again for other customers.
- The frontend also maintains a local countdown timer (10:00 → 0:00) and calls `/api/seats/release` if the user navigates away, ensuring real-time UI updates.
- The seat map auto-refreshes every 5 seconds via polling, keeping all users' views up to date.

---

## 2. Concurrency Prevention

The most critical requirement is preventing two customers from booking the same seat simultaneously. This is solved using **PostgreSQL row-level locking**.

**Implementation:**
- All seat hold and booking operations use database transactions with `FOR UPDATE` row locks:
  ```sql
  BEGIN;
  SELECT * FROM show_seats WHERE event_id = $1 AND seat_id = $2 FOR UPDATE;
  -- Check status, then update
  COMMIT;
  ```
- `FOR UPDATE` acquires an exclusive lock on the row, causing any concurrent transaction attempting to lock the same row to wait until the first transaction commits or rolls back.
- This guarantees that if two customers simultaneously try to hold the same seat, only one will succeed. The second transaction will see the updated `status = 'held'` after the lock is released and return a 400 error.
- Database-level locking is used instead of application-level locks to ensure correctness even across multiple server instances.

---

## 3. Waitlist Auto-Assignment Flow

When an event category sells out, customers can join a waitlist. When a booking is cancelled, the system automatically offers the seat to the next person in the queue.

**Implementation:**
1. Customer joins waitlist → entry created with `status = 'waiting'` and `created_at` timestamp (FIFO ordering).
2. When a booking is cancelled:
   - Seat status is reset to `available`.
   - System queries: `SELECT * FROM waitlist WHERE event_id = $1 AND category_id = $2 AND status = 'waiting' ORDER BY created_at ASC LIMIT 1`
   - The next person in queue is identified.
3. The seat is immediately set to `held` for the waitlisted user (`held_by = waitlist_user_id`, `held_until = NOW() + 30 minutes`).
4. Waitlist entry status is updated to `offered` with `offer_token` (UUID) and `offer_expires` timestamp.
5. An email is sent to the waitlisted user with a time-limited link: `/complete-booking/{offer_token}`.
6. If the user completes the booking within 30 minutes → booking confirmed, waitlist entry marked `completed`.
7. If the user does not complete within 30 minutes → the cron job auto-releases the held seat, and the next cancellation will trigger the offer to the next person in queue.

This ensures fair, first-come-first-served seat allocation for waitlisted customers.

---

## 4. Time-Limited Offer Handling

The waitlist offer is time-limited to prevent indefinite seat blocking.

**Implementation:**
- The `offer_expires` timestamp is stored in the `waitlist` table.
- When a user clicks the booking link, the backend validates: `offer_expires > NOW()` before processing.
- The seat's `held_until` is set to the same expiry time, so the auto-release cron job handles cleanup automatically.
- If the offer expires before booking, the seat is released by the cron job, and the next person on the waitlist will be offered the seat on the next cancellation event.

---

## 5. Seat Map Data Model & Real-Time Updates

**Data Model:**
- `venues` stores layout config (`total_rows`, `total_cols`).
- `seats` stores each physical seat (`row_num`, `col_num`, `category_id`).
- `show_seats` is a per-show snapshot of seat statuses, created when an event is created.
- This separation allows the same venue to host multiple events without data conflicts.

**Real-Time Updates:**
- The frontend polls `/api/seats/event/:id` every 5 seconds to refresh the seat map.
- Seat status changes (hold, release, book) are reflected within 5 seconds to all users.
- The visual seat map renders a grid where color indicates status: green (available), yellow (held), red (booked), purple (selected).

---

## 6. QR Code Generation & Email Delivery

- On successful booking, a unique `booking_ref` (UUID v4) is generated.
- `qrcode` npm package converts the booking reference to a base64 PNG data URL.
- The QR code is stored in the `bookings.qr_code` column and also displayed in the My Bookings page.
- `nodemailer` with Gmail SMTP sends an HTML email containing event details and the QR code image embedded directly in the email body.
- Email sending is non-blocking (try-catch inside transaction commit) so email failures don't affect booking confirmation.

---

**Word Count: ~680 words**
