const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const auth = require('../middleware/auth');

// Create venue
router.post('/venues', auth(['admin']), async (req, res) => {
  const { name, address, total_rows, total_cols, categories } = req.body;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const venue = await client.query(
      'INSERT INTO venues (name, address, total_rows, total_cols) VALUES ($1, $2, $3, $4) RETURNING *',
      [name, address, total_rows, total_cols]
    );
    const venueId = venue.rows[0].id;
    const categoryIds = {};
    for (const cat of categories) {
      const catResult = await client.query(
        'INSERT INTO seat_categories (venue_id, name, price) VALUES ($1, $2, $3) RETURNING *',
        [venueId, cat.name, cat.price]
      );
      categoryIds[cat.name] = catResult.rows[0].id;
    }
    // Create seats
    const rowsPerCategory = Math.floor(total_rows / categories.length);
    let currentRow = 1;
    for (let ci = 0; ci < categories.length; ci++) {
      const endRow = ci === categories.length - 1 ? total_rows : currentRow + rowsPerCategory - 1;
      const catId = categoryIds[categories[ci].name];
      for (let r = currentRow; r <= endRow; r++) {
        for (let c = 1; c <= total_cols; c++) {
          await client.query(
            'INSERT INTO seats (venue_id, row_num, col_num, category_id) VALUES ($1, $2, $3, $4)',
            [venueId, r, c, catId]
          );
        }
      }
      currentRow = endRow + 1;
    }
    await client.query('COMMIT');
    res.status(201).json({ message: 'Venue created successfully', venue: venue.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ message: 'Server error', error: err.message });
  } finally {
    client.release();
  }
});

// Get all venues
router.get('/venues', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT v.*, json_agg(json_build_object('id', sc.id, 'name', sc.name, 'price', sc.price)) as categories
       FROM venues v LEFT JOIN seat_categories sc ON v.id = sc.venue_id
       GROUP BY v.id ORDER BY v.created_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get all users
router.get('/users', auth(['admin']), async (req, res) => {
  try {
    const result = await pool.query('SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get all bookings
router.get('/bookings', auth(['admin']), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT b.*, u.name as user_name, u.email as user_email,
       e.title as event_title, v.name as venue_name,
       s.row_num, s.col_num, sc.name as category, sc.price
       FROM bookings b
       JOIN users u ON b.user_id = u.id
       JOIN events e ON b.event_id = e.id
       JOIN venues v ON e.venue_id = v.id
       JOIN seats s ON b.seat_id = s.id
       JOIN seat_categories sc ON s.category_id = sc.id
       ORDER BY b.created_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
