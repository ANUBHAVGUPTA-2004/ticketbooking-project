const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const auth = require('../middleware/auth');

router.get('/', async (req, res) => {
  try {
    const { type, date } = req.query;
    let query = `SELECT e.*, v.name as venue_name, v.address, u.name as organiser_name 
                 FROM events e 
                 JOIN venues v ON e.venue_id = v.id 
                 JOIN users u ON e.organiser_id = u.id WHERE 1=1`;
    const params = [];
    if (type) { params.push(type); query += ` AND e.type = $${params.length}`; }
    if (date) { params.push(date); query += ` AND DATE(e.event_date) = $${params.length}`; }
    query += ' ORDER BY e.event_date ASC';
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

router.get('/organiser/my-events', auth(['organiser', 'admin']), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT e.*, v.name as venue_name,
       COUNT(b.id) as total_bookings,
       COALESCE(SUM(sc.price), 0) as total_revenue
       FROM events e 
       JOIN venues v ON e.venue_id = v.id
       LEFT JOIN bookings b ON e.id = b.event_id AND b.status = 'confirmed'
       LEFT JOIN seats s ON b.seat_id = s.id
       LEFT JOIN seat_categories sc ON s.category_id = sc.id
       WHERE e.organiser_id = $1
       GROUP BY e.id, v.name ORDER BY e.event_date DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT e.*, v.name as venue_name, v.address, v.total_rows, v.total_cols,
       u.name as organiser_name FROM events e 
       JOIN venues v ON e.venue_id = v.id 
       JOIN users u ON e.organiser_id = u.id WHERE e.id = $1`,
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Event not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

router.post('/', auth(['organiser', 'admin']), async (req, res) => {
  const { title, type, venue_id, event_date } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO events (title, type, venue_id, organiser_id, event_date) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [title, type, venue_id, req.user.id, event_date]
    );
    const event = result.rows[0];
    const seats = await pool.query('SELECT id FROM seats WHERE venue_id = $1', [venue_id]);
    for (const seat of seats.rows) {
      await pool.query(
        'INSERT INTO show_seats (event_id, seat_id, status) VALUES ($1, $2, $3)',
        [event.id, seat.id, 'available']
      );
    }
    res.status(201).json(event);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
