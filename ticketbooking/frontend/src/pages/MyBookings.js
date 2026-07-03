import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { bookingsAPI } from '../services/api';

const MyBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    try {
      const res = await bookingsAPI.getMyBookings();
      setBookings(res.data);
    } catch (err) { toast.error('Failed to load bookings'); }
    finally { setLoading(false); }
  };

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this booking?')) return;
    try {
      await bookingsAPI.cancel(id);
      toast.success('Booking cancelled');
      fetchBookings();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to cancel');
    }
  };

  if (loading) return <div style={{ textAlign: 'center', padding: '60px' }}>Loading...</div>;

  return (
    <div className="container" style={{ paddingTop: '30px' }}>
      <h1 className="page-title">🎫 My Bookings</h1>
      {bookings.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '60px' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>🎫</div>
          <p style={{ color: '#666' }}>No bookings yet</p>
        </div>
      ) : (
        bookings.map(b => (
          <div key={b.id} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                  <h3 style={{ fontSize: '20px', fontWeight: '700' }}>{b.event_title}</h3>
                  <span className={`badge ${b.status === 'confirmed' ? 'badge-success' : 'badge-danger'}`}>{b.status}</span>
                </div>
                <p style={{ color: '#666', marginBottom: '4px' }}>📍 {b.venue_name}</p>
                <p style={{ color: '#666', marginBottom: '4px' }}>📅 {new Date(b.event_date).toLocaleString()}</p>
                <p style={{ color: '#666', marginBottom: '4px' }}>💺 Row {String.fromCharCode(64 + b.row_num)}, Col {b.col_num} ({b.category}) - ₹{b.price}</p>
                <p style={{ color: '#999', fontSize: '12px' }}>Ref: {b.booking_ref}</p>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '12px' }}>
                {b.qr_code && (
                  <img src={b.qr_code} alt="QR Ticket" style={{ width: '100px', height: '100px', border: '2px solid #e5e7eb', borderRadius: '8px' }} />
                )}
                {b.status === 'confirmed' && (
                  <button className="btn btn-danger" onClick={() => handleCancel(b.id)} style={{ padding: '8px 16px' }}>Cancel</button>
                )}
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
};

export default MyBookings;
