import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/'); };

  return (
    <nav style={{ background: '#6c63ff', padding: '0 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '60px', boxShadow: '0 2px 8px rgba(0,0,0,0.15)' }}>
      <Link to="/" style={{ color: 'white', textDecoration: 'none', fontSize: '20px', fontWeight: '700' }}>🎫 TicketBooking</Link>
      <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
        <Link to="/events" style={{ color: 'rgba(255,255,255,0.9)', textDecoration: 'none' }}>Events</Link>
        {!user ? (
          <>
            <Link to="/login" style={{ color: 'rgba(255,255,255,0.9)', textDecoration: 'none' }}>Login</Link>
            <Link to="/register" style={{ color: 'white', background: 'rgba(255,255,255,0.2)', padding: '6px 14px', borderRadius: '6px', textDecoration: 'none' }}>Register</Link>
          </>
        ) : (
          <>
            {user.role === 'customer' && (
              <>
                <Link to="/my-bookings" style={{ color: 'rgba(255,255,255,0.9)', textDecoration: 'none' }}>My Bookings</Link>
                <Link to="/my-waitlist" style={{ color: 'rgba(255,255,255,0.9)', textDecoration: 'none' }}>Waitlist</Link>
              </>
            )}
            {(user.role === 'organiser' || user.role === 'admin') && (
              <Link to="/organiser" style={{ color: 'rgba(255,255,255,0.9)', textDecoration: 'none' }}>Dashboard</Link>
            )}
            {user.role === 'admin' && (
              <Link to="/admin" style={{ color: 'rgba(255,255,255,0.9)', textDecoration: 'none' }}>Admin</Link>
            )}
            <span style={{ color: 'rgba(255,255,255,0.7)', fontSize: '14px' }}>Hi, {user.name}</span>
            <button onClick={handleLogout} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', padding: '6px 14px', borderRadius: '6px', cursor: 'pointer' }}>Logout</button>
          </>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
