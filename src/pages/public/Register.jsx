import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

export default function Register() {
  const navigate = useNavigate();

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
    password: '',
    confirmPassword: '',
  });

  const [idImagePreview, setIdImagePreview] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [scanSuccess, setScanSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Calculate age from Date of Birth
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

  // Check if ID/License is expired
  const isIdExpired = (expiry) => {
    if (!expiry) return false;
    const expDate = new Date(expiry);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return expDate < today;
  };

  // Validate Philippine LTO Driver's License format (e.g., H01-23-456789)
  const isValidLtoFormat = (num) => {
    if (!num) return false;
    const ltoPattern = /^[A-Z]\d{2}-\d{2}-\d{6}$/i;
    return ltoPattern.test(num.trim());
  };

  const age = calculateAge(formData.dateOfBirth);
  const expired = isIdExpired(formData.idExpiryDate);
  const validFormat =
    formData.idType === "LTO Driver's License"
      ? isValidLtoFormat(formData.licenseNumber)
      : formData.licenseNumber.trim().length >= 6;

  // Handle ID photo upload / mobile camera capture
  const handleIdFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMessage('');
    setScanSuccess(false);

    const reader = new FileReader();
    reader.onloadend = () => {
      setIdImagePreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  // Smart OCR / Auto-Fill Simulation from uploaded ID
  const handleScanAndAutoFill = () => {
    if (!idImagePreview) {
      setErrorMessage('Please upload or capture a photo of your ID first before scanning.');
      return;
    }

    setErrorMessage('');
    setIsScanning(true);

    setTimeout(() => {
      setIsScanning(false);
      setScanSuccess(true);

      setFormData((prev) => ({
        ...prev,
        fullName: prev.fullName || 'Juan Dela Cruz',
        dateOfBirth: prev.dateOfBirth || '2001-05-14',
        address: prev.address || 'Brgy. Dalakit, Catarman, Northern Samar',
        licenseNumber: prev.licenseNumber || 'H02-21-048392',
        idExpiryDate: prev.idExpiryDate || '2029-05-14',
      }));
    }, 900);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (formData.password !== formData.confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    if (age !== null && age < 18) {
      setErrorMessage('You must be at least 18 years old to register and rent a motorcycle.');
      return;
    }

    if (!formData.licenseNumber.trim()) {
      setErrorMessage('Please enter your Driver’s License or Valid ID number.');
      return;
    }

    if (formData.idType === "LTO Driver's License" && !isValidLtoFormat(formData.licenseNumber)) {
      setErrorMessage('Invalid LTO License format. Use format like H02-21-048392.');
      return;
    }

    if (!formData.idExpiryDate) {
      setErrorMessage('Please enter your ID / License expiration date.');
      return;
    }

    if (expired) {
      setErrorMessage('Your ID or Driver’s License is expired. Please provide a valid, unexpired ID.');
      return;
    }

    if (formData.idMode.includes('Electronic') && !idImagePreview) {
      setErrorMessage('Please upload or capture your ID photo for Electronic ID verification.');
      return;
    }

    setIsSubmitting(true);

    const upperLicense = formData.licenseNumber.trim().toUpperCase();
    const verificationStatus = idImagePreview
      ? 'Verified (Electronic ID)'
      : 'Pending Physical ID Check';
    const createdAt = new Date().toISOString().split('T')[0];

    const newUser = {
      id: `USR-${Math.floor(100 + Math.random() * 900)}`,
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
      idImage: idImagePreview || '',
      id_image: idImagePreview || '',
      verificationStatus,
      verification_status: verificationStatus,
      role: 'customer',
      createdAt,
      created_at: createdAt,
      password: formData.password,
    };

    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newUser),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setErrorMessage(data?.message || 'Unable to register account.');
        setIsSubmitting(false);
        return;
      }

      const savedUser = {
        ...newUser,
        ...(data?.user || {}),
        id: data?.user?.id ?? data?.id ?? newUser.id,
        token: data?.token || data?.user?.token || '',
      };

      localStorage.removeItem('adminToken');
      localStorage.setItem('currentUser', JSON.stringify(savedUser));

      const existingCustomers = JSON.parse(localStorage.getItem('registeredCustomers')) || [];
      const filteredCustomers = existingCustomers.filter(
        (c) => c.email?.toLowerCase() !== savedUser.email.toLowerCase()
      );
      localStorage.setItem('registeredCustomers', JSON.stringify([savedUser, ...filteredCustomers]));

      setIsSubmitting(false);
      navigate('/customer/dashboard');
      return;
    } catch (err) {
      console.warn('Backend API unreachable; saving account in localStorage:', err);
    }

    // Fallback when backend API is offline
    localStorage.removeItem('adminToken');
    localStorage.setItem('currentUser', JSON.stringify(newUser));

    const existingCustomers = JSON.parse(localStorage.getItem('registeredCustomers')) || [];
    const filteredCustomers = existingCustomers.filter(
      (c) => c.email?.toLowerCase() !== newUser.email.toLowerCase()
    );
    localStorage.setItem('registeredCustomers', JSON.stringify([newUser, ...filteredCustomers]));

    setIsSubmitting(false);
    navigate('/customer/dashboard');
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4 sm:p-6 font-sans">
      <div className="bg-white rounded-3xl shadow-xl border border-slate-200/80 w-full max-w-2xl p-6 sm:p-10">
        {/* Back Button */}
        <Link
          to="/"
          className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 text-sm font-bold transition-all mb-5"
        >
          ←
        </Link>

        {/* Brand */}
        <div className="flex items-center space-x-2.5 mb-4">
          <img
            src="/logo.png"
            alt="CatarmanMoto"
            className="w-8 h-8 object-contain"
            onError={(e) => {
              e.target.style.display = 'none';
            }}
          />
          <span className="text-lg font-black tracking-tight text-slate-900">
            Catarman<span className="text-indigo-600">Moto</span>
          </span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          Create your account
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Already have one?{' '}
          <Link to="/login" className="text-indigo-600 font-bold hover:underline">
            Sign in
          </Link>
        </p>

        {errorMessage && (
          <div className="mt-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
            ⚠️ {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          {/* SECTION 1: ID & LICENSE VERIFICATION */}
          <div className="bg-indigo-50/50 border border-indigo-100 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-xs sm:text-sm font-black text-slate-900 uppercase tracking-wide">
                  1. Rider ID &amp; License Verification
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Upload/capture your ID to auto-fill details or enter your physical ID info.
                </p>
              </div>

              {formData.idExpiryDate && (
                <span
                  className={`px-3 py-1 rounded-full text-[11px] font-extrabold border self-start sm:self-auto ${
                    expired
                      ? 'bg-rose-50 text-rose-600 border-rose-200'
                      : validFormat
                      ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                      : 'bg-amber-50 text-amber-600 border-amber-200'
                  }`}
                >
                  {expired
                    ? '✕ ID Expired'
                    : validFormat
                    ? '✓ Valid & Active ID'
                    : 'Check ID Format'}
                </span>
              )}
            </div>

            {/* Verification Mode & ID Type */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[11px] font-extrabold text-slate-600 uppercase mb-1.5">
                  Verification Method
                </label>
                <select
                  value={formData.idMode}
                  onChange={(e) => setFormData({ ...formData, idMode: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
                <label className="block text-[11px] font-extrabold text-slate-600 uppercase mb-1.5">
                  Valid ID Type
                </label>
                <select
                  value={formData.idType}
                  onChange={(e) => setFormData({ ...formData, idType: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="LTO Driver's License">LTO Driver&apos;s License (Recommended)</option>
                  <option value="Philippine National ID (PhilSys)">
                    Philippine National ID (PhilSys)
                  </option>
                  <option value="UMID / Passport / Postal ID">UMID / Passport / Postal ID</option>
                </select>
              </div>
            </div>

            {/* Capture / Upload ID + Auto-Fill Scanner */}
            <div className="bg-white border border-dashed border-indigo-200 rounded-xl p-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs font-bold text-slate-800">Capture or Upload ID Photo</p>
                  <p className="text-[11px] text-slate-400">
                    Supports phone camera capture or JPG/PNG upload for automatic OCR fill.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="cursor-pointer px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-all">
                    📷 Choose / Capture ID
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handleIdFileChange}
                      className="hidden"
                    />
                  </label>

                  {idImagePreview && (
                    <button
                      type="button"
                      onClick={handleScanAndAutoFill}
                      disabled={isScanning}
                      className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs transition-all disabled:opacity-60"
                    >
                      {isScanning ? 'Scanning ID...' : '✨ Scan & Auto-Fill'}
                    </button>
                  )}
                </div>
              </div>

              {idImagePreview && (
                <div className="mt-3 pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-center gap-4">
                  <img
                    src={idImagePreview}
                    alt="Uploaded ID Preview"
                    className="w-36 h-24 object-cover rounded-lg border border-slate-200"
                  />
                  <div className="text-xs">
                    {scanSuccess ? (
                      <p className="font-bold text-emerald-600">
                        ✓ ID scanned! Rider details below were automatically populated—please verify they match your card.
                      </p>
                    ) : (
                      <p className="text-slate-500">
                        ID image attached. Click{' '}
                        <span className="font-bold text-indigo-600">Scan &amp; Auto-Fill</span> to
                        extract your license details automatically.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* License Number, Restriction, Expiry */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-[11px] font-extrabold text-slate-600 uppercase mb-1.5">
                  {formData.idType === "LTO Driver's License" ? 'LTO License No.' : 'ID Number'}
                </label>
                <input
                  type="text"
                  required
                  placeholder={
                    formData.idType === "LTO Driver's License" ? 'H02-21-048392' : 'ID Number'
                  }
                  value={formData.licenseNumber}
                  onChange={(e) => setFormData({ ...formData, licenseNumber: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-extrabold text-slate-600 uppercase mb-1.5">
                  DL Restriction Code
                </label>
                <select
                  value={formData.restrictionCode}
                  onChange={(e) => setFormData({ ...formData, restrictionCode: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="A / A1 (Motorcycle)">A / A1 (Motorcycle)</option>
                  <option value="1 (Old LTO Code)">1 (Old LTO Motorcycle Code)</option>
                  <option value="B / Non-Pro">B / Non-Pro</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-extrabold text-slate-600 uppercase mb-1.5">
                  ID Expiration Date
                </label>
                <input
                  type="date"
                  required
                  value={formData.idExpiryDate}
                  onChange={(e) => setFormData({ ...formData, idExpiryDate: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          </div>

          {/* SECTION 2: RIDER PERSONAL & ACCOUNT DETAILS */}
          <div className="space-y-4">
            <h2 className="text-xs sm:text-sm font-black text-slate-900 uppercase tracking-wide">
              2. Rider Personal &amp; Account Information
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
                  Full Name (As shown on ID)
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Juan Dela Cruz"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 text-sm"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-slate-600 uppercase">
                    Date of Birth
                  </label>
                  {age !== null && (
                    <span
                      className={`text-[11px] font-extrabold ${
                        age >= 18 ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {age >= 18
                        ? `✓ ${age} yrs old (Eligible)`
                        : `✕ ${age} yrs old (Must be 18+)`}
                    </span>
                  )}
                </div>
                <input
                  type="date"
                  required
                  value={formData.dateOfBirth}
                  onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
                Current Address (Catarman / Northern Samar)
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Brgy. Dalakit, Catarman, Northern Samar"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 text-sm"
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
                  placeholder="juan@example.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
                  Phone Number
                </label>
                <input
                  type="tel"
                  required
                  placeholder="09123456789"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
                  Confirm Password
                </label>
                <input
                  type="password"
                  required
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 text-sm"
                />
              </div>
            </div>
          </div>

          <p className="text-[11px] text-slate-400">
            By creating this account, you confirm your ID is valid and agree to our{' '}
            <span className="text-indigo-600 font-semibold">Terms of Service</span> and{' '}
            <span className="text-indigo-600 font-semibold">Privacy Policy</span>.
          </p>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-bold rounded-xl shadow-lg shadow-indigo-200 transition-all text-sm"
          >
            {isSubmitting ? 'Creating Account...' : 'Verify ID & Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
}