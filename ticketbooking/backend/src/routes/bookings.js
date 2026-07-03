const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const auth = require('../middleware/auth');
const QRCode = require('qrcode');
const nodemailer = require('nodemailer');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

const getTransporter = () => nodemailer.createTransport({
  service: 'gmail',
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
});

router.post('/', auth(['customer']), async (req, res) => {
  const { event_id, seat_id } = req.body;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const seatCheck = await client.query(
      'SELECT * FROM show_seats WHERE event_id = $1 AND seat_id = $2 FOR UPDATE',
      [event_id, seat_id]
    );
    if (seatCheck.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Seat not found' });
    }
    const seat = seatCheck.rows[0];
    if (seat.status === 'booked') {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Seat already booked' });
    }
    if (seat.status !== 'held' || seat.held_by !== req.user.id) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Please hold the seat first' });
    }
    if (new Date(seat.held_until) < new Date()) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Seat hold expired. Please select again.' });
    }
    const bookingRef = uuidv4();
    const qrData = await QRCode.toDataURL(bookingRef);
    const booking = await client.query(
      'INSERT INTO bookings (user_id, event_id, seat_id, booking_ref, status, qr_code) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
      [req.user.id, event_id, seat_id, bookingRef, 'confirmed', qrData]
    );
    await client.query(
      'UPDATE show_seats SET status = $1, held_by = NULL, held_until = NULL WHERE event_id = $2 AND seat_id = $3',
      ['booked', event_id, seat_id]
    );
    await client.query('COMMIT');

    // Send email
    try {
      const user = await pool.query('SELECT * FROM users WHERE id = $1', [req.user.id]);
      const event = await pool.query(`SELECT e.*, v.name as venue_name FROM events e JOIN venues v ON e.venue_id = v.id WHERE e.id = $1`, [event_id]);
      const seatInfo = await pool.query(`SELECT s.*, sc.name as category FROM seats s JOIN seat_categories sc ON s.category_id = sc.id WHERE s.id = $1`, [seat_id]);
      await getTransporter().sendMail({
        from: process.env.EMAIL_USER,
        to: user.rows[0].email,
        subject: `Booking Confirmed - ${event.rows[0].title}`,
        html: `
          <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto">
            <h2 style="color:#4CAF50">Booking Confirmed!</h2>
            <p><strong>Event:</strong> ${event.rows[0].title}</p>
            <p><strong>Venue:</strong> ${event.rows[0].venue_name}</p>
            <p><strong>Date:</strong> ${new Date(event.rows[0].event_date).toLocaleString()}</p>
            <p><strong>Seat:</strong> Row ${seatInfo.rows[0].row_num}, Col ${seatInfo.rows[0].col_num} (${seatInfo.rows[0].category})</p>
            <p><strong>Booking Reference:</strong> ${bookingRef}</p>
            <h3>Your QR Code Ticket:</h3>
            <img src="${qrData}" alt="QR Code Ticket" style="width:200px;height:200px"/>
            <p style="color:#666;font-size:12px">Please show this QR code at the venue entrance.</p>
          </div>
        `,
      });
    } catch (emailErr) {
      console.error('Email error:', emailErr.message);
    }

    res.status(201).json({ message: 'Booking confirmed!', booking: booking.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ message: 'Server error', error: err.message });
  } finally {
    client.release();
  }
});

router.get('/my-bookings', auth(['customer']), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT b.*, e.title as event_title, e.event_date,
       v.name as venue_name, s.row_num, s.col_num,
       sc.name as category, sc.price
       FROM bookings b
       JOIN events e ON b.event_id = e.id
       JOIN venues v ON e.venue_id = v.id
       JOIN seats s ON b.seat_id = s.id
       JOIN seat_categories sc ON s.category_id = sc.id
       WHERE b.user_id = $1 ORDER BY b.created_at DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

router.put('/:id/cancel', auth(['customer']), async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const booking = await client.query(
      'SELECT * FROM bookings WHERE id = $1 AND user_id = $2 FOR UPDATE',
      [req.params.id, req.user.id]
    );
    if (booking.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Booking not found' });
    }
    const b = booking.rows[0];
    if (b.status === 'cancelled') {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Booking already cancelled' });
    }
    await client.query('UPDATE bookings SET status = $1 WHERE id = $2', ['cancelled', b.id]);
    await client.query(
      `UPDATE show_seats SET status = 'available', held_by = NULL, held_until = NULL WHERE event_id = $1 AND seat_id = $2`,
      [b.event_id, b.seat_id]
    );
    const seatCategory = await client.query('SELECT category_id FROM seats WHERE id = $1', [b.seat_id]);
    const categoryId = seatCategory.rows[0].category_id;
    const nextWaiting = await client.query(
      `SELECT * FROM waitlist WHERE event_id = $1 AND category_id = $2 AND status = 'waiting' ORDER BY created_at ASC LIMIT 1`,
      [b.event_id, categoryId]
    );
    if (nextWaiting.rows.length > 0) {
      const waitlistEntry = nextWaiting.rows[0];
      const offerToken = uuidv4();
      const offerExpires = new Date(Date.now() + 30 * 60 * 1000);
      await client.query(
        `UPDATE waitlist SET status = 'offered', offer_token = $1, offer_expires = $2 WHERE id = $3`,
        [offerToken, offerExpires, waitlistEntry.id]
      );
      await client.query(
        `UPDATE show_seats SET status = 'held', held_by = $1, held_until = $2 WHERE event_id = $3 AND seat_id = $4`,
        [waitlistEntry.user_id, offerExpires, b.event_id, b.seat_id]
      );
      try {
        const waitlistUser = await pool.query('SELECT * FROM users WHERE id = $1', [waitlistEntry.user_id]);
        const event = await pool.query('SELECT * FROM events WHERE id = $1', [b.event_id]);
        await getTransporter().sendMail({
          from: process.env.EMAIL_USER,
          to: waitlistUser.rows[0].email,
          subject: `Seat Available - ${event.rows[0].title}`,
          html: `
            <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto">
              <h2 style="color:#FF9800">A Seat is Available!</h2>
              <p>Good news! A seat has become available for <strong>${event.rows[0].title}</strong></p>
              <p>Click the link below to complete your booking (valid for 30 minutes):</p>
              <a href="${process.env.CLIENT_URL}/complete-booking/${offerToken}" 
                 style="background:#4CAF50;color:white;padding:10px 20px;text-decoration:none;border-radius:5px">
                Complete Booking
              </a>
              <p style="color:#666;font-size:12px">This offer expires in 30 minutes.</p>
            </div>
          `,
        });
      } catch (emailErr) {
        console.error('Waitlist email error:', emailErr.message);
      }
    }
    await client.query('COMMIT');
    res.json({ message: 'Booking cancelled successfully' });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ message: 'Server error', error: err.message });
  } finally {
    client.release();
  }
});

// Complete booking from waitlist offer
router.post('/complete-waitlist/:token', auth(['customer']), async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const waitlist = await client.query(
      `SELECT * FROM waitlist WHERE offer_token = $1 AND status = 'offered' AND offer_expires > NOW() FOR UPDATE`,
      [req.params.token]
    );
    if (waitlist.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Offer expired or invalid' });
    }
    const w = waitlist.rows[0];
    const showSeat = await client.query(
      `SELECT * FROM show_seats WHERE event_id = $1 AND held_by = $2 AND status = 'held' FOR UPDATE`,
      [w.event_id, w.user_id]
    );
    if (showSeat.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Seat no longer available' });
    }
    const ss = showSeat.rows[0];
    const bookingRef = uuidv4();
    const qrData = await QRCode.toDataURL(bookingRef);
    const booking = await client.query(
      'INSERT INTO bookings (user_id, event_id, seat_id, booking_ref, status, qr_code) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
      [w.user_id, w.event_id, ss.seat_id, bookingRef, 'confirmed', qrData]
    );
    await client.query(
      'UPDATE show_seats SET status = $1, held_by = NULL, held_until = NULL WHERE id = $2',
      ['booked', ss.id]
    );
    await client.query('UPDATE waitlist SET status = $1 WHERE id = $2', ['completed', w.id]);
    await client.query('COMMIT');
    res.status(201).json({ message: 'Booking confirmed!', booking: booking.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ message: 'Server error', error: err.message });
  } finally {
    client.release();
  }
});

module.exports = router;
