# 🎫 TicketBooking System

A full-stack ticket booking platform for movies and concerts with real-time seat maps, seat hold TTL, waitlist management, and QR code email tickets.

## 🚀 Live Demo
- Frontend: [Your Vercel URL]
- Backend: [Your Render URL]

## 🛠️ Tech Stack
- **Backend:** Node.js, Express.js
- **Frontend:** React.js
- **Database:** PostgreSQL
- **Email:** Nodemailer (Gmail)
- **QR Code:** qrcode npm package
- **Auth:** JWT (JSON Web Tokens)

## ⚙️ Setup Guide

### Prerequisites
- Node.js v16+
- PostgreSQL 14+
- Gmail account (for email)

### 1. Clone Repository
```bash
git clone https://github.com/yourusername/ticketbooking.git
cd ticketbooking
```

### 2. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your credentials
npm start
```

### 3. Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env
# Edit .env: REACT_APP_API_URL=http://localhost:5000/api
npm start
```

### 4. Database Setup
```sql
-- Connect to PostgreSQL
psql -U postgres
CREATE DATABASE ticketbooking;
\c ticketbooking
-- Run the schema (schema.sql)
```

## 📁 .env.example

### Backend
```
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=ticketbooking
DB_USER=postgres
DB_PASSWORD=yourpassword
JWT_SECRET=your_secret_key
EMAIL_USER=your_gmail@gmail.com
EMAIL_PASS=your_gmail_app_password
CLIENT_URL=http://localhost:3000
```

### Frontend
```
REACT_APP_API_URL=http://localhost:5000/api
```

## 📊 DB Schema

| Table | Description |
|-------|-------------|
| users | Stores customer, organiser, admin accounts |
| venues | Venue with seat layout config |
| seat_categories | Premium/Standard categories with pricing |
| seats | Individual seats per venue |
| events | Movie/Concert listings |
| show_seats | Per-show seat status (available/held/booked) |
| bookings | Confirmed bookings with QR codes |
| waitlist | Waitlist queue per event/category |

## 🔐 API Docs

### Auth
- `POST /api/auth/register` - Register user
- `POST /api/auth/login` - Login user

### Events
- `GET /api/events` - Get all events (filter: ?type=movie&date=2024-01-01)
- `GET /api/events/:id` - Get single event
- `POST /api/events` - Create event (organiser)
- `GET /api/events/organiser/my-events` - Organiser dashboard

### Seats
- `GET /api/seats/event/:eventId` - Get seat map
- `POST /api/seats/hold` - Hold a seat (10 min TTL)
- `POST /api/seats/release` - Release held seat

### Bookings
- `POST /api/bookings` - Create booking
- `GET /api/bookings/my-bookings` - Get my bookings
- `PUT /api/bookings/:id/cancel` - Cancel booking
- `POST /api/bookings/complete-waitlist/:token` - Complete waitlist booking

### Waitlist
- `POST /api/waitlist/join` - Join waitlist
- `GET /api/waitlist/my-waitlist` - Get my waitlist

### Admin
- `POST /api/admin/venues` - Create venue
- `GET /api/admin/venues` - Get all venues
- `GET /api/admin/users` - Get all users
- `GET /api/admin/bookings` - Get all bookings

## 🔄 Seat Hold & Waitlist Logic

### Seat Hold Flow
1. Customer selects seat → POST /api/seats/hold
2. System locks row with `FOR UPDATE` (concurrency protection)
3. Seat status set to 'held', held_by = user_id, held_until = NOW() + 10 min
4. Cron job runs every minute to auto-release expired holds
5. If customer completes booking → status = 'booked'
6. If customer abandons → cron releases after 10 min

### Waitlist Flow
1. Event sold out → Customer joins waitlist for category
2. Booking cancelled → System finds next waitlist entry
3. Seat offered to waitlist user (30 min window)
4. Email sent with time-limited booking link
5. If not completed in 30 min → next person in queue gets offer
