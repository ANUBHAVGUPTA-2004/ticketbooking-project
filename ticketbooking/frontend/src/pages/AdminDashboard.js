import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { adminAPI } from '../services/api';

const AdminDashboard = () => {
  const [tab, setTab] = useState('venues');
  const [venues, setVenues] = useState([]);
  const [users, setUsers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [venueForm, setVenueForm] = useState({
    name: '', address: '', total_rows: 10, total_cols: 12,
    categories: [{ name: 'Premium', price: 500 }, { name: 'Standard', price: 250 }]
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    adminAPI.getVenues().then(res => setVenues(res.data));
    adminAPI.getUsers().then(res => setUsers(res.data));
    adminAPI.getBookings().then(res => setBookings(res.data));
  }, []);

  const handleCreateVenue = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await adminAPI.createVenue({ ...venueForm, total_rows: parseInt(venueForm.total_rows), total_cols: parseInt(venueForm.total_cols) });
      toast.success('Venue created!');
      const res = await adminAPI.getVenues();
      setVenues(res.data);
      setVenueForm({ name: '', address: '', total_rows: 10, total_cols: 12, categories: [{ name: 'Premium', price: 500 }, { name: 'Standard', price: 250 }] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create venue');
    } finally {
      setLoading(false);
    }
  };

  const tabStyle = (t) => ({
    padding: '10px 20px', cursor: 'pointer', border: 'none', background: tab === t ? '#6c63ff' : 'transparent',
    color: tab === t ? 'white' : '#666', fontWeight: '600', borderRadius: '6px'
  });

  return (
    <div className="container" style={{ paddingTop: '30px' }}>
      <h1 className="page-title">⚙️ Admin Dashboard</h1>

      <div className="grid-3" style={{ marginBottom: '24px' }}>
        {[['🏟️', 'Venues', venues.length, '#6c63ff'], ['👥', 'Users', users.length, '#22c55e'], ['🎫', 'Bookings', bookings.length, '#f59e0b']].map(([icon, label, value, color]) => (
          <div key={label} className="card" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '28px' }}>{icon}</div>
            <div style={{ fontSize: '28px', fontWeight: '800', color }}>{value}</div>
            <div style={{ color: '#666', fontSize: '14px' }}>{label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', background: 'white', padding: '8px', borderRadius: '8px' }}>
        {['venues', 'users', 'bookings'].map(t => (
          <button key={t} style={tabStyle(t)} onClick={() => setTab(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {tab === 'venues' && (
        <div className="grid-2">
          <div>
            <div className="card">
              <h3 style={{ marginBottom: '16px' }}>Create Venue</h3>
              <form onSubmit={handleCreateVenue}>
                <div className="form-group">
                  <label>Venue Name</label>
                  <input value={venueForm.name} onChange={e => setVenueForm({ ...venueForm, name: e.target.value })} placeholder="e.g. PVR Cinemas" required />
                </div>
                <div className="form-group">
                  <label>Address</label>
                  <input value={venueForm.address} onChange={e => setVenueForm({ ...venueForm, address: e.target.value })} placeholder="City, State" required />
                </div>
                <div className="grid-2">
                  <div className="form-group">
                    <label>Rows</label>
                    <input type="number" value={venueForm.total_rows} onChange={e => setVenueForm({ ...venueForm, total_rows: e.target.value })} min={2} required />
                  </div>
                  <div className="form-group">
                    <label>Cols</label>
                    <input type="number" value={venueForm.total_cols} onChange={e => setVenueForm({ ...venueForm, total_cols: e.target.value })} min={2} required />
                  </div>
                </div>
                <h4 style={{ marginBottom: '8px' }}>Categories</h4>
                {venueForm.categories.map((cat, i) => (
                  <div key={i} className="grid-2" style={{ marginBottom: '8px' }}>
                    <input value={cat.name} onChange={e => { const cats = [...venueForm.categories]; cats[i].name = e.target.value; setVenueForm({ ...venueForm, categories: cats }); }} placeholder="Category name" />
                    <input type="number" value={cat.price} onChange={e => { const cats = [...venueForm.categories]; cats[i].price = parseFloat(e.target.value); setVenueForm({ ...venueForm, categories: cats }); }} placeholder="Price" />
                  </div>
                ))}
                <button type="button" onClick={() => setVenueForm({ ...venueForm, categories: [...venueForm.categories, { name: '', price: 0 }] })} className="btn btn-outline" style={{ marginBottom: '16px', width: '100%' }}>+ Add Category</button>
                <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>{loading ? 'Creating...' : 'Create Venue'}</button>
              </form>
            </div>
          </div>
          <div>
            <h3 style={{ marginBottom: '12px' }}>Existing Venues ({venues.length})</h3>
            {venues.map(v => (
              <div key={v.id} className="card" style={{ marginBottom: '12px' }}>
                <h4 style={{ fontWeight: '700' }}>{v.name}</h4>
                <p style={{ color: '#666', fontSize: '14px' }}>📍 {v.address}</p>
                <p style={{ color: '#666', fontSize: '14px' }}>💺 {v.total_rows} rows × {v.total_cols} cols</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="card">
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#f8fafc' }}>
                {['Name', 'Email', 'Role', 'Joined'].map(h => (
                  <th key={h} style={{ padding: '12px', textAlign: 'left', fontWeight: '600', color: '#555', borderBottom: '2px solid #e5e7eb' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id} style={{ borderBottom: '1px solid #f0f0f0' }}>
                  <td style={{ padding: '12px' }}>{u.name}</td>
                  <td style={{ padding: '12px', color: '#666' }}>{u.email}</td>
                  <td style={{ padding: '12px' }}><span className={`badge ${u.role === 'admin' ? 'badge-danger' : u.role === 'organiser' ? 'badge-warning' : 'badge-success'}`}>{u.role}</span></td>
                  <td style={{ padding: '12px', color: '#666', fontSize: '14px' }}>{new Date(u.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'bookings' && (
        <div className="card">
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#f8fafc' }}>
                {['User', 'Event', 'Seat', 'Price', 'Status', 'Date'].map(h => (
                  <th key={h} style={{ padding: '12px', textAlign: 'left', fontWeight: '600', color: '#555', borderBottom: '2px solid #e5e7eb' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bookings.map(b => (
                <tr key={b.id} style={{ borderBottom: '1px solid #f0f0f0' }}>
                  <td style={{ padding: '12px' }}>{b.user_name}</td>
                  <td style={{ padding: '12px' }}>{b.event_title}</td>
                  <td style={{ padding: '12px', color: '#666' }}>R{b.row_num}C{b.col_num}</td>
                  <td style={{ padding: '12px' }}>₹{b.price}</td>
                  <td style={{ padding: '12px' }}><span className={`badge ${b.status === 'confirmed' ? 'badge-success' : 'badge-danger'}`}>{b.status}</span></td>
                  <td style={{ padding: '12px', color: '#666', fontSize: '13px' }}>{new Date(b.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
