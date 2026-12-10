import React, { useState, useEffect } from 'react';
import AdminSidebar from '../../components/AdminSidebar';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const buildCustomersFromReservations = (reservations = []) => {
  const uniqueMap = new Map();

  reservations.forEach((r) => {
    const customerName = (r.customerName || r.customer_name || '').trim();
    if (!customerName) return;

    const email =
      r.email ||
      `${customerName.toLowerCase().replace(/[^a-z0-9]+/g, '')}@gmail.com`;
    const key = email.toLowerCase();

    if (!uniqueMap.has(key)) {
      const createdDate = r.created_at
        ? String(r.created_at).slice(0, 10)
        : r.pickupDate || r.pickup_date || '2026-10-01';

      uniqueMap.set(key, {
        id: uniqueMap.size + 1,
        name: customerName,
        email,
        phone: r.phone || '09123456789',
        joined: createdDate,
        rentals: 1,
        status: r.customerStatus || 'Active',
      });
    } else {
      const existing = uniqueMap.get(key);
      existing.rentals += 1;
    }
  });

  return Array.from(uniqueMap.values());
};

export default function AdminCustomers() {
  const [customers, setCustomers] = useState([]);

  useEffect(() => {
    const localReservations = JSON.parse(localStorage.getItem('adminReservations')) || [];
    setCustomers(buildCustomersFromReservations(localReservations));

    const fetchCustomersFromApi = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/reservations`);
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data)) {
          setCustomers(buildCustomersFromReservations(data));
          localStorage.setItem('adminReservations', JSON.stringify(data));
        }
      } catch (err) {
        console.warn('Backend API unreachable; using localStorage customer records:', err);
      }
    };

    fetchCustomersFromApi();
  }, []);

  const toggleStatus = async (id) => {
    const target = customers.find((c) => c.id === id);
    if (!target) return;

    const nextStatus = target.status === 'Active' ? 'Inactive' : 'Active';

    setCustomers((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status: nextStatus } : c))
    );

    try {
      await fetch(`${API_BASE_URL}/api/customers/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: target.email, status: nextStatus }),
      });
    } catch (err) {
      console.warn('Backend API unreachable; kept customer status in React state:', err);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row font-sans">
      <AdminSidebar />

      <main className="flex-1 px-4 pt-5 pb-12 sm:p-6 md:p-8 overflow-y-auto">
        <header className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-5 sm:mb-8">
          <div>
            <h1 className="text-xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Customers
            </h1>
            <p className="text-slate-500 text-xs font-semibold mt-0.5 sm:mt-1">
              Catarman Motor Rental — Management System
            </p>
          </div>
          <div className="self-start sm:self-auto flex items-center space-x-2 text-xs font-bold text-emerald-600 bg-emerald-50 px-3.5 py-1.5 rounded-full border border-emerald-200">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>System Online · Dec 2026</span>
          </div>
        </header>

        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-4 sm:p-6 max-w-6xl">
          <div className="mb-4 sm:mb-6">
            <h2 className="font-extrabold text-slate-800 text-base">Customer List</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {customers.length} active customer profiles recorded from live bookings
            </p>
          </div>

          {customers.length === 0 ? (
            <div className="py-12 sm:py-16 text-center text-slate-400 text-xs font-medium">
              No customer profiles found. Submit a reservation from the customer portal to populate this directory in real time!
            </div>
          ) : (
            <>
              {/* Mobile Customer Cards (< md) */}
              <div className="md:hidden space-y-3">
                {customers.map((item) => (
                  <article
                    key={item.id}
                    className="border border-slate-200/80 rounded-2xl p-4 bg-slate-50/60 space-y-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-sm flex-shrink-0">
                          {item.name.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-extrabold text-slate-800 text-sm truncate">
                            {item.name}
                          </h3>
                          <p className="text-[11px] text-slate-500 truncate">{item.email}</p>
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold flex-shrink-0 ${
                          item.status === 'Active'
                            ? 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                            : 'bg-slate-100 text-slate-400'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-slate-200/70 text-[11px]">
                      <div>
                        <span className="text-slate-400 block font-semibold">Phone</span>
                        <span className="font-bold text-slate-700">{item.phone}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-semibold">Joined</span>
                        <span className="font-bold text-slate-700">{item.joined}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-slate-400 block font-semibold">Rentals</span>
                        <span className="font-extrabold text-slate-800">{item.rentals}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleStatus(item.id)}
                      className={`w-full min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold border transition-colors active:scale-[0.98] ${
                        item.status === 'Active'
                          ? 'bg-rose-50 text-rose-600 border-rose-200 hover:bg-rose-100'
                          : 'bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100'
                      }`}
                    >
                      {item.status === 'Active' ? 'Deactivate Account' : 'Activate Account'}
                    </button>
                  </article>
                ))}
              </div>

              {/* Desktop Table (md+) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] font-extrabold uppercase text-slate-400">
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">Email</th>
                      <th className="py-3 px-4">Phone</th>
                      <th className="py-3 px-4">Joined</th>
                      <th className="py-3 px-4">Total Rentals</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Action</th>
                    </tr>
                  </thead>
                  <tbody className="text-xs font-semibold text-slate-700 divide-y divide-slate-100">
                    {customers.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-4 px-4 flex items-center space-x-3">
                          <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold">
                            {item.name.charAt(0)}
                          </div>
                          <span className="font-bold text-slate-800">{item.name}</span>
                        </td>
                        <td className="py-4 px-4 text-slate-600">{item.email}</td>
                        <td className="py-4 px-4 text-slate-600">{item.phone}</td>
                        <td className="py-4 px-4 text-slate-600">{item.joined}</td>
                        <td className="py-4 px-4 font-bold text-slate-800 text-center">
                          {item.rentals}
                        </td>
                        <td className="py-4 px-4">
                          <span
                            className={`px-3 py-1 rounded-full text-[11px] font-extrabold ${
                              item.status === 'Active'
                                ? 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                                : 'bg-slate-100 text-slate-400'
                            }`}
                          >
                            {item.status}
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          <button
                            type="button"
                            onClick={() => toggleStatus(item.id)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                              item.status === 'Active'
                                ? 'bg-rose-50 text-rose-600 border-rose-200 hover:bg-rose-100'
                                : 'bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100'
                            }`}
                          >
                            {item.status === 'Active' ? 'Deactivate' : 'Activate'}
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