import React, { useState, useEffect } from 'react';
import AdminSidebar from '../../components/AdminSidebar';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const normalizeReservation = (r) => {
  const numericAmount =
    r.totalAmount ??
    r.total_amount ??
    parseInt((r.amount || '0').replace(/[^0-9]/g, ''), 10) ??
    0;

  return {
    ...r,
    id: r.id,
    systemRef: r.systemRef || r.system_ref || '',
    gcashRefNumber: r.gcashRefNumber || r.gcash_ref_number || '',
    paymentVerificationStatus:
      r.paymentVerificationStatus ||
      r.payment_verification_status ||
      ((r.paymentMethod || r.payment_method) === 'GCash'
        ? 'Pending Verification'
        : 'Cash on Pickup'),
    customerName: r.customerName || r.customer_name || 'Customer',
    phone: r.phone || '',
    motorcycle: r.motorcycle || r.motorcycle_name || '',
    plateNumber: r.plateNumber || r.plate_number || '',
    pickupDate: r.pickupDate || r.pickup_date || '',
    returnDate: r.returnDate || r.return_date || '',
    paymentMethod: r.paymentMethod || r.payment_method || 'Cash',
    amount: r.amount || `₱ ${Number(numericAmount).toLocaleString()}`,
    status: r.status || 'Pending',
  };
};

export default function AdminReservations() {
  const [reservations, setReservations] = useState([]);

  useEffect(() => {
    const localLoaded = (JSON.parse(localStorage.getItem('adminReservations')) || []).map(
      normalizeReservation
    );
    setReservations(localLoaded);

    const fetchReservations = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/reservations`);
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data)) {
          const normalizedDb = data.map(normalizeReservation);
          setReservations(normalizedDb);
          localStorage.setItem('adminReservations', JSON.stringify(normalizedDb));
        }
      } catch (err) {
        console.warn('Backend API unreachable; using localStorage reservations:', err);
      }
    };

    fetchReservations();
  }, []);

  const persistReservations = (updated) => {
    setReservations(updated);
    localStorage.setItem('adminReservations', JSON.stringify(updated));
  };

  const syncReservationToApi = async (id, payload) => {
    try {
      await fetch(`${API_BASE_URL}/api/reservations/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } catch (err) {
      console.warn('Backend API unreachable; kept update in localStorage:', err);
    }
  };

  const updateStatus = async (id, newStatus) => {
    const updated = reservations.map((r) =>
      r.id === id ? { ...r, status: newStatus } : r
    );
    persistReservations(updated);
    await syncReservationToApi(id, { status: newStatus });
  };

  const updateGcashVerification = async (id, verificationStatus) => {
    const updated = reservations.map((r) =>
      r.id === id ? { ...r, paymentVerificationStatus: verificationStatus } : r
    );
    persistReservations(updated);
    await syncReservationToApi(id, {
      paymentVerificationStatus: verificationStatus,
      payment_verification_status: verificationStatus,
    });
  };

  const handleClearAll = async () => {
    if (window.confirm('Are you sure you want to clear all reservations?')) {
      setReservations([]);
      localStorage.removeItem('adminReservations');
      try {
        await fetch(`${API_BASE_URL}/api/reservations`, { method: 'DELETE' });
      } catch (err) {
        console.warn('Backend API unreachable; cleared localStorage:', err);
      }
    }
  };

  const getStatusBadgeClass = (status) => {
    if (status === 'Pending') return 'bg-amber-100 text-amber-700';
    if (status === 'Confirmed') return 'bg-indigo-100 text-indigo-700';
    if (status === 'Rented') return 'bg-blue-100 text-blue-700';
    if (status === 'Completed') return 'bg-emerald-100 text-emerald-700';
    return 'bg-rose-100 text-rose-700';
  };

  const renderActions = (item, mobile = false) => {
    const btnSize = mobile ? 'flex-1 min-h-[40px] px-3 py-2' : 'px-2.5 py-1.5';

    if (item.status === 'Pending') {
      return (
        <div className={`flex flex-wrap items-center gap-2 ${mobile ? 'w-full pt-1' : ''}`}>
          <button
            type="button"
            onClick={() => updateStatus(item.id, 'Confirmed')}
            className={`${btnSize} bg-emerald-50 text-emerald-600 border border-emerald-200 rounded-xl text-xs font-bold hover:bg-emerald-100 transition-colors active:scale-95`}
          >
            Approve
          </button>
          <button
            type="button"
            onClick={() => updateStatus(item.id, 'Rejected')}
            className={`${btnSize} bg-rose-50 text-rose-600 border border-rose-200 rounded-xl text-xs font-bold hover:bg-rose-100 transition-colors active:scale-95`}
          >
            Reject
          </button>
        </div>
      );
    }

    if (item.status === 'Confirmed') {
      return (
        <div className={`flex flex-wrap items-center gap-2 ${mobile ? 'w-full pt-1' : ''}`}>
          <button
            type="button"
            onClick={() => updateStatus(item.id, 'Rented')}
            className={`${btnSize} bg-indigo-50 text-indigo-600 border border-indigo-200 rounded-xl text-xs font-bold hover:bg-indigo-100 transition-colors active:scale-95`}
          >
            Mark Rented
          </button>
          <button
            type="button"
            onClick={() => updateStatus(item.id, 'Cancelled')}
            className={`${btnSize} bg-rose-50 text-rose-600 border border-rose-200 rounded-xl text-xs font-bold hover:bg-rose-100 transition-colors active:scale-95`}
          >
            Cancel
          </button>
        </div>
      );
    }

    if (item.status === 'Rented') {
      return (
        <button
          type="button"
          onClick={() => updateStatus(item.id, 'Completed')}
          className={`${
            mobile ? 'w-full min-h-[40px] px-3 py-2 mt-1' : 'px-2.5 py-1.5'
          } bg-emerald-50 text-emerald-600 border border-emerald-200 rounded-xl text-xs font-bold hover:bg-emerald-100 transition-colors active:scale-95`}
        >
          Mark Returned
        </button>
      );
    }

    return mobile ? null : <span className="text-slate-300 font-bold">—</span>;
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row font-sans">
      <AdminSidebar />

      <main className="flex-1 px-4 pt-5 pb-12 sm:p-6 md:p-8 overflow-y-auto">
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3.5 mb-5 sm:mb-8">
          <div>
            <h1 className="text-xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Reservations
            </h1>
            <p className="text-slate-500 text-xs font-semibold mt-0.5 sm:mt-1">
              Catarman Motor Rental — Management System
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            {reservations.length > 0 && (
              <button
                type="button"
                onClick={handleClearAll}
                className="min-h-[38px] px-3.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 font-bold rounded-xl text-xs transition-colors active:scale-95"
              >
                Clear All
              </button>
            )}
            <div className="flex items-center space-x-2 text-xs font-bold text-emerald-600 bg-emerald-50 px-3.5 py-1.5 rounded-full border border-emerald-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>System Online · Dec 2026</span>
            </div>
          </div>
        </header>

        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-4 sm:p-6 max-w-6xl">
          <div className="mb-4 sm:mb-6 flex justify-between items-center">
            <div>
              <h2 className="font-extrabold text-slate-800 text-base">All Reservations</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {reservations.length} live customer bookings
              </p>
            </div>
          </div>

          {reservations.length === 0 ? (
            <div className="py-12 sm:py-16 text-center text-slate-400 text-xs font-medium">
              No live reservations found. Book a ride from the customer portal to see it populate here in real time!
            </div>
          ) : (
            <>
              {/* Mobile Reservation Cards (< md) */}
              <div className="md:hidden space-y-3">
                {reservations.map((item) => {
                  const isGcash = item.paymentMethod === 'GCash';
                  const verifStatus =
                    item.paymentVerificationStatus ||
                    (isGcash ? 'Pending Verification' : 'Cash on Pickup');

                  return (
                    <article
                      key={item.id}
                      className="border border-slate-200/80 rounded-2xl p-4 bg-slate-50/60 space-y-3 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-extrabold text-indigo-600">
                              {item.id}
                            </span>
                            {item.plateNumber && (
                              <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-600 border border-indigo-100 text-[10px] font-extrabold">
                                {item.plateNumber}
                              </span>
                            )}
                          </div>
                          <h3 className="font-extrabold text-slate-800 text-sm truncate mt-1">
                            {item.customerName}
                          </h3>
                          <p className="text-[11px] text-slate-500 truncate">{item.motorcycle}</p>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold flex-shrink-0 ${getStatusBadgeClass(
                            item.status
                          )}`}
                        >
                          {item.status}
                        </span>
                      </div>

                      {isGcash && (
                        <div className="bg-sky-50/80 border border-sky-200/80 rounded-xl p-2.5 text-[11px] space-y-1">
                          <div className="flex justify-between">
                            <span className="text-slate-500">System Ref:</span>
                            <span className="font-extrabold text-slate-800">{item.systemRef || '—'}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500">GCash Ref:</span>
                            <span className="font-extrabold text-sky-700">{item.gcashRefNumber || '—'}</span>
                          </div>
                          <div className="flex items-center justify-between pt-1">
                            <span className="font-bold text-indigo-700">{verifStatus}</span>
                            <button
                              type="button"
                              onClick={() => updateGcashVerification(item.id, 'Verified (Matched)')}
                              className="px-2 py-0.5 rounded-md bg-white border border-sky-200 text-sky-700 font-bold text-[10px]"
                            >
                              ✓ Verify Ref
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-slate-200/70 text-[11px]">
                        <div>
                          <span className="text-slate-400 block font-semibold">Pickup</span>
                          <span className="font-bold text-slate-700">{item.pickupDate}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block font-semibold">Return</span>
                          <span className="font-bold text-slate-700">{item.returnDate}</span>
                        </div>
                        <div className="text-right">
                          <span className="text-slate-400 block font-semibold">Amount</span>
                          <span className="font-black text-slate-900">{item.amount}</span>
                        </div>
                      </div>

                      {renderActions(item, true)}
                    </article>
                  );
                })}
              </div>

              {/* Desktop Table (md+) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[820px]">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] font-extrabold uppercase text-slate-400">
                      <th className="py-3 px-4">ID</th>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">Motorcycle</th>
                      <th className="py-3 px-4">Schedule</th>
                      <th className="py-3 px-4">Two-Way Ref</th>
                      <th className="py-3 px-4">Amount</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="text-xs font-semibold text-slate-700 divide-y divide-slate-100">
                    {reservations.map((item) => {
                      const isGcash = item.paymentMethod === 'GCash';
                      const verifStatus =
                        item.paymentVerificationStatus ||
                        (isGcash ? 'Pending Verification' : 'Cash on Pickup');

                      return (
                        <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                          <td className="py-4 px-4 font-bold text-indigo-600">{item.id}</td>
                          <td className="py-4 px-4 font-bold text-slate-800">
                            {item.customerName}
                          </td>
                          <td className="py-4 px-4">
                            <span className="font-bold text-slate-800 block">{item.motorcycle}</span>
                            {item.plateNumber && (
                              <span className="text-[10px] font-extrabold text-indigo-600">
                                Plate: {item.plateNumber}
                              </span>
                            )}
                          </td>
                          <td className="py-4 px-4 text-slate-600">
                            <span className="block">{item.pickupDate}</span>
                            <span className="text-[11px] text-slate-400">→ {item.returnDate}</span>
                          </td>
                          <td className="py-4 px-4 space-y-1">
                            {isGcash ? (
                              <>
                                <div className="text-[11px]">
                                  <span className="text-slate-400">Sys: </span>
                                  <span className="font-extrabold text-slate-800">{item.systemRef || '—'}</span>
                                </div>
                                <div className="text-[11px]">
                                  <span className="text-slate-400">GCash: </span>
                                  <span className="font-extrabold text-sky-700">{item.gcashRefNumber || '—'}</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                                      verifStatus.includes('Verified')
                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                                    }`}
                                  >
                                    {verifStatus}
                                  </span>
                                  {!verifStatus.includes('Verified') && (
                                    <button
                                      type="button"
                                      onClick={() => updateGcashVerification(item.id, 'Verified (Matched)')}
                                      className="px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 border border-sky-200 text-[10px] font-bold hover:bg-sky-100"
                                    >
                                      ✓ Verify
                                    </button>
                                  )}
                                </div>
                              </>
                            ) : (
                              <span className="text-[11px] text-slate-400">Cash on Pickup</span>
                            )}
                          </td>
                          <td className="py-4 px-4 font-black text-slate-800">{item.amount}</td>
                          <td className="py-4 px-4">
                            <span
                              className={`px-3 py-1 rounded-full text-[11px] font-extrabold ${getStatusBadgeClass(
                                item.status
                              )}`}
                            >
                              {item.status}
                            </span>
                          </td>
                          <td className="py-4 px-4">{renderActions(item, false)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}