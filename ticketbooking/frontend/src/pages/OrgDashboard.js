import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { eventsAPI } from '../services/api';

const OrgDashboard = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    eventsAPI.getMyEvents()
      .then(res => setEvents(res.data))
      .finally(() => setLoading(false));
  }, []);

  const totalRevenue = events.reduce((sum, e) => sum + parseFloat(e.total_revenue || 0), 0);
  const totalBookings = events.reduce((sum, e) => sum + parseInt(e.total_bookings || 0), 0);

  if (loading) return <div style={{ textAlign: 'center', padding: '60px' }}>Loading...</div>;

  return (
    <div className="container" style={{ paddingTop: '30px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h1 className="page-title" style={{ margin: 0 }}>📊 Organiser Dashboard</h1>
        <Link to="/organiser/create-event" className="btn btn-primary">+ Create Event</Link>
      </div>

      <div className="grid-3" style={{ marginBottom: '24px' }}>
        {[
          ['🎭', 'Total Events', events.length, '#6c63ff'],
          ['🎫', 'Total Bookings', totalBookings, '#22c55e'],
          ['💰', 'Total Revenue', `₹${totalRevenue.toFixed(2)}`, '#f59e0b'],
        ].map(([icon, label, value, color]) => (
          <div key={label} className="card" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '32px', marginBottom: '8px' }}>{icon}</div>
            <div style={{ fontSize: '28px', fontWeight: '800', color }}>{value}</div>
            <div style={{ color: '#666', fontSize: '14px' }}>{label}</div>
          </div>
        ))}
      </div>

      <h2 style={{ marginBottom: '16px' }}>My Events</h2>
      {events.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
          <p style={{ color: '#666', marginBottom: '16px' }}>No events yet</p>
          <Link to="/organiser/create-event" className="btn btn-primary">Create Your First Event</Link>
        </div>
      ) : (
        events.map(event => (
          <div key={event.id} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h3 style={{ fontWeight: '700', marginBottom: '4px' }}>{event.title}</h3>
                <p style={{ color: '#666', fontSize: '14px' }}>📍 {event.venue_name} • 📅 {new Date(event.event_date).toLocaleString()}</p>
              </div>
              <div style={{ display: 'flex', gap: '20px', textAlign: 'center' }}>
                <div><div style={{ fontWeight: '700', color: '#22c55e' }}>{event.total_bookings}</div><div style={{ fontSize: '12px', color: '#666' }}>Bookings</div></div>
                <div><div style={{ fontWeight: '700', color: '#f59e0b' }}>₹{parseFloat(event.total_revenue || 0).toFixed(2)}</div><div style={{ fontSize: '12px', color: '#666' }}>Revenue</div></div>
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
};

export default OrgDashboard;
