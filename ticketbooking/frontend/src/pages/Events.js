import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { eventsAPI } from '../services/api';

const Events = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ type: '', date: '' });

  useEffect(() => {
    fetchEvents();
  }, [filter]);

  const fetchEvents = async () => {
    try {
      const res = await eventsAPI.getAll(filter);
      setEvents(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ paddingTop: '30px' }}>
      <h1 className="page-title">🎭 Events</h1>
      <div className="card" style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-end' }}>
          <div className="form-group" style={{ margin: 0, flex: 1 }}>
            <label>Filter by Type</label>
            <select value={filter.type} onChange={e => setFilter({ ...filter, type: e.target.value })}>
              <option value="">All Types</option>
              <option value="movie">Movie</option>
              <option value="concert">Concert</option>
            </select>
          </div>
          <div className="form-group" style={{ margin: 0, flex: 1 }}>
            <label>Filter by Date</label>
            <input type="date" value={filter.date} onChange={e => setFilter({ ...filter, date: e.target.value })} />
          </div>
          <button className="btn btn-outline" onClick={() => setFilter({ type: '', date: '' })}>Clear</button>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px', color: '#666' }}>Loading events...</div>
      ) : events.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px', color: '#666' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>🎭</div>
          <p>No events found</p>
        </div>
      ) : (
        <div className="grid-3">
          {events.map(event => (
            <div key={event.id} className="card" style={{ cursor: 'pointer', transition: 'transform 0.2s', ':hover': { transform: 'translateY(-4px)' } }}>
              <div style={{ background: event.type === 'movie' ? 'linear-gradient(135deg, #667eea, #764ba2)' : 'linear-gradient(135deg, #f093fb, #f5576c)', borderRadius: '8px', padding: '30px', textAlign: 'center', marginBottom: '16px', fontSize: '40px' }}>
                {event.type === 'movie' ? '🎬' : '🎵'}
              </div>
              <span className={`badge ${event.type === 'movie' ? 'badge-info' : 'badge-warning'}`} style={{ marginBottom: '8px' }}>
                {event.type === 'movie' ? 'Movie' : 'Concert'}
              </span>
              <h3 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '8px' }}>{event.title}</h3>
              <p style={{ color: '#666', fontSize: '14px', marginBottom: '4px' }}>📍 {event.venue_name}</p>
              <p style={{ color: '#666', fontSize: '14px', marginBottom: '16px' }}>📅 {new Date(event.event_date).toLocaleString()}</p>
              <Link to={`/events/${event.id}`} className="btn btn-primary" style={{ display: 'block', textAlign: 'center', textDecoration: 'none' }}>
                View & Book
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Events;
