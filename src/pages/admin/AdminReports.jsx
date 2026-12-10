import React, { useState, useEffect } from 'react';
import AdminSidebar from '../../components/AdminSidebar';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const DEFAULT_FLEET = [
  { id: 1, name: 'Honda Click 160', status: 'Available' },
  { id: 2, name: 'Yamaha NMAX 155', status: 'Available' },
  { id: 3, name: 'Honda XR 150 CC Trail', status: 'Available' },
  { id: 4, name: 'Kawasaki Ninja 250 SL', status: 'Available' },
  { id: 5, name: 'Honda Click 125i', status: 'Available' },
  { id: 6, name: 'Yamaha YBR 125', status: 'Available' },
];

const normalizeReservation = (r) => {
  const numericAmount =
    r.totalAmount ??
    r.total_amount ??
    parseInt(String(r.amount || '0').replace(/[^0-9]/g, ''), 10) ??
    0;

  return {
    ...r,
    amount: r.amount || `₱ ${Number(numericAmount || 0).toLocaleString()}`,
    totalAmount: Number(numericAmount) || 0,
    status: r.status || 'Pending',
  };
};

export default function AdminReports() {
  const [reservations, setReservations] = useState([]);
  const [fleet, setFleet] = useState(DEFAULT_FLEET);

  useEffect(() => {
    const localReservations = (
      JSON.parse(localStorage.getItem('adminReservations')) || []
    ).map(normalizeReservation);
    setReservations(localReservations);

    const localFleet = JSON.parse(localStorage.getItem('fleetData'));
    if (Array.isArray(localFleet) && localFleet.length > 0) {
      setFleet(localFleet);
    }

    const fetchReportData = async () => {
      try {
        const [resvRes, motoRes] = await Promise.all([
          fetch(`${API_BASE_URL}/api/reservations`),
          fetch(`${API_BASE_URL}/api/motorcycles`),
        ]);

        if (resvRes.ok) {
          const dbReservations = await resvRes.json();
          if (Array.isArray(dbReservations)) {
            const normalized = dbReservations.map(normalizeReservation);
            setReservations(normalized);
            localStorage.setItem('adminReservations', JSON.stringify(normalized));
          }
        }

        if (motoRes.ok) {
          const dbFleet = await motoRes.json();
          if (Array.isArray(dbFleet) && dbFleet.length > 0) {
            setFleet(dbFleet);
            localStorage.setItem('fleetData', JSON.stringify(dbFleet));
          }
        }
      } catch (err) {
        console.warn('Backend API unreachable; using localStorage report data:', err);
      }
    };

    fetchReportData();
  }, []);

  const parseAmount = (r) => {
    if (typeof r.totalAmount === 'number' && !Number.isNaN(r.totalAmount) && r.totalAmount > 0) {
      return r.totalAmount;
    }
    return parseInt(String(r.amount || '0').replace(/[^0-9]/g, ''), 10) || 0;
  };

  const totalReservations = reservations.length;
  const confirmedCount = reservations.filter((r) => r.status === 'Confirmed').length;
  const completedCount = reservations.filter((r) => r.status === 'Completed').length;
  const cancelledCount = reservations.filter(
    (r) => r.status === 'Cancelled' || r.status === 'Rejected'
  ).length;
  const pendingCount = reservations.filter((r) => r.status === 'Pending').length;
  const rentedCount = reservations.filter((r) => r.status === 'Rented').length;

  const totalInvoiced = reservations.reduce((sum, r) => sum + parseAmount(r), 0);
  const collected = reservations
    .filter((r) => r.status === 'Completed')
    .reduce((sum, r) => sum + parseAmount(r), 0);
  const outstanding = totalInvoiced - collected;

  const totalFleetCount = fleet.length;
  const availableFleetCount = fleet.filter((b) => b.status === 'Available').length;
  const rentedFleetCount = Math.max(
    fleet.filter((b) => b.status === 'Rented').length,
    rentedCount
  );
  const maintenanceFleetCount = fleet.filter((b) => b.status === 'Maintenance').length;

  const getPercentage = (count) => {
    if (totalReservations === 0) return 0;
    return Math.round((count / totalReservations) * 100);
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row font-sans">
      <AdminSidebar />

      <main className="flex-1 px-4 pt-5 pb-12 sm:p-6 md:p-8 overflow-y-auto">
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3.5 mb-5 sm:mb-8">
          <div>
            <h1 className="text-xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Reports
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

        {/* Top Report Summaries */}
        <section
          aria-label="Summary reports"
          className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 mb-5 sm:mb-8 max-w-6xl"
        >
          {/* Reservation Summary */}
          <div className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200 shadow-xs space-y-3">
            <h2 className="font-extrabold text-slate-800 text-sm flex items-center space-x-2">
              <span>📋</span> <span>Reservation Summary</span>
            </h2>
            <div className="text-xs space-y-2 pt-2 text-slate-600">
              <div className="flex justify-between">
                <span>Total Reservations</span>
                <span className="font-bold text-slate-800">{totalReservations}</span>
              </div>
              <div className="flex justify-between">
                <span>Confirmed</span>
                <span className="font-bold text-slate-800">{confirmedCount}</span>
              </div>
              <div className="flex justify-between">
                <span>Completed</span>
                <span className="font-bold text-slate-800">{completedCount}</span>
              </div>
              <div className="flex justify-between">
                <span>Cancelled / Rejected</span>
                <span className="font-bold text-slate-800">{cancelledCount}</span>
              </div>
            </div>
          </div>

          {/* Income Report */}
          <div className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200 shadow-xs space-y-3">
            <h2 className="font-extrabold text-slate-800 text-sm flex items-center space-x-2">
              <span>💵</span> <span>Income Report</span>
            </h2>
            <div className="text-xs space-y-2 pt-2 text-slate-600">
              <div className="flex justify-between">
                <span>Total Invoiced</span>
                <span className="font-bold text-slate-800">
                  ₱ {totalInvoiced.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Collected (Paid)</span>
                <span className="font-bold text-emerald-600">
                  ₱ {collected.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Outstanding</span>
                <span className="font-bold text-rose-500">
                  ₱ {outstanding.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Transactions</span>
                <span className="font-bold text-slate-800">{totalReservations}</span>
              </div>
            </div>
          </div>

          {/* Motorcycle Utilization */}
          <div className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200 shadow-xs space-y-3">
            <h2 className="font-extrabold text-slate-800 text-sm flex items-center space-x-2">
              <span>🛵</span> <span>Motorcycle Utilization</span>
            </h2>
            <div className="text-xs space-y-2 pt-2 text-slate-600">
              <div className="flex justify-between">
                <span>Total Fleet</span>
                <span className="font-bold text-slate-800">{totalFleetCount}</span>
              </div>
              <div className="flex justify-between">
                <span>Available</span>
                <span className="font-bold text-slate-800">{availableFleetCount}</span>
              </div>
              <div className="flex justify-between">
                <span>Currently Rented</span>
                <span className="font-bold text-indigo-600">{rentedFleetCount}</span>
              </div>
              <div className="flex justify-between">
                <span>In Maintenance</span>
                <span className="font-bold text-amber-500">{maintenanceFleetCount}</span>
              </div>
            </div>
          </div>
        </section>

        {/* Status Distribution Bars */}
        <section className="bg-white rounded-3xl border border-slate-200 shadow-xs p-4 sm:p-6 max-w-6xl">
          <h2 className="font-extrabold text-slate-800 text-base mb-5 sm:mb-6">
            Reservation Status Distribution
          </h2>

          <div className="space-y-4 text-xs font-bold text-slate-600">
            <div>
              <div className="flex justify-between mb-1.5">
                <span>Pending</span>
                <span>
                  {pendingCount} ({getPercentage(pendingCount)}%)
                </span>
              </div>
              <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-amber-500 h-full transition-all duration-500"
                  style={{ width: `${getPercentage(pendingCount)}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1.5">
                <span>Confirmed</span>
                <span>
                  {confirmedCount} ({getPercentage(confirmedCount)}%)
                </span>
              </div>
              <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-indigo-600 h-full transition-all duration-500"
                  style={{ width: `${getPercentage(confirmedCount)}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1.5">
                <span>Rented</span>
                <span>
                  {rentedCount} ({getPercentage(rentedCount)}%)
                </span>
              </div>
              <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-blue-500 h-full transition-all duration-500"
                  style={{ width: `${getPercentage(rentedCount)}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1.5">
                <span>Completed</span>
                <span>
                  {completedCount} ({getPercentage(completedCount)}%)
                </span>
              </div>
              <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-emerald-500 h-full transition-all duration-500"
                  style={{ width: `${getPercentage(completedCount)}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1.5">
                <span>Cancelled / Rejected</span>
                <span>
                  {cancelledCount} ({getPercentage(cancelledCount)}%)
                </span>
              </div>
              <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-rose-500 h-full transition-all duration-500"
                  style={{ width: `${getPercentage(cancelledCount)}%` }}
                />
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}