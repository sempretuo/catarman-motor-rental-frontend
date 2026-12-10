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
    customerName: r.customerName || r.customer_name || 'Customer',
    motorcycle: r.motorcycle || r.motorcycle_name || '',
    plateNumber: r.plateNumber || r.plate_number || '',
    pickupDate: r.pickupDate || r.pickup_date || '',
    returnDate: r.returnDate || r.return_date || '',
    securityDeposit: Number(r.securityDeposit ?? r.security_deposit ?? 500),
    depositStatus: r.depositStatus || r.deposit_status || 'Held',
    refundAmount: Number(r.refundAmount ?? r.refund_amount ?? 0),
    amount: r.amount || `₱ ${Number(numericAmount).toLocaleString()}`,
    status: r.status || 'Pending',
  };
};

const normalizeBike = (b) => ({
  ...b,
  id: b.id,
  name: b.name || '',
  plateNumber: b.plateNumber || b.plate_number || '',
  status: b.status || 'Available',
});

export default function AdminRentalReturn() {
  const [reservations, setReservations] = useState([]);
  const [fleet, setFleet] = useState([]);
  const [returnModalItem, setReturnModalItem] = useState(null);
  const [depositAction, setDepositAction] = useState('Refunded');
  const [refundAmountInput, setRefundAmountInput] = useState(500);
  const [inspectionNote, setInspectionNote] = useState('');

  useEffect(() => {
    const localReservations = (JSON.parse(localStorage.getItem('adminReservations')) || []).map(
      normalizeReservation
    );
    setReservations(localReservations);

    const localFleet = (JSON.parse(localStorage.getItem('fleetData')) || []).map(normalizeBike);
    setFleet(localFleet);

    const fetchLiveRentalData = async () => {
      try {
        const [resvRes, motoRes] = await Promise.all([
          fetch(`${API_BASE_URL}/api/reservations`),
          fetch(`${API_BASE_URL}/api/motorcycles`),
        ]);

        if (resvRes.ok) {
          const dbReservations = await resvRes.json();
          if (Array.isArray(dbReservations)) {
            const normalizedResv = dbReservations.map(normalizeReservation);
            setReservations(normalizedResv);
            localStorage.setItem('adminReservations', JSON.stringify(normalizedResv));
          }
        }

        if (motoRes.ok) {
          const dbFleet = await motoRes.json();
          if (Array.isArray(dbFleet) && dbFleet.length > 0) {
            const normalizedBikes = dbFleet.map(normalizeBike);
            setFleet(normalizedBikes);
            localStorage.setItem('fleetData', JSON.stringify(normalizedBikes));
          }
        }
      } catch (err) {
        console.warn('Backend API unreachable; using localStorage rental/return data:', err);
      }
    };

    fetchLiveRentalData();
  }, []);

  const getPlateNumber = (item) => {
    if (item.plateNumber) return item.plateNumber;
    const matched = fleet.find(
      (b) => b.name?.toLowerCase() === item.motorcycle?.toLowerCase()
    );
    return matched?.plateNumber || 'N/A';
  };

  const syncBikeStatusInFleet = async (motorcycleName, plateNumber, nextBikeStatus) => {
    const currentFleet = (JSON.parse(localStorage.getItem('fleetData')) || fleet).map(
      normalizeBike
    );
    if (currentFleet.length === 0) return;

    let matchedBikeId = null;

    const updatedFleet = currentFleet.map((bike) => {
      const matchesPlate =
        plateNumber && plateNumber !== 'N/A' && bike.plateNumber === plateNumber;
      const matchesName =
        bike.name?.toLowerCase() === motorcycleName?.toLowerCase();
      if (matchesPlate || matchesName) {
        matchedBikeId = bike.id;
        return { ...bike, status: nextBikeStatus };
      }
      return bike;
    });

    setFleet(updatedFleet);
    localStorage.setItem('fleetData', JSON.stringify(updatedFleet));

    if (matchedBikeId) {
      try {
        await fetch(`${API_BASE_URL}/api/motorcycles/${encodeURIComponent(matchedBikeId)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: nextBikeStatus }),
        });
      } catch (err) {
        console.warn('Backend API unreachable; kept bike status in localStorage:', err);
      }
    }
  };

  const handleMarkAsRented = async (item) => {
    const nextDepositStatus = item.depositStatus || 'Held';
    const updated = reservations.map((r) =>
      r.id === item.id
        ? {
            ...r,
            status: 'Rented',
            depositStatus: nextDepositStatus,
          }
        : r
    );
    setReservations(updated);
    localStorage.setItem('adminReservations', JSON.stringify(updated));

    await syncBikeStatusInFleet(item.motorcycle, getPlateNumber(item), 'Rented');

    try {
      await fetch(`${API_BASE_URL}/api/reservations/${encodeURIComponent(item.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'Rented',
          depositStatus: nextDepositStatus,
        }),
      });
    } catch (err) {
      console.warn('Backend API unreachable; kept Rented status in localStorage:', err);
    }
  };

  const openReturnModal = (item) => {
    const depositVal = item.securityDeposit ?? 500;
    setReturnModalItem(item);
    setDepositAction('Refunded');
    setRefundAmountInput(depositVal);
    setInspectionNote('');
  };

  const handleConfirmReturnAndDeposit = async (e) => {
    e.preventDefault();
    if (!returnModalItem) return;

    const depositVal = returnModalItem.securityDeposit ?? 500;
    const clampedRefund = Math.max(0, Math.min(depositVal, Number(refundAmountInput) || 0));

    let finalDepositStatus = 'Refunded';
    let finalRefundAmount = clampedRefund;

    if (depositAction === 'Forfeited') {
      finalDepositStatus = 'Forfeited';
      finalRefundAmount = 0;
    } else if (clampedRefund < depositVal) {
      finalDepositStatus = 'Refunded (Partial Deduction)';
      finalRefundAmount = clampedRefund;
    } else {
      finalDepositStatus = 'Refunded';
      finalRefundAmount = depositVal;
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const cleanNote = inspectionNote.trim();

    const updated = reservations.map((r) =>
      r.id === returnModalItem.id
        ? {
            ...r,
            status: 'Completed',
            depositStatus: finalDepositStatus,
            refundAmount: finalRefundAmount,
            refundDate: todayStr,
            returnInspectionNote: cleanNote,
          }
        : r
    );

    setReservations(updated);
    localStorage.setItem('adminReservations', JSON.stringify(updated));

    await syncBikeStatusInFleet(
      returnModalItem.motorcycle,
      getPlateNumber(returnModalItem),
      'Available'
    );

    try {
      await fetch(
        `${API_BASE_URL}/api/reservations/${encodeURIComponent(returnModalItem.id)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            status: 'Completed',
            depositStatus: finalDepositStatus,
            refundAmount: finalRefundAmount,
            refundDate: todayStr,
            returnInspectionNote: cleanNote,
          }),
        }
      );
    } catch (err) {
      console.warn('Backend API unreachable; kept Completed return in localStorage:', err);
    }

    setReturnModalItem(null);
  };

  const readyForPickup = reservations.filter((r) => r.status === 'Confirmed');
  const currentlyRented = reservations.filter((r) => r.status === 'Rented');

  const renderRentalTableOrCards = (items, emptyText, mode) => {
    if (items.length === 0) {
      return <p className="text-xs text-slate-400 font-medium py-4">{emptyText}</p>;
    }

    const isPickup = mode === 'pickup';

    return (
      <>
        {/* Mobile Cards (< md) */}
        <div className="md:hidden space-y-3">
          {items.map((item) => {
            const plate = getPlateNumber(item);
            const depositAmt = item.securityDeposit ?? 500;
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
                      <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-600 border border-indigo-100 text-[10px] font-extrabold">
                        {plate}
                      </span>
                    </div>
                    <h3 className="font-extrabold text-slate-800 text-sm truncate mt-1">
                      {item.customerName}
                    </h3>
                    <p className="text-[11px] text-slate-500 truncate">{item.motorcycle}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <span className="font-black text-slate-900 text-sm block">
                      {item.amount}
                    </span>
                    <span className="text-[10px] font-bold text-teal-600">
                      Deposit: ₱{depositAmt}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2.5 border-t border-slate-200/70 text-[11px]">
                  <div>
                    <span className="text-slate-400 block font-semibold">Pickup</span>
                    <span className="font-bold text-slate-700">{item.pickupDate}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold">Return</span>
                    <span className="font-bold text-slate-700">{item.returnDate}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => (isPickup ? handleMarkAsRented(item) : openReturnModal(item))}
                  className={`w-full min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold border transition-colors active:scale-[0.98] ${
                    isPickup
                      ? 'bg-indigo-50 text-indigo-600 border-indigo-200 hover:bg-indigo-100'
                      : 'bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100'
                  }`}
                >
                  {isPickup ? 'Mark as Rented' : 'Mark as Returned & Process Deposit'}
                </button>
              </article>
            );
          })}
        </div>

        {/* Desktop Table (md+) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-extrabold uppercase text-slate-400">
                <th className="py-3 px-4">ID</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Motorcycle &amp; Plate</th>
                <th className="py-3 px-4">Pickup</th>
                <th className="py-3 px-4">Return</th>
                <th className="py-3 px-4">Deposit</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Action</th>
              </tr>
            </thead>
            <tbody className="text-xs font-semibold text-slate-700 divide-y divide-slate-100">
              {items.map((item) => {
                const plate = getPlateNumber(item);
                const depositAmt = item.securityDeposit ?? 500;
                return (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="py-4 px-4 font-bold text-indigo-600">{item.id}</td>
                    <td className="py-4 px-4 font-bold text-slate-800">{item.customerName}</td>
                    <td className="py-4 px-4">
                      <span className="font-bold text-slate-800">{item.motorcycle}</span>
                      <span className="ml-2 px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-600 border border-indigo-100 text-[10px] font-extrabold">
                        {plate}
                      </span>
                    </td>
                    <td className="py-4 px-4">{item.pickupDate}</td>
                    <td className="py-4 px-4">{item.returnDate}</td>
                    <td className="py-4 px-4">
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-teal-50 text-teal-700 border border-teal-200">
                        ₱{depositAmt} ({item.depositStatus || 'Held'})
                      </span>
                    </td>
                    <td className="py-4 px-4 font-bold">{item.amount}</td>
                    <td className="py-4 px-4">
                      <button
                        type="button"
                        onClick={() => (isPickup ? handleMarkAsRented(item) : openReturnModal(item))}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                          isPickup
                            ? 'bg-indigo-50 text-indigo-600 border-indigo-200 hover:bg-indigo-100'
                            : 'bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100'
                        }`}
                      >
                        {isPickup ? 'Mark as Rented' : 'Mark as Returned'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </>
    );
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row font-sans">
      <AdminSidebar />

      <main className="flex-1 px-4 pt-5 pb-12 sm:p-6 md:p-8 overflow-y-auto">
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3.5 mb-5 sm:mb-8">
          <div>
            <h1 className="text-xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Rental / Return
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

        {/* Section 1: Ready for Pickup */}
        <section className="bg-white rounded-3xl border border-slate-200 shadow-xs p-4 sm:p-6 mb-5 sm:mb-8 max-w-6xl">
          <div className="flex items-center space-x-2 mb-4">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <h2 className="font-extrabold text-slate-800 text-base">
              Ready for Pickup (Confirmed)
            </h2>
          </div>

          {renderRentalTableOrCards(
            readyForPickup,
            'No reservations ready for pickup right now.',
            'pickup'
          )}
        </section>

        {/* Section 2: Currently Rented */}
        <section className="bg-white rounded-3xl border border-slate-200 shadow-xs p-4 sm:p-6 max-w-6xl">
          <div className="flex items-center space-x-2 mb-4">
            <span className="text-base">🛵</span>
            <h2 className="font-extrabold text-slate-800 text-base">Currently Rented</h2>
          </div>

          {renderRentalTableOrCards(
            currentlyRented,
            'No active rentals on the road right now.',
            'return'
          )}
        </section>

        {/* Return & Deposit Refund Modal */}
        {returnModalItem && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <form
              onSubmit={handleConfirmReturnAndDeposit}
              className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full space-y-5 shadow-2xl border border-slate-200 text-xs"
            >
              <div>
                <span className="text-[11px] font-extrabold text-indigo-600 uppercase">
                  Return Inspection &amp; Deposit Settlement
                </span>
                <h3 className="text-xl font-black text-slate-900 mt-1">
                  {returnModalItem.motorcycle} ({getPlateNumber(returnModalItem)})
                </h3>
                <p className="text-slate-500 mt-1">
                  Rider: <span className="font-bold text-slate-800">{returnModalItem.customerName}</span> · Security Deposit Held:{' '}
                  <span className="font-extrabold text-teal-600">
                    ₱{(returnModalItem.securityDeposit ?? 500).toLocaleString()}
                  </span>
                </p>
              </div>

              <div className="space-y-2">
                <label className="block text-[11px] font-extrabold text-slate-600 uppercase">
                  Deposit Decision
                </label>
                <select
                  value={depositAction}
                  onChange={(e) => {
                    const val = e.target.value;
                    const maxDep = returnModalItem.securityDeposit ?? 500;
                    setDepositAction(val);
                    if (val === 'Refunded') setRefundAmountInput(maxDep);
                    if (val === 'Forfeited') setRefundAmountInput(0);
                  }}
                  className="w-full min-h-[42px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-bold text-slate-800"
                >
                  <option value="Refunded">Refund Full Security Deposit</option>
                  <option value="Partial">Refund Partial (Deduct Minor Damage / Late Fee)</option>
                  <option value="Forfeited">Forfeit Deposit (Major Damage / Breach)</option>
                </select>
              </div>

              {depositAction !== 'Forfeited' && (
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-extrabold text-slate-600 uppercase">
                    Refund Amount (₱)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max={returnModalItem.securityDeposit ?? 500}
                    value={refundAmountInput}
                    onChange={(e) => setRefundAmountInput(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-bold text-slate-800"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-[11px] font-extrabold text-slate-600 uppercase">
                  Return Inspection Notes (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Returned clean, full tank, no scratches"
                  value={inspectionNote}
                  onChange={(e) => setInspectionNote(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setReturnModalItem(null)}
                  className="w-1/2 min-h-[42px] py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-xl transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-1/2 min-h-[42px] py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-md transition-all"
                >
                  Complete Return ✓
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}