import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { eventsAPI, adminAPI } from '../services/api';

const CreateEvent = () => {
  const [form, setForm] = useState({ title: '', type: 'movie', venue_id: '', event_date: '' });
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    adminAPI.getVenues().then(res => setVenues(res.data));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await eventsAPI.create({ ...form, venue_id: parseInt(form.venue_id) });
      toast.success('Event created successfully!');
      navigate('/organiser');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create event');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', paddingTop: '40px', background: '#f0f2f5', minHeight: 'calc(100vh - 60px)' }}>
      <div className="card" style={{ width: '500px', height: 'fit-content' }}>
        <h2 style={{ marginBottom: '24px', color: '#6c63ff' }}>🎭 Create New Event</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Event Title</label>
            <input type="text" placeholder="Enter event title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required />
          </div>
          <div className="form-group">
            <label>Event Type</label>
            <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
              <option value="movie">🎬 Movie</option>
              <option value="concert">🎵 Concert</option>
            </select>
          </div>
          <div className="form-group">
            <label>Venue</label>
            <select value={form.venue_id} onChange={e => setForm({ ...form, venue_id: e.target.value })} required>
              <option value="">Select Venue</option>
              {venues.map(v => (
                <option key={v.id} value={v.id}>{v.name} - {v.address}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Event Date & Time</label>
            <input type="datetime-local" value={form.event_date} onChange={e => setForm({ ...form, event_date: e.target.value })} required />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '12px' }} disabled={loading}>
            {loading ? 'Creating...' : 'Create Event'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CreateEvent;
