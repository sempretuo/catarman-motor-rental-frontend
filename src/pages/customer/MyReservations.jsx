import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import CustomerSidebar from '../../components/CustomerSidebar';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const normalizeReservation = (r) => {
  const numericAmount =
    r.totalAmount ??
    r.total_amount ??
    parseInt(String(r.amount || '0').replace(/[^0-9]/g, ''), 10) ??
    0;

  return {
    ...r,
    id: r.id,
    email: r.email || r.customer_email || r.userEmail || r.user_email || '',
    customerName: r.customerName || r.customer_name || '',
    motorcycle: r.motorcycle || r.motorcycle_name || '',
    pickupDate: r.pickupDate || r.pickup_date || '',
    returnDate: r.returnDate || r.return_date || '',
    amount: r.amount || `₱ ${Number(numericAmount || 0).toLocaleString()}`,
    status: r.status || 'Pending',
  };
};

export default function MyReservations() {
  const [user, setUser] = useState({ fullName: '', email: '' });
  const [myReservations, setMyReservations] = useState([]);

  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem('currentUser'));
    if (storedUser) setUser(storedUser);

    const allReservations = (JSON.parse(localStorage.getItem('adminReservations')) || []).map(
      normalizeReservation
    );

    const filterForUser = (list) => {
      if (!storedUser?.email && !storedUser?.fullName) return list;
      return list.filter(
        (r) =>
          (storedUser?.email && r.email?.toLowerCase() === storedUser.email.toLowerCase()) ||
          (storedUser?.fullName &&
            r.customerName?.toLowerCase() === storedUser.fullName.toLowerCase())
      );
    };

    setMyReservations(filterForUser(allReservations));

    const fetchUserReservations = async () => {
      try {
        const query = storedUser?.email
          ? `?email=${encodeURIComponent(storedUser.email)}`
          : '';
        const res = await fetch(`${API_BASE_URL}/api/reservations${query}`);
        if (!res.ok) return;

        const data = await res.json();
        if (Array.isArray(data)) {
          const normalized = data.map(normalizeReservation);
          setMyReservations(filterForUser(normalized));
        }
      } catch (err) {
        console.warn('Backend API unreachable; using localStorage reservations:', err);
      }
    };

    fetchUserReservations();
  }, []);

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'Pending':
        return 'bg-amber-100 text-amber-700';
      case 'Confirmed':
        return 'bg-indigo-100 text-indigo-700';
      case 'Rented':
        return 'bg-blue-100 text-blue-700';
      case 'Completed':
        return 'bg-emerald-100 text-emerald-700';
      default:
        return 'bg-rose-100 text-rose-700';
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row font-sans">
      <CustomerSidebar />

      <main className="flex-1 px-4 pt-5 pb-24 sm:p-6 md:p-8 overflow-y-auto">
        <header className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3.5 mb-5 sm:mb-8">
          <div>
            <h1 className="text-xl sm:text-3xl font-black text-slate-900 tracking-tight">
              My Reservations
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

        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-4 sm:p-6 max-w-5xl">
          <h2 className="font-extrabold text-slate-800 text-base mb-4 sm:mb-6">
            My Reservations
          </h2>

          {myReservations.length === 0 ? (
            <div className="py-10 sm:py-12 text-center text-slate-400 text-xs font-medium">
              No active reservations found. Click{' '}
              <Link to="/customer/make-reservation" className="font-bold text-indigo-600 underline">
                + New Reservation
              </Link>{' '}
              to book a ride!
            </div>
          ) : (
            <>
              {/* Mobile Card List (< md) */}
              <div className="md:hidden space-y-3">
                {myReservations.map((item) => (
                  <article
                    key={item.id}
                    className="border border-slate-200/80 rounded-2xl p-4 bg-slate-50/60 space-y-2.5 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[11px] font-extrabold text-indigo-600 block">
                          {item.id}
                        </span>
                        <h3 className="font-extrabold text-slate-800 text-sm truncate">
                          {item.motorcycle}
                        </h3>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold flex-shrink-0 ${getStatusBadgeClass(
                          item.status
                        )}`}
                      >
                        {item.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/70 text-[11px]">
                      <div>
                        <span className="text-slate-400 block font-semibold">Pickup</span>
                        <span className="font-bold text-slate-700">{item.pickupDate}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-semibold">Return</span>
                        <span className="font-bold text-slate-700">{item.returnDate}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-200/70">
                      <span className="text-[11px] text-slate-400 font-semibold">Total Amount</span>
                      <span className="font-black text-slate-900 text-sm">{item.amount}</span>
                    </div>
                  </article>
                ))}
              </div>

              {/* Desktop Table (md+) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] font-extrabold uppercase text-slate-400">
                      <th className="py-3 px-4">Reservation ID</th>
                      <th className="py-3 px-4">Motorcycle</th>
                      <th className="py-3 px-4">Pickup</th>
                      <th className="py-3 px-4">Return</th>
                      <th className="py-3 px-4">Amount</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="text-xs font-semibold text-slate-700 divide-y divide-slate-100">
                    {myReservations.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-4 px-4 font-bold text-indigo-600">{item.id}</td>
                        <td className="py-4 px-4 font-bold text-slate-800">{item.motorcycle}</td>
                        <td className="py-4 px-4 text-slate-600">{item.pickupDate}</td>
                        <td className="py-4 px-4 text-slate-600">{item.returnDate}</td>
                        <td className="py-4 px-4 font-bold text-slate-800">{item.amount}</td>
                        <td className="py-4 px-4">
                          <span
                            className={`px-3 py-1 rounded-full text-[11px] font-extrabold ${getStatusBadgeClass(
                              item.status
                            )}`}
                          >
                            {item.status}
                          </span>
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