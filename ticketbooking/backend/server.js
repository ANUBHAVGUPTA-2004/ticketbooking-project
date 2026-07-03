const express = require('express');
const cors = require('cors');
const cron = require('node-cron');
const pool = require('./src/config/db');
require('dotenv').config();

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:3000' }));
app.use(express.json());

// Routes
app.use('/api/auth', require('./src/routes/auth'));
app.use('/api/events', require('./src/routes/events'));
app.use('/api/seats', require('./src/routes/seats'));
app.use('/api/bookings', require('./src/routes/bookings'));
app.use('/api/waitlist', require('./src/routes/waitlist'));
app.use('/api/admin', require('./src/routes/admin'));

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'OK' }));

// Cron job: Auto-release expired held seats every minute
cron.schedule('* * * * *', async () => {
  try {
    const result = await pool.query(
      `UPDATE show_seats SET status = 'available', held_by = NULL, held_until = NULL
       WHERE status = 'held' AND held_until < NOW()
       RETURNING event_id, seat_id`
    );
    if (result.rows.length > 0) {
      console.log(`Auto-released ${result.rows.length} expired held seats`);
    }
  } catch (err) {
    console.error('Cron job error:', err.message);
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
