import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { bookingsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

const CompleteBooking = () => {
  const { token } = useParams();
  const { user } = useNavigate();
  const navigate = useNavigate();
  const { user: authUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const handleComplete = async () => {
    if (!authUser) { toast.error('Please login first'); navigate('/login'); return; }
    setLoading(true);
    try {
      await bookingsAPI.completeWaitlist(token);
      toast.success('Booking confirmed! Check your email for QR ticket!');
      setDone(true);
      setTimeout(() => navigate('/my-bookings'), 3000);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to complete booking');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 'calc(100vh - 60px)', background: '#f0f2f5' }}>
      <div className="card" style={{ width: '400px', textAlign: 'center' }}>
        {done ? (
          <>
            <div style={{ fontSize: '60px', marginBottom: '16px' }}>✅</div>
            <h2 style={{ color: '#22c55e', marginBottom: '8px' }}>Booking Confirmed!</h2>
            <p style={{ color: '#666' }}>Redirecting to your bookings...</p>
          </>
        ) : (
          <>
            <div style={{ fontSize: '60px', marginBottom: '16px' }}>🎫</div>
            <h2 style={{ marginBottom: '8px' }}>Complete Your Booking</h2>
            <p style={{ color: '#666', marginBottom: '24px' }}>A seat has become available for you! Complete your booking before the offer expires.</p>
            <button className="btn btn-success" style={{ width: '100%', padding: '14px', fontSize: '16px' }} onClick={handleComplete} disabled={loading}>
              {loading ? 'Processing...' : 'Confirm Booking'}
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default CompleteBooking;
