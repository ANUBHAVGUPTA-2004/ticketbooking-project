import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { eventsAPI, seatsAPI, bookingsAPI, waitlistAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

const SeatMap = ({ seats, selectedSeat, onSelect, userId }) => {
  if (!seats.length) return <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>No seats available</div>;

  const rows = [...new Set(seats.map(s => s.row_num))].sort((a, b) => a - b);
  const cols = [...new Set(seats.map(s => s.col_num))].sort((a, b) => a - b);

  const getSeatColor = (seat) => {
    if (seat.status === 'booked') return '#ef4444';
    if (seat.status === 'held') return '#f59e0b';
    if (selectedSeat?.seat_id === seat.seat_id) return '#6c63ff';
    if (seat.category === 'Premium') return '#a78bfa';
    return '#22c55e';
  };

  const canSelect = (seat) => {
    return seat.status === 'available';
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', marginBottom: '20px', flexWrap: 'wrap' }}>
        {[['#22c55e', 'Available (Standard)'], ['#a78bfa', 'Available (Premium)'], ['#6c63ff', 'Selected'], ['#f59e0b', 'Held'], ['#ef4444', 'Booked']].map(([color, label]) => (
          <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}>
            <div style={{ width: '16px', height: '16px', background: color, borderRadius: '3px' }} />
            {label}
          </div>
        ))}
      </div>
      <div style={{ background: '#1f2937', color: 'white', textAlign: 'center', padding: '8px', borderRadius: '8px 8px 0 0', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
        🎭 STAGE / SCREEN
      </div>
      <div style={{ overflowX: 'auto' }}>
        {rows.map(row => (
          <div key={row} style={{ display: 'flex', justifyContent: 'center', gap: '6px', marginBottom: '6px' }}>
            <div style={{ width: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', color: '#666', fontWeight: '600' }}>
              {String.fromCharCode(64 + row)}
            </div>
            {cols.map(col => {
              const seat = seats.find(s => s.row_num === row && s.col_num === col);
              if (!seat) return <div key={col} style={{ width: '32px', height: '32px' }} />;
              return (
                <div
                  key={col}
                  onClick={() => canSelect(seat) && onSelect(seat)}
                  style={{
                    width: '32px', height: '32px', background: getSeatColor(seat),
                    borderRadius: '4px 4px 0 0', cursor: canSelect(seat) ? 'pointer' : 'not-allowed',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '10px', color: 'white', fontWeight: '600',
                    border: selectedSeat?.seat_id === seat.seat_id ? '2px solid #1d1b4b' : '2px solid transparent',
                    transition: 'transform 0.1s',
                    transform: canSelect(seat) ? 'scale(1)' : 'scale(0.95)',
                  }}
                  title={`Row ${String.fromCharCode(64 + row)}, Col ${col} - ${seat.category} - ₹${seat.price} - ${seat.status}`}
                >
                  {col}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};

const EventDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [seats, setSeats] = useState([]);
  const [selectedSeat, setSelectedSeat] = useState(null);
  const [heldSeat, setHeldSeat] = useState(null);
  const [holdTimer, setHoldTimer] = useState(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);
  const [categories, setCategories] = useState([]);

  const fetchSeats = useCallback(async () => {
    try {
      const res = await seatsAPI.getByEvent(id);
      setSeats(res.data);
      const cats = [...new Set(res.data.map(s => s.category))];
      setCategories(cats);
    } catch (err) { console.error(err); }
  }, [id]);

  useEffect(() => {
    const fetchEvent = async () => {
      try {
        const res = await eventsAPI.getOne(id);
        setEvent(res.data);
      } catch (err) { toast.error('Event not found'); navigate('/events'); }
      finally { setLoading(false); }
    };
    fetchEvent();
    fetchSeats();
    const interval = setInterval(fetchSeats, 5000);
    return () => clearInterval(interval);
  }, [id, fetchSeats, navigate]);

  useEffect(() => {
    let timer;
    if (heldSeat && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft(t => {
          if (t <= 1) {
            setHeldSeat(null);
            setSelectedSeat(null);
            toast.error('Seat hold expired!');
            fetchSeats();
            return 0;
          }
          return t - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [heldSeat, fetchSeats]);

  const handleSeatSelect = async (seat) => {
    if (!user) { toast.error('Please login to book seats'); navigate('/login'); return; }
    if (user.role !== 'customer') { toast.error('Only customers can book seats'); return; }

    if (heldSeat) {
      await seatsAPI.release({ event_id: id, seat_id: heldSeat.seat_id });
      setHeldSeat(null);
      setTimeLeft(0);
    }

    setSelectedSeat(seat);
    try {
      await seatsAPI.hold({ event_id: parseInt(id), seat_id: seat.seat_id });
      setHeldSeat(seat);
      setTimeLeft(600);
      toast.success('Seat held for 10 minutes!');
      fetchSeats();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to hold seat');
      setSelectedSeat(null);
      fetchSeats();
    }
  };

  const handleBook = async () => {
    if (!heldSeat) { toast.error('Please select a seat first'); return; }
    setBooking(true);
    try {
      await bookingsAPI.create({ event_id: parseInt(id), seat_id: heldSeat.seat_id });
      toast.success('Booking confirmed! Check your email for QR code ticket!');
      setHeldSeat(null);
      setSelectedSeat(null);
      setTimeLeft(0);
      fetchSeats();
      navigate('/my-bookings');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Booking failed');
    } finally {
      setBooking(false);
    }
  };

  const handleJoinWaitlist = async (categoryName) => {
    if (!user) { navigate('/login'); return; }
    const seat = seats.find(s => s.category === categoryName);
    if (!seat) return;
    try {
      const res = await waitlistAPI.join({ event_id: parseInt(id), category_id: seat.category_id });
      toast.success(`Added to waitlist! Position: ${res.data.position}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to join waitlist');
    }
  };

  const formatTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  const isSoldOut = (cat) => seats.filter(s => s.category === cat && s.status === 'available').length === 0;

  if (loading) return <div style={{ textAlign: 'center', padding: '60px' }}>Loading...</div>;
  if (!event) return null;

  return (
    <div className="container" style={{ paddingTop: '30px' }}>
      <div className="card" style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <span className={`badge ${event.type === 'movie' ? 'badge-info' : 'badge-warning'}`} style={{ marginBottom: '8px' }}>
              {event.type === 'movie' ? '🎬 Movie' : '🎵 Concert'}
            </span>
            <h1 style={{ fontSize: '32px', fontWeight: '800', marginBottom: '8px' }}>{event.title}</h1>
            <p style={{ color: '#666' }}>📍 {event.venue_name} • {event.address}</p>
            <p style={{ color: '#666' }}>📅 {new Date(event.event_date).toLocaleString()}</p>
            <p style={{ color: '#666' }}>👤 Organised by {event.organiser_name}</p>
          </div>
          {heldSeat && (
            <div style={{ background: '#fef3c7', border: '2px solid #f59e0b', borderRadius: '8px', padding: '16px', textAlign: 'center' }}>
              <div style={{ fontSize: '24px', fontWeight: '700', color: '#d97706' }}>{formatTime(timeLeft)}</div>
              <div style={{ fontSize: '12px', color: '#92400e' }}>Hold expires</div>
              <div style={{ fontSize: '13px', color: '#92400e', marginTop: '4px' }}>
                Row {String.fromCharCode(64 + heldSeat.row_num)}, Col {heldSeat.col_num}
              </div>
              <div style={{ fontSize: '13px', color: '#92400e' }}>₹{heldSeat.price}</div>
            </div>
          )}
        </div>
      </div>

      <div className="card" style={{ marginBottom: '24px' }}>
        <h2 style={{ marginBottom: '8px' }}>Category Pricing</h2>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          {categories.map(cat => {
            const catSeats = seats.filter(s => s.category === cat);
            const available = catSeats.filter(s => s.status === 'available').length;
            const price = catSeats[0]?.price;
            const soldOut = available === 0;
            return (
              <div key={cat} style={{ background: '#f8fafc', border: '2px solid #e2e8f0', borderRadius: '8px', padding: '12px 20px', textAlign: 'center', minWidth: '120px' }}>
                <div style={{ fontWeight: '700', fontSize: '16px' }}>{cat}</div>
                <div style={{ color: '#6c63ff', fontWeight: '700', fontSize: '18px' }}>₹{price}</div>
                <div style={{ fontSize: '12px', color: soldOut ? '#ef4444' : '#22c55e' }}>
                  {soldOut ? 'Sold Out' : `${available} available`}
                </div>
                {soldOut && user?.role === 'customer' && (
                  <button className="btn btn-outline" style={{ marginTop: '8px', padding: '4px 10px', fontSize: '12px' }} onClick={() => handleJoinWaitlist(cat)}>
                    Join Waitlist
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="card" style={{ marginBottom: '24px' }}>
        <h2 style={{ marginBottom: '20px' }}>Select Your Seat</h2>
        <SeatMap seats={seats} selectedSeat={selectedSeat} onSelect={handleSeatSelect} userId={user?.id} />
      </div>

      {heldSeat && (
        <div className="card" style={{ background: '#f0fdf4', border: '2px solid #22c55e' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3>Selected: Row {String.fromCharCode(64 + heldSeat.row_num)}, Col {heldSeat.col_num}</h3>
              <p style={{ color: '#666' }}>{heldSeat.category} • ₹{heldSeat.price}</p>
            </div>
            <button className="btn btn-success" style={{ fontSize: '16px', padding: '12px 24px' }} onClick={handleBook} disabled={booking}>
              {booking ? 'Booking...' : `Confirm Booking - ₹${heldSeat.price}`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default EventDetail;
