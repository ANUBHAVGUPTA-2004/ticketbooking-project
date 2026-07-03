import axios from 'axios';

const API = axios.create({ baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api' });

API.interceptors.request.use((req) => {
  const token = localStorage.getItem('token');
  if (token) req.headers.Authorization = `Bearer ${token}`;
  return req;
});

export const authAPI = {
  register: (data) => API.post('/auth/register', data),
  login: (data) => API.post('/auth/login', data),
};

export const eventsAPI = {
  getAll: (params) => API.get('/events', { params }),
  getOne: (id) => API.get(`/events/${id}`),
  create: (data) => API.post('/events', data),
  getMyEvents: () => API.get('/events/organiser/my-events'),
};

export const seatsAPI = {
  getByEvent: (eventId) => API.get(`/seats/event/${eventId}`),
  hold: (data) => API.post('/seats/hold', data),
  release: (data) => API.post('/seats/release', data),
};

export const bookingsAPI = {
  create: (data) => API.post('/bookings', data),
  getMyBookings: () => API.get('/bookings/my-bookings'),
  cancel: (id) => API.put(`/bookings/${id}/cancel`),
  completeWaitlist: (token) => API.post(`/bookings/complete-waitlist/${token}`),
};

export const waitlistAPI = {
  join: (data) => API.post('/waitlist/join', data),
  getMyWaitlist: () => API.get('/waitlist/my-waitlist'),
};

export const adminAPI = {
  getVenues: () => API.get('/admin/venues'),
  createVenue: (data) => API.post('/admin/venues', data),
  getUsers: () => API.get('/admin/users'),
  getBookings: () => API.get('/admin/bookings'),
};

export default API;
