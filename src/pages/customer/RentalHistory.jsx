import React, { useState, useEffect } from 'react';
import CustomerSidebar from '../../components/CustomerSidebar';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const DEFAULT_FLEET = [
  { id: 1, name: 'Honda Click 160', plateNumber: '742-ABC', category: 'scooter', power: '160 cc', price: 450, image: '/motorcycles/honda-click-160.jpg' },
  { id: 2, name: 'Yamaha NMAX 155', plateNumber: '819-DEF', category: 'maxi-scooter', power: '155 cc', price: 900, image: '/motorcycles/yamaha-nmax.jpg' },
  { id: 3, name: 'Honda XR 150 CC Trail', plateNumber: '504-GHI', category: 'dual sport motorcycle', power: '149 cc', price: 650, image: '/motorcycles/honda-xr.jpg' },
  { id: 4, name: 'Kawasaki Ninja 250 SL', plateNumber: '928-JKL', category: 'sport bike', power: '250 cc', price: 1000, image: '/motorcycles/kawasaki-ninja.jpg' },
  { id: 5, name: 'Honda Click 125i', plateNumber: '361-MNO', category: 'scooter', power: '125 cc', price: 450, image: '/motorcycles/honda-click-125i.jpg' },
  { id: 6, name: 'Yamaha YBR 125', plateNumber: '675-PQR', category: 'motorcycle', power: '125 cc', price: 700, image: '/motorcycles/yamaha-ybr-125.jpg' },
];

const normalizeBike = (bike, idx = 0) => {
  const fallback = DEFAULT_FLEET[idx % DEFAULT_FLEET.length];
  return {
    ...fallback,
    ...bike,
    id: bike.id ?? fallback.id,
    name: bike.name || fallback.name,
    plateNumber: (
      bike.plateNumber ||
      bike.plate_number ||
      fallback.plateNumber ||
      'N/A'
    ).toUpperCase(),
    category: bike.category || fallback.category,
    power: bike.power || fallback.power,
    price: Number(bike.price ?? bike.daily_rate ?? fallback.price) || 450,
    image: bike.image || bike.image_url || fallback.image,
  };
};

const normalizeReservation = (r) => ({
  ...r,
  id: r.id,
  email: r.email || r.customer_email || r.userEmail || r.user_email || '',
  motorcycle: r.motorcycle || r.motorcycle_name || '',
  plateNumber: r.plateNumber || r.plate_number || '',
  pickupDate: r.pickupDate || r.pickup_date || '',
  returnDate: r.returnDate || r.return_date || '',
  dailyRate: r.dailyRate ?? r.daily_rate,
  days: r.days,
  rentalSubtotal: r.rentalSubtotal ?? r.rental_subtotal,
  reservationFee: r.reservationFee ?? r.reservation_fee,
  securityDeposit: r.securityDeposit ?? r.security_deposit,
  depositStatus: r.depositStatus || r.deposit_status,
  refundAmount: r.refundAmount ?? r.refund_amount,
  totalAmount: r.totalAmount ?? r.total_amount,
  status: r.status || 'Pending',
});

export default function RentalHistory() {
  const [rentals, setRentals] = useState([]);
  const [fleet, setFleet] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    const storedFleet = (JSON.parse(localStorage.getItem('fleetData')) || DEFAULT_FLEET).map(
      normalizeBike
    );
    setFleet(storedFleet);

    const user = JSON.parse(localStorage.getItem('currentUser'));
    setCurrentUser(user);

    const allReservations = (JSON.parse(localStorage.getItem('adminReservations')) || []).map(
      normalizeReservation
    );

    const filterUserRentals = (list) => {
      if (!user || !user.email) return [];
      return list.filter(
        (r) =>
          r.email?.toLowerCase() === user.email.toLowerCase() ||
          r.userEmail?.toLowerCase() === user.email.toLowerCase()
      );
    };

    setRentals(filterUserRentals(allReservations));

    const fetchRentalHistoryData = async () => {
      try {
        const requests = [fetch(`${API_BASE_URL}/api/motorcycles`)];
        if (user && user.email) {
          requests.push(
            fetch(`${API_BASE_URL}/api/reservations?email=${encodeURIComponent(user.email)}`)
          );
        }

        const [motoRes, resvRes] = await Promise.all(requests);

        if (motoRes && motoRes.ok) {
          const dbFleet = await motoRes.json();
          if (Array.isArray(dbFleet) && dbFleet.length > 0) {
            const normalizedFleet = dbFleet.map(normalizeBike);
            setFleet(normalizedFleet);
            localStorage.setItem('fleetData', JSON.stringify(normalizedFleet));
          }
        }

        if (resvRes && resvRes.ok && user && user.email) {
          const dbRentals = await resvRes.json();
          if (Array.isArray(dbRentals)) {
            const normalized = dbRentals.map(normalizeReservation);
            setRentals(filterUserRentals(normalized));
          }
        }
      } catch (err) {
        console.warn('Backend API unreachable; using localStorage rental history:', err);
      }
    };

    fetchRentalHistoryData();
  }, []);

  const calculateRentalDetails = (item) => {
    const match = fleet.find(
      (b) => b.name?.toLowerCase() === item.motorcycle?.toLowerCase()
    );
    const dailyRate = Number(item.dailyRate ?? match?.price) || 450;
    let days = Number(item.days) || 1;
    if (!item.days && item.pickupDate && item.returnDate) {
      const start = new Date(item.pickupDate);
      const end = new Date(item.returnDate);
      const diffTime = Math.abs(end - start);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      days = diffDays > 0 ? diffDays : 1;
    }

    const rentalSubtotal = Number(item.rentalSubtotal ?? days * dailyRate);
    const reservationFee = Number(item.reservationFee ?? 150);
    const securityDeposit = Number(item.securityDeposit ?? 500);
    const calculatedTotal = Number(
      item.totalAmount ?? rentalSubtotal + reservationFee + securityDeposit
    );

    const isCompleted = item.status === 'Completed' || item.status === 'Returned';
    const isCancelled = item.status === 'Cancelled';

    const depositStatus =
      item.depositStatus ||
      (isCompleted ? 'Refunded' : isCancelled ? 'Refunded (Less Res. Fee)' : 'Held');

    const refundAmount =
      item.refundAmount !== undefined && item.refundAmount !== null
        ? Number(item.refundAmount)
        : isCompleted || isCancelled
        ? securityDeposit
        : 0;

    return {
      image: match ? match.image : '/motorcycles/honda-click-160.jpg',
      plateNumber: (item.plateNumber || match?.plateNumber || 'N/A').toUpperCase(),
      category: match ? match.category : 'scooter',
      power: match ? match.power : '160 cc',
      dailyRate,
      days,
      rentalSubtotal,
      reservationFee,
      securityDeposit,
      calculatedTotal,
      depositStatus,
      refundAmount,
    };
  };

  const completedRentals = rentals.filter(
    (r) => r.status === 'Completed' || r.status === 'Returned'
  );
  const completedCount = completedRentals.length;
  const cancelledCount = rentals.filter((r) => r.status === 'Cancelled').length;

  const totalAmountSpent = completedRentals.reduce((acc, curr) => {
    const details = calculateRentalDetails(curr);
    // Net spent excludes refunded security deposit
    return acc + (details.rentalSubtotal + details.reservationFee);
  }, 0);

  const totalDepositsRefunded = rentals.reduce((acc, curr) => {
    const details = calculateRentalDetails(curr);
    return acc + (details.depositStatus.startsWith('Refunded') ? details.refundAmount : 0);
  }, 0);

  const toggleExpand = (id) => {
    setExpandedId(expandedId === id ? null : id);
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row font-sans">
      <CustomerSidebar />
      <main className="flex-1 p-4 sm:p-6 md:p-8 overflow-y-auto">
        <header className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Rental History
            </h1>
            <p className="text-slate-500 text-xs font-semibold mt-1">
              Welcome back, {currentUser?.fullName || 'Rider'}!
            </p>
          </div>
        </header>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-8 max-w-6xl">
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-[11px] font-extrabold uppercase">
                Completed Rentals
              </p>
              <h3 className="text-2xl sm:text-3xl font-black text-emerald-600 mt-1">
                {completedCount}
              </h3>
            </div>
            <div className="w-11 h-11 bg-emerald-50 text-emerald-500 rounded-2xl flex items-center justify-center text-lg border border-emerald-100">
              ✓
            </div>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-[11px] font-extrabold uppercase">
                Net Rental Spent
              </p>
              <h3 className="text-2xl sm:text-3xl font-black text-indigo-600 mt-1">
                ₱ {totalAmountSpent.toLocaleString()}
              </h3>
            </div>
            <div className="w-11 h-11 bg-indigo-50 text-indigo-500 rounded-2xl flex items-center justify-center text-lg border border-indigo-100">
              💳
            </div>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-[11px] font-extrabold uppercase">
                Deposits Refunded
              </p>
              <h3 className="text-2xl sm:text-3xl font-black text-teal-600 mt-1">
                ₱ {totalDepositsRefunded.toLocaleString()}
              </h3>
            </div>
            <div className="w-11 h-11 bg-teal-50 text-teal-600 rounded-2xl flex items-center justify-center text-lg border border-teal-100">
              ↩️
            </div>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-[11px] font-extrabold uppercase">Cancelled</p>
              <h3 className="text-2xl sm:text-3xl font-black text-rose-500 mt-1">
                {cancelledCount}
              </h3>
            </div>
            <div className="w-11 h-11 bg-rose-50 text-rose-500 rounded-2xl flex items-center justify-center text-lg border border-rose-100">
              ✕
            </div>
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-4 sm:p-6 max-w-6xl">
          <div className="border-b border-slate-100 pb-4 mb-4">
            <h3 className="font-extrabold text-slate-800 text-sm">
              Rental History &amp; Deposit Receipts
            </h3>
            <p className="text-[11px] text-slate-400 font-semibold mt-0.5">
              {rentals.length} records · click any row to view itemized fees &amp; deposit refund status
            </p>
          </div>

          {rentals.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs font-semibold">
              No rental history records found for this account.
            </div>
          ) : (
            <div className="space-y-3">
              {rentals.map((item) => {
                const details = calculateRentalDetails(item);
                const isExpanded = expandedId === item.id;
                const isCompleted = item.status === 'Completed' || item.status === 'Returned';
                const isCancelled = item.status === 'Cancelled';
                const isRented = item.status === 'Rented' || item.status === 'Active';
                const isPending =
                  !item.status || item.status === 'Pending' || item.status === 'Confirmed';

                return (
                  <div
                    key={item.id}
                    className="border border-slate-200 rounded-2xl overflow-hidden transition-all bg-white"
                  >
                    <div
                      onClick={() => toggleExpand(item.id)}
                      className="p-4 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 text-xs cursor-pointer hover:bg-slate-50/80 transition-colors"
                    >
                      <div className="flex items-center space-x-3 sm:space-x-4">
                        <img
                          src={details.image}
                          alt={item.motorcycle}
                          className="w-14 h-10 object-contain rounded-lg bg-white border border-slate-100 p-0.5"
                          onError={(e) => {
                            e.target.src = '/motorcycles/honda-click-160.jpg';
                          }}
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-slate-800 text-sm">
                              {item.motorcycle}
                            </h4>
                            <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-600 border border-indigo-100 text-[10px] font-extrabold">
                              {details.plateNumber}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            {item.id} · Booked {item.pickupDate || '2026-12-07'}
                          </p>
                        </div>
                      </div>

                      <div className="hidden lg:flex items-center space-x-8 text-slate-600 font-medium text-xs">
                        <span>
                          {item.pickupDate} → {item.returnDate}
                        </span>
                        <span>{details.days}d</span>
                        <span className="font-black text-indigo-600">
                          ₱ {details.calculatedTotal.toLocaleString()} paid
                        </span>
                      </div>

                      <div className="flex items-center space-x-2.5 ml-auto sm:ml-0">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold border ${
                            details.depositStatus.startsWith('Refunded')
                              ? 'bg-teal-50 text-teal-700 border-teal-200'
                              : details.depositStatus === 'Forfeited'
                              ? 'bg-rose-50 text-rose-600 border-rose-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          Deposit: {details.depositStatus}
                        </span>

                        <span
                          className={`px-3 py-1 rounded-full text-[11px] font-extrabold border ${
                            isCompleted
                              ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                              : isCancelled
                              ? 'bg-rose-50 text-rose-600 border-rose-200'
                              : isRented
                              ? 'bg-sky-50 text-sky-600 border-sky-200'
                              : 'bg-amber-50 text-amber-600 border-amber-200'
                          }`}
                        >
                          {item.status || 'Pending'}
                        </span>
                        <span className="text-slate-400 font-bold">
                          {isExpanded ? '▲' : '▼'}
                        </span>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="bg-slate-50/70 border-t border-slate-200 p-5 sm:p-6 space-y-6">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
                          <h4 className="font-black text-slate-800 text-sm">
                            Official Rental &amp; Deposit Receipt — {item.id}
                          </h4>
                          <span
                            className={`text-xs font-extrabold flex items-center space-x-1 ${
                              isCancelled
                                ? 'text-rose-500'
                                : isPending
                                ? 'text-amber-600'
                                : 'text-emerald-600'
                            }`}
                          >
                            <span>{isCancelled ? '✕' : isPending ? '⏳' : '✓'}</span>
                            <span>
                              {isCancelled
                                ? 'Reservation Cancelled'
                                : isPending
                                ? 'Awaiting Admin Approval'
                                : isRented
                                ? 'Currently Rented'
                                : 'Rental Completed'}
                            </span>
                          </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                          <div className="space-y-2.5 bg-white p-5 rounded-2xl border border-slate-200">
                            <h5 className="font-extrabold text-slate-400 uppercase text-[10px] mb-2">
                              Motorcycle &amp; Schedule
                            </h5>
                            <div className="flex justify-between">
                              <span className="text-slate-500">Motorcycle</span>
                              <span className="font-bold text-slate-800">{item.motorcycle}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-500">Plate Number</span>
                              <span className="font-extrabold text-indigo-600">
                                {details.plateNumber}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-500">Pick-up Date</span>
                              <span className="font-bold text-slate-800">{item.pickupDate}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-500">Return Date</span>
                              <span className="font-bold text-slate-800">{item.returnDate}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-500">Duration</span>
                              <span className="font-bold text-slate-800">
                                {details.days} day(s)
                              </span>
                            </div>
                          </div>

                          <div className="space-y-2.5 bg-white p-5 rounded-2xl border border-slate-200">
                            <h5 className="font-extrabold text-slate-400 uppercase text-[10px] mb-2">
                              Fees, Deposit &amp; Refund Breakdown
                            </h5>
                            <div className="flex justify-between text-slate-600">
                              <span>
                                Rental Fee (₱{details.dailyRate} × {details.days}d)
                              </span>
                              <span className="font-bold">
                                ₱ {details.rentalSubtotal.toLocaleString()}
                              </span>
                            </div>
                            <div className="flex justify-between text-slate-600">
                              <span>Reservation Fee (Booking Lock)</span>
                              <span className="font-bold">
                                ₱ {details.reservationFee.toLocaleString()}
                              </span>
                            </div>
                            <div className="flex justify-between text-slate-600 border-b border-slate-100 pb-2.5">
                              <span>Refundable Security Deposit</span>
                              <span className="font-bold">
                                ₱ {details.securityDeposit.toLocaleString()}
                              </span>
                            </div>
                            <div className="flex justify-between pt-1 text-sm font-black text-slate-900">
                              <span>Total Paid</span>
                              <span className="text-indigo-600">
                                ₱ {details.calculatedTotal.toLocaleString()}
                              </span>
                            </div>
                            <div className="flex justify-between pt-2 border-t border-dashed border-slate-200 text-xs">
                              <span className="font-bold text-slate-600">
                                Deposit Refund Status
                              </span>
                              <span
                                className={`font-extrabold ${
                                  details.depositStatus.startsWith('Refunded')
                                    ? 'text-teal-600'
                                    : details.depositStatus === 'Forfeited'
                                    ? 'text-rose-600'
                                    : 'text-amber-600'
                                }`}
                              >
                                {details.depositStatus}{' '}
                                {details.refundAmount > 0
                                  ? `(₱${details.refundAmount.toLocaleString()})`
                                  : ''}
                              </span>
                            </div>
                          </div>
                        </div>

                        {isCancelled ? (
                          <div className="bg-rose-50 border border-rose-200 text-rose-700 p-4 rounded-2xl text-xs font-bold">
                            Reservation cancelled — ₱{details.reservationFee} reservation fee
                            retained; ₱{details.securityDeposit} security deposit refunded.
                          </div>
                        ) : isPending ? (
                          <div className="bg-amber-50 border border-amber-200 text-amber-800 p-4 rounded-2xl text-xs font-bold">
                            Pending Approval — Your ₱{details.securityDeposit} security deposit is
                            held and fully refundable upon safe return of the motorcycle.
                          </div>
                        ) : isRented ? (
                          <div className="bg-sky-50 border border-sky-200 text-sky-800 p-4 rounded-2xl text-xs font-bold">
                            Active Rental — ₱{details.securityDeposit} security deposit is
                            currently held and will be refunded once the unit ({details.plateNumber})
                            is returned and inspected.
                          </div>
                        ) : (
                          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-2xl text-xs font-bold flex items-center space-x-3">
                            <span className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center text-xs">
                              ✓
                            </span>
                            <div>
                              <p>
                                Motorcycle Returned &amp; Security Deposit Refunded (₱
                                {details.refundAmount.toLocaleString()})
                              </p>
                              <p className="text-[11px] font-normal text-emerald-700 mt-0.5">
                                Returned on {item.returnDate}. Thank you for riding with
                                CatarmanMoto!
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}