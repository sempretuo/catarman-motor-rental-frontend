import React, { useState, useEffect } from 'react';
import AdminSidebar from '../../components/AdminSidebar';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const mapReservationsToPayments = (reservations) =>
  reservations.map((r, index) => {
    const numericAmount =
      r.totalAmount ??
      r.total_amount ??
      parseInt((r.amount || '0').replace(/[^0-9]/g, ''), 10) ??
      500;
    const method = r.paymentMethod || r.payment_method || 'Cash';
    const systemRef = r.systemRef || r.system_ref || `CMR-${100000 + index * 137}`;
    const rawGcashRef = r.gcashRefNumber || r.gcash_ref_number || '';
    const gcashRef =
      method === 'GCash' ? rawGcashRef || 'NOT PROVIDED' : 'N/A (Cash)';

    return {
      id: `PAY-00${index + 1}`,
      resId: r.id,
      systemRef,
      gcashRefNumber: gcashRef,
      gcashSenderNumber: r.gcashSenderNumber || r.gcash_sender_number || '',
      verificationStatus:
        r.paymentVerificationStatus ||
        r.payment_verification_status ||
        (method === 'GCash' ? 'Pending Verification' : 'Cash on Pickup'),
      customer: r.customerName || r.customer_name || 'Customer',
      amount: Number(numericAmount) || 0,
      method,
      status:
        r.status === 'Completed' || r.status === 'Confirmed' || r.status === 'Rented'
          ? 'Paid'
          : 'Unpaid',
      date: r.pickupDate || r.pickup_date || '2026-12-09',
    };
  });

export default function AdminPayments() {
  const [payments, setPayments] = useState([]);

  useEffect(() => {
    const localReservations = JSON.parse(localStorage.getItem('adminReservations')) || [];
    setPayments(mapReservationsToPayments(localReservations));

    const fetchPaymentsFromApi = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/reservations`);
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data)) {
          setPayments(mapReservationsToPayments(data));
          localStorage.setItem('adminReservations', JSON.stringify(data));
        }
      } catch (err) {
        console.warn('Backend API unreachable; using localStorage payments:', err);
      }
    };

    fetchPaymentsFromApi();
  }, []);

  const syncReservationVerification = async (
    resId,
    nextVerificationStatus,
    markPaid = null
  ) => {
    const reservations = JSON.parse(localStorage.getItem('adminReservations')) || [];
    let nextBookingStatus = null;

    const updatedReservations = reservations.map((r) => {
      if (r.id !== resId) return r;
      const resolvedStatus =
        markPaid === true && r.status === 'Pending'
          ? 'Confirmed'
          : markPaid === false && r.status === 'Confirmed'
          ? 'Pending'
          : r.status;
      nextBookingStatus = resolvedStatus;
      return {
        ...r,
        status: resolvedStatus,
        paymentVerificationStatus: nextVerificationStatus,
        payment_verification_status: nextVerificationStatus,
      };
    });

    localStorage.setItem('adminReservations', JSON.stringify(updatedReservations));

    setPayments((prev) =>
      prev.map((p) => {
        if (p.resId !== resId) return p;
        return {
          ...p,
          verificationStatus: nextVerificationStatus,
          status:
            markPaid === true ? 'Paid' : markPaid === false ? 'Unpaid' : p.status,
        };
      })
    );

    try {
      const payload = {
        paymentVerificationStatus: nextVerificationStatus,
        payment_verification_status: nextVerificationStatus,
      };
      if (nextBookingStatus) payload.status = nextBookingStatus;

      await fetch(`${API_BASE_URL}/api/reservations/${encodeURIComponent(resId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } catch (err) {
      console.warn('Backend API unreachable; kept payment verification in localStorage:', err);
    }
  };

  const togglePaymentStatus = async (id) => {
    const target = payments.find((p) => p.id === id);
    if (!target) return;

    const nextStatus = target.status === 'Paid' ? 'Unpaid' : 'Paid';
    const nextVerification =
      nextStatus === 'Paid' && target.method === 'GCash'
        ? 'Verified (Matched)'
        : target.verificationStatus;

    await syncReservationVerification(
      target.resId,
      nextVerification,
      nextStatus === 'Paid'
    );
  };

  const totalCollected = payments
    .filter((p) => p.status === 'Paid')
    .reduce((sum, p) => sum + p.amount, 0);
  const unpaidBalance = payments
    .filter((p) => p.status === 'Unpaid')
    .reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row font-sans">
      <AdminSidebar />

      <main className="flex-1 px-4 pt-5 pb-12 sm:p-6 md:p-8 overflow-y-auto">
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3.5 mb-5 sm:mb-8">
          <div>
            <h1 className="text-xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Payments
            </h1>
            <p className="text-slate-500 text-xs font-semibold mt-0.5 sm:mt-1">
              Catarman Motor Rental — Management System
            </p>
          </div>
          <div className="flex items-center space-x-2 text-xs font-bold text-emerald-600 bg-emerald-50 px-3.5 py-1.5 rounded-full border border-emerald-200">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>System Online · Dec 2026</span>
          </div>
        </header>

        {/* Payment Summary Cards */}
        <section
          aria-label="Payment summary"
          className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-6 mb-5 sm:mb-8 max-w-6xl"
        >
          <div className="bg-white p-4 sm:p-6 rounded-2xl border border-slate-200 shadow-xs">
            <p className="text-[10px] sm:text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">
              Total Collected
            </p>
            <h2 className="text-2xl sm:text-3xl font-black text-emerald-600 mt-1.5 sm:mt-2">
              ₱{totalCollected.toLocaleString()}
            </h2>
          </div>
          <div className="bg-white p-4 sm:p-6 rounded-2xl border border-slate-200 shadow-xs">
            <p className="text-[10px] sm:text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">
              Unpaid Balance
            </p>
            <h2 className="text-2xl sm:text-3xl font-black text-rose-500 mt-1.5 sm:mt-2">
              ₱{unpaidBalance.toLocaleString()}
            </h2>
          </div>
          <div className="bg-white p-4 sm:p-6 rounded-2xl border border-slate-200 shadow-xs">
            <p className="text-[10px] sm:text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">
              Total Transactions
            </p>
            <h2 className="text-2xl sm:text-3xl font-black text-indigo-600 mt-1.5 sm:mt-2">
              {payments.length}
            </h2>
          </div>
        </section>

        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-4 sm:p-6 max-w-6xl">
          {payments.length === 0 ? (
            <div className="py-12 sm:py-16 text-center text-slate-400 text-xs font-medium">
              No payment transactions recorded. Book a reservation to generate payment records in real time!
            </div>
          ) : (
            <>
              {/* Mobile Payment Cards (< md) */}
              <div className="md:hidden space-y-3">
                {payments.map((item) => (
                  <article
                    key={item.id}
                    className="border border-slate-200/80 rounded-2xl p-4 bg-slate-50/60 space-y-3 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[11px] font-extrabold text-indigo-600 block">
                          {item.id} · {item.resId}
                        </span>
                        <h3 className="font-extrabold text-slate-800 text-sm truncate">
                          {item.customer}
                        </h3>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold flex-shrink-0 ${
                          item.status === 'Paid'
                            ? 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                            : 'bg-rose-50 text-rose-600 border border-rose-200'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>

                    <div className="bg-white rounded-xl border border-slate-200/70 p-2.5 space-y-1 text-[11px]">
                      <div className="flex justify-between">
                        <span className="text-slate-400 font-semibold">System Ref:</span>
                        <span className="font-extrabold text-slate-800">{item.systemRef}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400 font-semibold">GCash Ref:</span>
                        <span className="font-extrabold text-sky-700">{item.gcashRefNumber}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400 font-semibold">2-Way Match:</span>
                        <span className="font-bold text-indigo-600">{item.verificationStatus}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200/70 text-[11px]">
                      <div>
                        <span className="text-slate-400 block font-semibold">Amount</span>
                        <span className="font-black text-slate-900 text-sm">
                          ₱{item.amount.toLocaleString()}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-semibold">Method</span>
                        <span className="font-bold text-indigo-600">{item.method}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-slate-400 block font-semibold">Date</span>
                        <span className="font-bold text-slate-700">{item.date}</span>
                      </div>
                    </div>

                    {item.method === 'GCash' && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            syncReservationVerification(item.resId, 'Verified (Matched)', true)
                          }
                          className="flex-1 min-h-[38px] px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100"
                        >
                          ✓ Verify GCash
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            syncReservationVerification(item.resId, 'Mismatch / Flagged', false)
                          }
                          className="flex-1 min-h-[38px] px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100"
                        >
                          ⚠ Flag Mismatch
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => togglePaymentStatus(item.id)}
                      className={`w-full min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold border transition-colors active:scale-[0.98] ${
                        item.status === 'Paid'
                          ? 'bg-rose-50 text-rose-600 border-rose-200 hover:bg-rose-100'
                          : 'bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100'
                      }`}
                    >
                      {item.status === 'Paid' ? 'Mark Unpaid' : 'Mark Paid'}
                    </button>
                  </article>
                ))}
              </div>

              {/* Desktop Table (md+) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[860px]">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] font-extrabold uppercase text-slate-400">
                      <th className="py-3 px-4">Payment / Res</th>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">Two-Way Ref (GCash)</th>
                      <th className="py-3 px-4">Amount</th>
                      <th className="py-3 px-4">Method</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Action</th>
                    </tr>
                  </thead>
                  <tbody className="text-xs font-semibold text-slate-700 divide-y divide-slate-100">
                    {payments.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-4 px-4">
                          <span className="font-bold text-indigo-600 block">{item.id}</span>
                          <span className="text-[11px] text-slate-500">{item.resId} · {item.date}</span>
                        </td>
                        <td className="py-4 px-4 font-bold text-slate-800">{item.customer}</td>
                        <td className="py-4 px-4 space-y-1">
                          <div className="text-[11px]">
                            <span className="text-slate-400">Sys: </span>
                            <span className="font-extrabold text-slate-800">{item.systemRef}</span>
                          </div>
                          <div className="text-[11px]">
                            <span className="text-slate-400">GCash: </span>
                            <span className="font-extrabold text-sky-700">{item.gcashRefNumber}</span>
                          </div>
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                              item.verificationStatus.includes('Verified')
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : item.verificationStatus.includes('Mismatch')
                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                          >
                            {item.verificationStatus}
                          </span>
                        </td>
                        <td className="py-4 px-4 font-black text-slate-800">
                          ₱{item.amount.toLocaleString()}
                        </td>
                        <td className="py-4 px-4 font-bold text-indigo-600">{item.method}</td>
                        <td className="py-4 px-4">
                          <span
                            className={`px-3 py-1 rounded-full text-[11px] font-extrabold ${
                              item.status === 'Paid'
                                ? 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                                : 'bg-rose-50 text-rose-600 border border-rose-200'
                            }`}
                          >
                            {item.status}
                          </span>
                        </td>
                        <td className="py-4 px-4 space-y-1.5">
                          {item.method === 'GCash' && (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  syncReservationVerification(item.resId, 'Verified (Matched)', true)
                                }
                                className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100"
                              >
                                ✓ Match
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  syncReservationVerification(item.resId, 'Mismatch / Flagged', false)
                                }
                                className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100"
                              >
                                ⚠ Flag
                              </button>
                            </div>
                          )}
                          <button
                            type="button"
                            onClick={() => togglePaymentStatus(item.id)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                              item.status === 'Paid'
                                ? 'bg-rose-50 text-rose-600 border-rose-200 hover:bg-rose-100'
                                : 'bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100'
                            }`}
                          >
                            {item.status === 'Paid' ? 'Mark Unpaid' : 'Mark Paid'}
                          </button>
                        </td>
                      </tr>
                    ))}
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