import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

// Public Pages
import Home from './pages/public/Home';
import Login from './pages/public/Login';
import Register from './pages/public/Register';
import AdminLogin from './pages/public/AdminLogin';

// Customer Pages
import CustomerDashboard from './pages/customer/CustomerDashboard';
import BrowseMotorcycles from './pages/customer/BrowseMotorcycles';
import MakeReservation from './pages/customer/MakeReservation';
import MyReservations from './pages/customer/MyReservations';
import RentalHistory from './pages/customer/RentalHistory';
import MyProfile from './pages/customer/MyProfile';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminMotorcycles from './pages/admin/AdminMotorcycles';
import AdminReservations from './pages/admin/AdminReservations';
import AdminCustomers from './pages/admin/AdminCustomers';
import AdminPayments from './pages/admin/AdminPayments';
import AdminRentalReturn from './pages/admin/AdminRentalReturn';
import AdminReports from './pages/admin/AdminReports';
import AdminGpsMonitoring from './pages/admin/AdminGpsMonitoring';

export default function App() {
  return (
    <Router>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/admin/login" element={<AdminLogin />} />

        {/* Customer Routes */}
        <Route path="/customer/dashboard" element={<CustomerDashboard />} />
        <Route path="/customer/browse" element={<BrowseMotorcycles />} />
        <Route path="/customer/make-reservation" element={<MakeReservation />} />
        <Route path="/customer/my-reservations" element={<MyReservations />} />
        <Route path="/customer/rental-history" element={<RentalHistory />} />
        <Route path="/customer/my-profile" element={<MyProfile />} />

        {/* Admin Routes */}
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/motorcycles" element={<AdminMotorcycles />} />
        <Route path="/admin/reservations" element={<AdminReservations />} />
        <Route path="/admin/customers" element={<AdminCustomers />} />
        <Route path="/admin/payments" element={<AdminPayments />} />
        <Route path="/admin/rental-return" element={<AdminRentalReturn />} />
        <Route path="/admin/reports" element={<AdminReports />} />
        <Route path="/admin/gps-monitoring" element={<AdminGpsMonitoring />} />

        {/* Fallback Route */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}