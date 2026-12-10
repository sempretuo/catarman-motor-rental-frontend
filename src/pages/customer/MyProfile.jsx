import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import CustomerSidebar from '../../components/CustomerSidebar';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

export default function MyProfile() {
  const [user, setUser] = useState({
    id: null,
    fullName: '',
    email: '',
    phone: '',
    memberSince: 'Jan 2026',
    status: 'Active',
  });

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    newPassword: '',
  });

  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem('currentUser'));
    if (storedUser) {
      const resolvedName = storedUser.fullName || storedUser.full_name || '';
      const resolvedEmail = storedUser.email || '';
      const resolvedPhone = storedUser.phone || storedUser.phone_number || '';

      setUser((prev) => ({
        ...prev,
        id: storedUser.id ?? prev.id,
        fullName: resolvedName,
        email: resolvedEmail,
        phone: resolvedPhone,
        memberSince: storedUser.memberSince || storedUser.member_since || prev.memberSince,
        status: storedUser.status || prev.status,
      }));

      setFormData({
        fullName: resolvedName,
        email: resolvedEmail,
        phone: resolvedPhone,
        newPassword: '',
      });
    }

    const fetchUserProfile = async () => {
      try {
        const endpoint = storedUser?.id
          ? `${API_BASE_URL}/api/users/${encodeURIComponent(storedUser.id)}`
          : storedUser?.email
          ? `${API_BASE_URL}/api/users?email=${encodeURIComponent(storedUser.email)}`
          : null;

        if (!endpoint) return;
        const res = await fetch(endpoint);
        if (!res.ok) return;

        const data = await res.json();
        const profile = Array.isArray(data) ? data[0] : data?.user || data;
        if (!profile) return;

        const nextFullName = profile.fullName || profile.full_name || storedUser?.fullName || '';
        const nextEmail = profile.email || storedUser?.email || '';
        const nextPhone = profile.phone || profile.phone_number || storedUser?.phone || '';

        setUser((prev) => ({
          ...prev,
          id: profile.id ?? prev.id,
          fullName: nextFullName,
          email: nextEmail,
          phone: nextPhone,
          memberSince: profile.memberSince || profile.member_since || prev.memberSince,
          status: profile.status || prev.status,
        }));

        setFormData((prev) => ({
          ...prev,
          fullName: nextFullName,
          email: nextEmail,
          phone: nextPhone,
        }));
      } catch (err) {
        console.warn('Backend API unreachable; using localStorage profile:', err);
      }
    };

    fetchUserProfile();
  }, []);

  const handleSaveChanges = async (e) => {
    e.preventDefault();

    const updatedUser = {
      ...user,
      fullName: formData.fullName.trim(),
      email: formData.email.trim(),
      phone: formData.phone.trim(),
    };

    localStorage.setItem('currentUser', JSON.stringify(updatedUser));
    setUser(updatedUser);

    try {
      if (updatedUser.id) {
        const payload = {
          fullName: updatedUser.fullName,
          full_name: updatedUser.fullName,
          email: updatedUser.email,
          phone: updatedUser.phone,
          phone_number: updatedUser.phone,
        };
        if (formData.newPassword.trim()) {
          payload.password = formData.newPassword.trim();
        }

        await fetch(`${API_BASE_URL}/api/users/${encodeURIComponent(updatedUser.id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }
    } catch (err) {
      console.warn('Backend API unreachable; profile saved in localStorage:', err);
    }

    setFormData((prev) => ({ ...prev, newPassword: '' }));
    setSuccessMessage('Profile details updated successfully!');
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  const initialLetter = user.fullName ? user.fullName.charAt(0).toUpperCase() : 'C';

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row font-sans">
      <CustomerSidebar />

      <main className="flex-1 px-4 pt-5 pb-24 sm:p-6 md:p-8 overflow-y-auto">
        <header className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3.5 mb-5 sm:mb-8">
          <div>
            <h1 className="text-xl sm:text-3xl font-black text-slate-900 tracking-tight">
              My Profile
            </h1>
            <p className="text-slate-500 text-xs font-semibold mt-0.5 sm:mt-1">
              Welcome back, {user.fullName || 'Rider'}!
            </p>
          </div>
          <Link
            to="/customer/make-reservation"
            className="w-full sm:w-auto min-h-[44px] px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-indigo-200 transition-all active:scale-[0.98] text-xs flex items-center justify-center"
          >
            + New Reservation
          </Link>
        </header>

        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-4 sm:p-6 md:p-8 max-w-2xl">
          <div className="flex items-center gap-4 sm:gap-5 pb-5 sm:pb-6 border-b border-slate-100 mb-6 sm:mb-8">
            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-indigo-600 rounded-full flex items-center justify-center font-black text-white text-2xl sm:text-3xl shadow-md shadow-indigo-200 flex-shrink-0">
              {initialLetter}
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-800 truncate">
                {user.fullName || 'Customer Name'}
              </h2>
              <p className="text-xs text-slate-400 font-medium mt-0.5">
                Customer · Member since {user.memberSince}
              </p>
              <span className="inline-block bg-emerald-50 text-emerald-600 border border-emerald-200 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full mt-2">
                {user.status}
              </span>
            </div>
          </div>

          {successMessage && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold p-3.5 rounded-xl mb-5 sm:mb-6">
              ✓ {successMessage}
            </div>
          )}

          <form onSubmit={handleSaveChanges} className="space-y-4 sm:space-y-5">
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-2">
                Full Name
              </label>
              <input
                type="text"
                required
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                className="w-full min-h-[44px] px-4 py-3 rounded-xl border border-slate-200 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-2">
                Email Address
              </label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full min-h-[44px] px-4 py-3 rounded-xl border border-slate-200 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-2">
                Phone Number
              </label>
              <input
                type="tel"
                required
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full min-h-[44px] px-4 py-3 rounded-xl border border-slate-200 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-2">
                New Password
              </label>
              <input
                type="password"
                placeholder="Leave blank to keep current password"
                value={formData.newPassword}
                onChange={(e) => setFormData({ ...formData, newPassword: e.target.value })}
                className="w-full min-h-[44px] px-4 py-3 rounded-xl border border-slate-200 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs"
              />
            </div>

            <div className="pt-2 sm:pt-4">
              <button
                type="submit"
                className="w-full sm:w-auto min-h-[44px] px-8 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-indigo-200 transition-all active:scale-[0.98] text-xs"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}