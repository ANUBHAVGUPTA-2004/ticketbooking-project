import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { waitlistAPI } from '../services/api';

const MyWaitlist = () => {
  const [waitlist, setWaitlist] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    waitlistAPI.getMyWaitlist()
      .then(res => setWaitlist(res.data))
      .catch(() => toast.error('Failed to load waitlist'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ textAlign: 'center', padding: '60px' }}>Loading...</div>;

  return (
    <div className="container" style={{ paddingTop: '30px' }}>
      <h1 className="page-title">⏳ My Waitlist</h1>
      {waitlist.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '60px' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>⏳</div>
          <p style={{ color: '#666' }}>You're not on any waitlist</p>
        </div>
      ) : (
        waitlist.map(w => (
          <div key={w.id} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '8px' }}>{w.event_title}</h3>
                <p style={{ color: '#666', marginBottom: '4px' }}>📅 {new Date(w.event_date).toLocaleString()}</p>
                <p style={{ color: '#666', marginBottom: '4px' }}>🎫 Category: {w.category_name}</p>
                {w.offer_expires && w.status === 'offered' && (
                  <p style={{ color: '#d97706' }}>⚠️ Offer expires: {new Date(w.offer_expires).toLocaleString()}</p>
                )}
              </div>
              <span className={`badge ${w.status === 'waiting' ? 'badge-warning' : w.status === 'offered' ? 'badge-success' : 'badge-info'}`}>
                {w.status}
              </span>
            </div>
          </div>
        ))
      )}
    </div>
  );
};

export default MyWaitlist;
