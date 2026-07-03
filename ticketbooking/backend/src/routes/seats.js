const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const auth = require('../middleware/auth');

router.get('/event/:eventId', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT ss.id as show_seat_id, ss.status, ss.held_until,
       s.id as seat_id, s.row_num, s.col_num,
       sc.name as category, sc.price, sc.id as category_id
       FROM show_seats ss
       JOIN seats s ON ss.seat_id = s.id
       JOIN seat_categories sc ON s.category_id = sc.id
       WHERE ss.event_id = $1 ORDER BY s.row_num, s.col_num`,
      [req.params.eventId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

router.post('/hold', auth(['customer']), async (req, res) => {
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
      return res.status(400).json({ message: 'Seat is already booked' });
    }
    if (seat.status === 'held' && seat.held_until > new Date()) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Seat is already held by someone else' });
    }
    const heldUntil = new Date(Date.now() + 10 * 60 * 1000);
    await client.query(
      'UPDATE show_seats SET status = $1, held_by = $2, held_until = $3 WHERE event_id = $4 AND seat_id = $5',
      ['held', req.user.id, heldUntil, event_id, seat_id]
    );
    await client.query('COMMIT');
    res.json({ message: 'Seat held successfully', held_until: heldUntil });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ message: 'Server error', error: err.message });
  } finally {
    client.release();
  }
});

router.post('/release', auth(['customer']), async (req, res) => {
  const { event_id, seat_id } = req.body;
  try {
    await pool.query(
      `UPDATE show_seats SET status = 'available', held_by = NULL, held_until = NULL 
       WHERE event_id = $1 AND seat_id = $2 AND held_by = $3`,
      [event_id, seat_id, req.user.id]
    );
    res.json({ message: 'Seat released successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
