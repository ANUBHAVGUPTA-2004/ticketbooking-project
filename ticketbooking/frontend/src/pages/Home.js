import React from 'react';
import { Link } from 'react-router-dom';

const Home = () => (
  <div style={{ minHeight: 'calc(100vh - 60px)', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', color: 'white' }}>
    <div>
      <div style={{ fontSize: '80px', marginBottom: '20px' }}>🎫</div>
      <h1 style={{ fontSize: '48px', fontWeight: '800', marginBottom: '16px' }}>TicketBooking</h1>
      <p style={{ fontSize: '20px', opacity: 0.9, marginBottom: '40px' }}>Book your seats for movies and concerts with ease</p>
      <div style={{ display: 'flex', gap: '16px', justifyContent: 'center' }}>
        <Link to="/events" style={{ background: 'white', color: '#6c63ff', padding: '14px 32px', borderRadius: '8px', textDecoration: 'none', fontWeight: '700', fontSize: '16px' }}>Browse Events</Link>
        <Link to="/register" style={{ background: 'rgba(255,255,255,0.2)', color: 'white', padding: '14px 32px', borderRadius: '8px', textDecoration: 'none', fontWeight: '700', fontSize: '16px', border: '2px solid rgba(255,255,255,0.5)' }}>Get Started</Link>
      </div>
      <div style={{ marginTop: '60px', display: 'flex', gap: '40px', justifyContent: 'center' }}>
        {[['🎬', 'Movies'], ['🎵', 'Concerts'], ['⚡', 'Real-time Seats'], ['📧', 'QR Tickets']].map(([icon, text]) => (
          <div key={text}>
            <div style={{ fontSize: '32px' }}>{icon}</div>
            <div style={{ fontSize: '14px', opacity: 0.8, marginTop: '8px' }}>{text}</div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

export default Home;
