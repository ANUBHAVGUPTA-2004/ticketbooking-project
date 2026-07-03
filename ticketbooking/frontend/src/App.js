import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Layout/Navbar';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Events from './pages/Events';
import EventDetail from './pages/EventDetail';
import MyBookings from './pages/MyBookings';
import MyWaitlist from './pages/MyWaitlist';
import OrgDashboard from './pages/OrgDashboard';
import CreateEvent from './pages/CreateEvent';
import AdminDashboard from './pages/AdminDashboard';
import CompleteBooking from './pages/CompleteBooking';
import './App.css';

const PrivateRoute = ({ children, roles }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" />;
  return children;
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <Navbar />
        <Toaster position="top-right" />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/events" element={<Events />} />
          <Route path="/events/:id" element={<EventDetail />} />
          <Route path="/complete-booking/:token" element={<CompleteBooking />} />
          <Route path="/my-bookings" element={<PrivateRoute roles={['customer']}><MyBookings /></PrivateRoute>} />
          <Route path="/my-waitlist" element={<PrivateRoute roles={['customer']}><MyWaitlist /></PrivateRoute>} />
          <Route path="/organiser" element={<PrivateRoute roles={['organiser', 'admin']}><OrgDashboard /></PrivateRoute>} />
          <Route path="/organiser/create-event" element={<PrivateRoute roles={['organiser', 'admin']}><CreateEvent /></PrivateRoute>} />
          <Route path="/admin" element={<PrivateRoute roles={['admin']}><AdminDashboard /></PrivateRoute>} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
