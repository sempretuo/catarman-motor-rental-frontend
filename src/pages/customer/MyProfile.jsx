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
    address: '',
    dateOfBirth: '',
    age: null,
    idMode: 'Electronic ID (Upload / Scan)',
    idType: "LTO Driver's License",
    licenseNumber: '',
    restrictionCode: 'A / A1 (Motorcycle)',
    idExpiryDate: '',
    idImage: '',
    verificationStatus: 'Pending',
    memberSince: 'Jan 2026',
    status: 'Active',
  });

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    address: '',
    dateOfBirth: '',
    idMode: 'Electronic ID (Upload / Scan)',
    idType: "LTO Driver's License",
    licenseNumber: '',
    restrictionCode: 'A / A1 (Motorcycle)',
    idExpiryDate: '',
    idImage: '',
    newPassword: '',
  });

  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const calculateAge = (dob) => {
    if (!dob) return null;
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  const isIdExpired = (expiry) => {
    if (!expiry) return false;
    const expDate = new Date(expiry);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return expDate < today;
  };

  const mapProfileToState = (src, fallback = {}) => {
    const dateOfBirth = src.dateOfBirth || src.date_of_birth || fallback.dateOfBirth || '';
    const computedAge = src.age ?? calculateAge(dateOfBirth) ?? fallback.age ?? null;

    return {
      id: src.id ?? fallback.id ?? null,
      fullName: src.fullName || src.full_name || fallback.fullName || '',
      email: src.email || fallback.email || '',
      phone: src.phone || src.phone_number || fallback.phone || '',
      address: src.address || fallback.address || '',
      dateOfBirth,
      age: computedAge,
      idMode: src.idMode || src.id_mode || fallback.idMode || 'Electronic ID (Upload / Scan)',
      idType: src.idType || src.id_type || fallback.idType || "LTO Driver's License",
      licenseNumber: (src.licenseNumber || src.license_number || fallback.licenseNumber || '').toUpperCase(),
      restrictionCode:
        src.restrictionCode || src.restriction_code || fallback.restrictionCode || 'A / A1 (Motorcycle)',
      idExpiryDate: src.idExpiryDate || src.id_expiry_date || fallback.idExpiryDate || '',
      idImage: src.idImage || src.id_image || fallback.idImage || '',
      verificationStatus:
        src.verificationStatus || src.verification_status || fallback.verificationStatus || 'Pending',
      memberSince:
        src.memberSince ||
        src.member_since ||
        (src.created_at ? String(src.created_at).split('T')[0] : null) ||
        fallback.memberSince ||
        'Jan 2026',
      status: src.status || fallback.status || 'Active',
    };
  };

  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem('currentUser'));
    if (storedUser) {
      const normalized = mapProfileToState(storedUser);
      setUser(normalized);
      setFormData({
        fullName: normalized.fullName,
        email: normalized.email,
        phone: normalized.phone,
        address: normalized.address,
        dateOfBirth: normalized.dateOfBirth,
        idMode: normalized.idMode,
        idType: normalized.idType,
        licenseNumber: normalized.licenseNumber,
        restrictionCode: normalized.restrictionCode,
        idExpiryDate: normalized.idExpiryDate,
        idImage: normalized.idImage,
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

        const merged = mapProfileToState(profile, storedUser || {});
        setUser(merged);
        setFormData((prev) => ({
          ...prev,
          fullName: merged.fullName,
          email: merged.email,
          phone: merged.phone,
          address: merged.address,
          dateOfBirth: merged.dateOfBirth,
          idMode: merged.idMode,
          idType: merged.idType,
          licenseNumber: merged.licenseNumber,
          restrictionCode: merged.restrictionCode,
          idExpiryDate: merged.idExpiryDate,
          idImage: merged.idImage,
        }));
      } catch (err) {
        console.warn('Backend API unreachable; using localStorage profile:', err);
      }
    };

    fetchUserProfile();
  }, []);

  const handleIdFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setFormData((prev) => ({ ...prev, idImage: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveChanges = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    const age = calculateAge(formData.dateOfBirth);
    if (age !== null && age < 18) {
      setErrorMessage('Rider must be at least 18 years old.');
      return;
    }

    if (formData.idExpiryDate && isIdExpired(formData.idExpiryDate)) {
      setErrorMessage('Your ID or Driver’s License expiration date is in the past.');
      return;
    }

    const upperLicense = formData.licenseNumber.trim().toUpperCase();
    const verificationStatus = formData.idImage
      ? 'Verified (Electronic ID)'
      : user.verificationStatus || 'Pending Physical ID Check';

    const updatedUser = {
      ...user,
      fullName: formData.fullName.trim(),
      full_name: formData.fullName.trim(),
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      phone_number: formData.phone.trim(),
      address: formData.address.trim(),
      dateOfBirth: formData.dateOfBirth,
      date_of_birth: formData.dateOfBirth,
      age,
      idMode: formData.idMode,
      id_mode: formData.idMode,
      idType: formData.idType,
      id_type: formData.idType,
      licenseNumber: upperLicense,
      license_number: upperLicense,
      restrictionCode: formData.restrictionCode,
      restriction_code: formData.restrictionCode,
      idExpiryDate: formData.idExpiryDate,
      id_expiry_date: formData.idExpiryDate,
      idImage: formData.idImage,
      id_image: formData.idImage,
      verificationStatus,
      verification_status: verificationStatus,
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
          address: updatedUser.address,
          dateOfBirth: updatedUser.dateOfBirth,
          date_of_birth: updatedUser.dateOfBirth,
          age: updatedUser.age,
          idMode: updatedUser.idMode,
          id_mode: updatedUser.idMode,
          idType: updatedUser.idType,
          id_type: updatedUser.idType,
          licenseNumber: updatedUser.licenseNumber,
          license_number: updatedUser.licenseNumber,
          restrictionCode: updatedUser.restrictionCode,
          restriction_code: updatedUser.restrictionCode,
          idExpiryDate: updatedUser.idExpiryDate,
          id_expiry_date: updatedUser.idExpiryDate,
          verificationStatus: updatedUser.verificationStatus,
          verification_status: updatedUser.verificationStatus,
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
  const currentAge = calculateAge(formData.dateOfBirth);
  const expired = isIdExpired(formData.idExpiryDate);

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

        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-4 sm:p-6 md:p-8 max-w-3xl">
          <div className="flex items-center gap-4 sm:gap-5 pb-5 sm:pb-6 border-b border-slate-100 mb-6 sm:mb-8">
            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-indigo-600 rounded-full flex items-center justify-center font-black text-white text-2xl sm:text-3xl shadow-md shadow-indigo-200 flex-shrink-0">
              {initialLetter}
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-800 truncate">
                {user.fullName || 'Customer Name'}
              </h2>
              <p className="text-xs text-slate-400 font-medium mt-0.5">
                {user.id ? `${user.id} · ` : ''}Customer · Member since {user.memberSince}
              </p>
              <div className="flex flex-wrap gap-2 mt-2">
                <span className="inline-block bg-emerald-50 text-emerald-600 border border-emerald-200 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full">
                  {user.status}
                </span>
                <span className="inline-block bg-indigo-50 text-indigo-600 border border-indigo-200 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full">
                  {user.verificationStatus}
                </span>
              </div>
            </div>
          </div>

          {errorMessage && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold p-3.5 rounded-xl mb-5 sm:mb-6">
              ⚠️ {errorMessage}
            </div>
          )}

          {successMessage && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold p-3.5 rounded-xl mb-5 sm:mb-6">
              ✓ {successMessage}
            </div>
          )}

          <form onSubmit={handleSaveChanges} className="space-y-6">
            {/* Personal Information */}
            <div className="space-y-4">
              <h3 className="text-xs font-black text-slate-900 uppercase tracking-wide">
                Personal &amp; Contact Information
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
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
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-bold text-slate-600 uppercase">
                      Date of Birth
                    </label>
                    {currentAge !== null && (
                      <span
                        className={`text-[11px] font-extrabold ${
                          currentAge >= 18 ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {currentAge} yrs old
                      </span>
                    )}
                  </div>
                  <input
                    type="date"
                    value={formData.dateOfBirth}
                    onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                    className="w-full min-h-[44px] px-4 py-3 rounded-xl border border-slate-200 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
                  Current Address
                </label>
                <input
                  type="text"
                  placeholder="Barangay, Municipality, Province"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full min-h-[44px] px-4 py-3 rounded-xl border border-slate-200 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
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
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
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
              </div>
            </div>

            {/* ID & Driver's License Information */}
            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black text-slate-900 uppercase tracking-wide">
                  Driver&apos;s License &amp; ID Details
                </h3>
                {formData.idExpiryDate && (
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${
                      expired
                        ? 'bg-rose-50 text-rose-600 border-rose-200'
                        : 'bg-emerald-50 text-emerald-600 border-emerald-200'
                    }`}
                  >
                    {expired ? 'Expired' : 'Active ID'}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
                    Verification Method
                  </label>
                  <select
                    value={formData.idMode}
                    onChange={(e) => setFormData({ ...formData, idMode: e.target.value })}
                    className="w-full min-h-[44px] px-4 py-3 rounded-xl border border-slate-200 bg-white text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs"
                  >
                    <option value="Electronic ID (Upload / Scan)">
                      Electronic ID (Upload / Camera Scan)
                    </option>
                    <option value="Physical ID (Present at Pickup)">
                      Physical ID (Present at Pickup)
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
                    Valid ID Type
                  </label>
                  <select
                    value={formData.idType}
                    onChange={(e) => setFormData({ ...formData, idType: e.target.value })}
                    className="w-full min-h-[44px] px-4 py-3 rounded-xl border border-slate-200 bg-white text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs"
                  >
                    <option value="LTO Driver's License">LTO Driver&apos;s License</option>
                    <option value="Philippine National ID (PhilSys)">
                      Philippine National ID (PhilSys)
                    </option>
                    <option value="UMID / Passport / Postal ID">UMID / Passport / Postal ID</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
                    License / ID Number
                  </label>
                  <input
                    type="text"
                    placeholder="H02-21-048392"
                    value={formData.licenseNumber}
                    onChange={(e) => setFormData({ ...formData, licenseNumber: e.target.value })}
                    className="w-full min-h-[44px] px-4 py-3 rounded-xl border border-slate-200 bg-white text-slate-800 font-medium uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
                    Restriction Code
                  </label>
                  <select
                    value={formData.restrictionCode}
                    onChange={(e) => setFormData({ ...formData, restrictionCode: e.target.value })}
                    className="w-full min-h-[44px] px-4 py-3 rounded-xl border border-slate-200 bg-white text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs"
                  >
                    <option value="A / A1 (Motorcycle)">A / A1 (Motorcycle)</option>
                    <option value="1 (Old LTO Code)">1 (Old LTO Motorcycle Code)</option>
                    <option value="B / Non-Pro">B / Non-Pro</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
                    ID Expiration Date
                  </label>
                  <input
                    type="date"
                    value={formData.idExpiryDate}
                    onChange={(e) => setFormData({ ...formData, idExpiryDate: e.target.value })}
                    className="w-full min-h-[44px] px-4 py-3 rounded-xl border border-slate-200 bg-white text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <label className="cursor-pointer inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs transition-all">
                  📷 {formData.idImage ? 'Replace ID Photo' : 'Upload ID Photo'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleIdFileChange}
                    className="hidden"
                  />
                </label>

                {formData.idImage && (
                  <img
                    src={formData.idImage}
                    alt="Saved ID"
                    className="w-32 h-20 object-cover rounded-lg border border-slate-200"
                  />
                )}
              </div>
            </div>

            {/* Security */}
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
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

            <div className="pt-2">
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