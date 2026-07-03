const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const auth = require('../middleware/auth');

router.post('/join', auth(['customer']), async (req, res) => {
  const { event_id, category_id } = req.body;
  try {
    const existing = await pool.query(
      `SELECT * FROM waitlist WHERE user_id = $1 AND event_id = $2 AND category_id = $3 AND status = 'waiting'`,
      [req.user.id, event_id, category_id]
    );
    if (existing.rows.length > 0) {
      return res.status(400).json({ message: 'You are already on the waitlist for this category' });
    }
    const result = await pool.query(
      'INSERT INTO waitlist (user_id, event_id, category_id, status) VALUES ($1, $2, $3, $4) RETURNING *',
      [req.user.id, event_id, category_id, 'waiting']
    );
    const position = await pool.query(
      `SELECT COUNT(*) as position FROM waitlist WHERE event_id = $1 AND category_id = $2 AND status = 'waiting' AND created_at <= $3`,
      [event_id, category_id, result.rows[0].created_at]
    );
    res.status(201).json({ message: 'Added to waitlist', position: position.rows[0].position });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

router.get('/my-waitlist', auth(['customer']), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT w.*, e.title as event_title, e.event_date, sc.name as category_name
       FROM waitlist w
       JOIN events e ON w.event_id = e.id
       JOIN seat_categories sc ON w.category_id = sc.id
       WHERE w.user_id = $1 ORDER BY w.created_at DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

router.get('/position/:eventId/:categoryId', auth(['customer']), async (req, res) => {
  try {
    const myEntry = await pool.query(
      `SELECT * FROM waitlist WHERE user_id = $1 AND event_id = $2 AND category_id = $3 AND status = 'waiting'`,
      [req.user.id, req.params.eventId, req.params.categoryId]
    );
    if (myEntry.rows.length === 0) return res.status(404).json({ message: 'Not on waitlist' });
    const position = await pool.query(
      `SELECT COUNT(*) as position FROM waitlist WHERE event_id = $1 AND category_id = $2 AND status = 'waiting' AND created_at <= $3`,
      [req.params.eventId, req.params.categoryId, myEntry.rows[0].created_at]
    );
    res.json({ position: position.rows[0].position });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
