CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(50) DEFAULT 'customer',
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE venues (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  address TEXT,
  total_rows INTEGER NOT NULL,
  total_cols INTEGER NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE seat_categories (
  id SERIAL PRIMARY KEY,
  venue_id INTEGER REFERENCES venues(id),
  name VARCHAR(100) NOT NULL,
  price DECIMAL(10,2) NOT NULL
);

CREATE TABLE events (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  type VARCHAR(50) NOT NULL,
  venue_id INTEGER REFERENCES venues(id),
  organiser_id INTEGER REFERENCES users(id),
  event_date TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE seats (
  id SERIAL PRIMARY KEY,
  venue_id INTEGER REFERENCES venues(id),
  row_num INTEGER NOT NULL,
  col_num INTEGER NOT NULL,
  category_id INTEGER REFERENCES seat_categories(id)
);

CREATE TABLE show_seats (
  id SERIAL PRIMARY KEY,
  event_id INTEGER REFERENCES events(id),
  seat_id INTEGER REFERENCES seats(id),
  status VARCHAR(50) DEFAULT 'available',
  held_by INTEGER REFERENCES users(id),
  held_until TIMESTAMP,
  UNIQUE(event_id, seat_id)
);

CREATE TABLE bookings (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  event_id INTEGER REFERENCES events(id),
  seat_id INTEGER REFERENCES seats(id),
  booking_ref VARCHAR(100) UNIQUE NOT NULL,
  status VARCHAR(50) DEFAULT 'confirmed',
  qr_code TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE waitlist (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  event_id INTEGER REFERENCES events(id),
  category_id INTEGER REFERENCES seat_categories(id),
  offer_token VARCHAR(255),
  offer_expires TIMESTAMP,
  status VARCHAR(50) DEFAULT 'waiting',
  created_at TIMESTAMP DEFAULT NOW()
);
