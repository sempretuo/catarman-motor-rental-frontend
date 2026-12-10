import React, { useState, useEffect } from 'react';
import AdminSidebar from '../../components/AdminSidebar';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

export const DEFAULT_FLEET = [
  { id: 1, name: 'Honda Click 160', plateNumber: '742-ABC', category: 'scooter', power: '160 cc power', price: 450, status: 'Available', image: '/motorcycles/honda-click-160.jpg' },
  { id: 2, name: 'Yamaha NMAX 155', plateNumber: '819-DEF', category: 'maxi-scooter', power: '155 cc power', price: 900, status: 'Available', image: '/motorcycles/yamaha-nmax.jpg' },
  { id: 3, name: 'Honda XR 150 CC Trail', plateNumber: '504-GHI', category: 'sport', power: '149 cc power', price: 650, status: 'Available', image: '/motorcycles/honda-xr.jpg' },
  { id: 4, name: 'Kawasaki Ninja 250 SL', plateNumber: '928-JKL', category: 'sport', power: '250 cc power', price: 1000, status: 'Available', image: '/motorcycles/kawasaki-ninja.jpg' },
  { id: 5, name: 'Honda Click 125i', plateNumber: '361-MNO', category: 'scooter', power: '125 cc power', price: 450, status: 'Available', image: '/motorcycles/honda-click-125i.jpg' },
  { id: 6, name: 'Yamaha YBR 125', plateNumber: '675-PQR', category: 'motorcycles', power: '125 cc power', price: 700, status: 'Available', image: '/motorcycles/yamaha-ybr-125.jpg' },
];

const normalizeMotorcycle = (bike, idx = 0) => {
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
      'PENDING-PLATE'
    ).toUpperCase(),
    brand: bike.brand || fallback.brand || 'Honda',
    category: bike.category || fallback.category,
    power: bike.power || fallback.power,
    year: bike.year || bike.model_year || fallback.year || '2024',
    price: Number(bike.price ?? bike.daily_rate ?? fallback.price) || 450,
    status: bike.status || 'Available',
    image: bike.image || bike.image_url || fallback.image,
  };
};

export default function AdminMotorcycles() {
  const [fleet, setFleet] = useState([]);

  // Edit State
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    name: '',
    plateNumber: '',
    brand: '',
    category: '',
    power: '',
    year: '',
    price: 0,
    image: '',
  });

  // Add Motorcycle Drawer State
  const [isAdding, setIsAdding] = useState(false);
  const [addForm, setAddForm] = useState({
    name: '',
    plateNumber: '',
    brand: 'Honda',
    category: 'scooter',
    power: '150',
    year: '2024',
    price: 500,
    status: 'Available',
    image: '',
  });

  // Delete Modal State
  const [deleteModalBike, setDeleteModalBike] = useState(null);

  useEffect(() => {
    const savedFleet = JSON.parse(localStorage.getItem('fleetData'));
    const initialFleet =
      Array.isArray(savedFleet) && savedFleet.length > 0
        ? savedFleet.map(normalizeMotorcycle)
        : DEFAULT_FLEET.map(normalizeMotorcycle);

    setFleet(initialFleet);
    localStorage.setItem('fleetData', JSON.stringify(initialFleet));

    const fetchFleetFromApi = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/motorcycles`);
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          const normalizedDb = data.map(normalizeMotorcycle);
          setFleet(normalizedDb);
          localStorage.setItem('fleetData', JSON.stringify(normalizedDb));
        }
      } catch (err) {
        console.warn('Backend API unreachable; using localStorage fleet:', err);
      }
    };

    fetchFleetFromApi();
  }, []);

  const saveFleetToStorage = (updatedFleet) => {
    setFleet(updatedFleet);
    localStorage.setItem('fleetData', JSON.stringify(updatedFleet));
  };

  const syncBikePatch = async (id, payload) => {
    try {
      await fetch(`${API_BASE_URL}/api/motorcycles/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } catch (err) {
      console.warn('Backend API unreachable; kept motorcycle update in localStorage:', err);
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    const updated = fleet.map((b) => (b.id === id ? { ...b, status: newStatus } : b));
    saveFleetToStorage(updated);
    await syncBikePatch(id, { status: newStatus });
  };

  const handleFileUpload = (e, formType) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (formType === 'edit') {
          setEditForm((prev) => ({ ...prev, image: reader.result }));
        } else {
          setAddForm((prev) => ({ ...prev, image: reader.result }));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleStartEdit = (bike) => {
    setEditingId(bike.id);
    setEditForm({
      name: bike.name,
      plateNumber: bike.plateNumber || '',
      brand: bike.brand || 'Honda',
      category: bike.category,
      power: bike.power,
      year: bike.year || '2023',
      price: bike.price,
      image: bike.image || '',
    });
  };

  const handleSaveEdit = async (id) => {
    const cleanPlate = (editForm.plateNumber || 'PENDING-PLATE').toUpperCase();
    const numericPrice = Number(editForm.price);
    const resolvedImage = editForm.image || '/vespa-blue.png';

    const updated = fleet.map((b) =>
      b.id === id
        ? {
            ...b,
            name: editForm.name,
            plateNumber: cleanPlate,
            brand: editForm.brand,
            category: editForm.category,
            power: editForm.power,
            year: editForm.year,
            price: numericPrice,
            image: resolvedImage,
          }
        : b
    );
    saveFleetToStorage(updated);
    setEditingId(null);

    await syncBikePatch(id, {
      name: editForm.name,
      plateNumber: cleanPlate,
      brand: editForm.brand,
      category: editForm.category,
      power: editForm.power,
      year: editForm.year,
      price: numericPrice,
      image: resolvedImage,
    });
  };

  const handleSaveAdd = async () => {
    if (!addForm.name) return alert('Please enter a motorcycle name.');
    if (!addForm.plateNumber.trim()) return alert('Please enter a plate number.');
    const newId = fleet.length > 0 ? Math.max(...fleet.map((b) => b.id)) + 1 : 1;
    const newBike = {
      id: newId,
      ...addForm,
      plateNumber: addForm.plateNumber.trim().toUpperCase(),
      price: Number(addForm.price),
      image: addForm.image || '/vespa-blue.png',
      gpsDeviceId: `GPS-CMR-${String(newId).padStart(3, '0')}`,
    };
    const updated = [...fleet, newBike];
    saveFleetToStorage(updated);
    setIsAdding(false);
    setAddForm({
      name: '',
      plateNumber: '',
      brand: 'Honda',
      category: 'scooter',
      power: '150',
      year: '2024',
      price: 500,
      status: 'Available',
      image: '',
    });

    try {
      await fetch(`${API_BASE_URL}/api/motorcycles`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newBike),
      });
    } catch (err) {
      console.warn('Backend API unreachable; kept new motorcycle in localStorage:', err);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteModalBike) return;
    const targetId = deleteModalBike.id;
    const updated = fleet.filter((b) => b.id !== targetId);
    saveFleetToStorage(updated);
    setDeleteModalBike(null);

    try {
      await fetch(`${API_BASE_URL}/api/motorcycles/${encodeURIComponent(targetId)}`, {
        method: 'DELETE',
      });
    } catch (err) {
      console.warn('Backend API unreachable; removed motorcycle from localStorage:', err);
    }
  };

  const getStatusSelectClass = (status) => {
    if (status === 'Available') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (status === 'Maintenance') return 'bg-amber-50 text-amber-700 border-amber-200';
    return 'bg-slate-100 text-slate-700 border-slate-200';
  };

  const renderEditForm = (bikeId) => (
    <div className="bg-slate-50/95 p-4 sm:p-6 rounded-2xl border border-slate-200 mt-3">
      <h4 className="font-extrabold text-slate-800 text-xs uppercase tracking-wider mb-3.5">
        Editing Motorcycle
      </h4>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mb-4 text-xs font-bold text-slate-700">
        <div>
          <label className="block uppercase text-[10px] text-slate-400 mb-1.5">Name</label>
          <input
            type="text"
            value={editForm.name}
            onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
            className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white"
          />
        </div>

        <div>
          <label className="block uppercase text-[10px] text-slate-400 mb-1.5">Plate No.</label>
          <input
            type="text"
            value={editForm.plateNumber}
            onChange={(e) => setEditForm({ ...editForm, plateNumber: e.target.value.toUpperCase() })}
            className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white uppercase"
          />
        </div>

        <div>
          <label className="block uppercase text-[10px] text-slate-400 mb-1.5">Brand</label>
          <input
            type="text"
            value={editForm.brand}
            onChange={(e) => setEditForm({ ...editForm, brand: e.target.value })}
            className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white"
          />
        </div>

        <div>
          <label className="block uppercase text-[10px] text-slate-400 mb-1.5">Type</label>
          <input
            type="text"
            value={editForm.category}
            onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
            className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white"
          />
        </div>

        <div>
          <label className="block uppercase text-[10px] text-slate-400 mb-1.5">CC</label>
          <input
            type="text"
            value={editForm.power}
            onChange={(e) => setEditForm({ ...editForm, power: e.target.value })}
            className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white"
          />
        </div>

        <div>
          <label className="block uppercase text-[10px] text-slate-400 mb-1.5">Year</label>
          <input
            type="text"
            value={editForm.year}
            onChange={(e) => setEditForm({ ...editForm, year: e.target.value })}
            className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white"
          />
        </div>

        <div>
          <label className="block uppercase text-[10px] text-slate-400 mb-1.5">Daily Rate (₱)</label>
          <input
            type="number"
            value={editForm.price}
            onChange={(e) => setEditForm({ ...editForm, price: e.target.value })}
            className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5 text-xs font-bold text-slate-700">
        <div>
          <label className="block uppercase text-[10px] text-slate-400 mb-1.5">
            Upload Photo from Device
          </label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => handleFileUpload(e, 'edit')}
            className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-indigo-50 file:text-indigo-600 hover:file:bg-indigo-100"
          />
        </div>

        <div>
          <label className="block uppercase text-[10px] text-slate-400 mb-1.5">
            Or Paste Image URL
          </label>
          <input
            type="text"
            placeholder="https://example.com/bike.jpg"
            value={editForm.image}
            onChange={(e) => setEditForm({ ...editForm, image: e.target.value })}
            className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white font-normal"
          />
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-2.5">
        <button
          type="button"
          onClick={() => handleSaveEdit(bikeId)}
          className="min-h-[42px] px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs shadow-md shadow-indigo-200 transition-all active:scale-95"
        >
          Save Changes
        </button>
        <button
          type="button"
          onClick={() => setEditingId(null)}
          className="min-h-[42px] px-6 py-2.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 font-bold rounded-xl text-xs transition-all active:scale-95"
        >
          Discard
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row font-sans">
      <AdminSidebar />

      <main className="flex-1 px-4 pt-5 pb-12 sm:p-6 md:p-8 overflow-y-auto relative">
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3.5 mb-5 sm:mb-8">
          <div>
            <h1 className="text-xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Motorcycles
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

        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-4 sm:p-6 max-w-6xl">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-5 sm:mb-6">
            <h2 className="font-extrabold text-slate-800 text-base">
              {fleet.length} motorcycles in fleet
            </h2>
            <button
              type="button"
              onClick={() => setIsAdding(!isAdding)}
              className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-md text-xs transition-all active:scale-[0.98]"
            >
              {isAdding ? 'Cancel Adding' : '+ Add Motorcycle'}
            </button>
          </div>

          {/* Add Motorcycle Drawer */}
          {isAdding && (
            <div className="bg-slate-50 p-4 sm:p-6 rounded-2xl border border-slate-200 mb-6 space-y-4">
              <h3 className="font-bold text-slate-800 text-sm">Add New Motorcycle</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 text-xs font-bold text-slate-700">
                <div>
                  <label className="block uppercase text-[10px] text-slate-400 mb-1">Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Honda Click 160"
                    value={addForm.name}
                    onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                </div>
                <div>
                  <label className="block uppercase text-[10px] text-slate-400 mb-1">
                    Plate Number
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 742-ABC"
                    value={addForm.plateNumber}
                    onChange={(e) =>
                      setAddForm({ ...addForm, plateNumber: e.target.value.toUpperCase() })
                    }
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white uppercase"
                  />
                </div>
                <div>
                  <label className="block uppercase text-[10px] text-slate-400 mb-1">Brand</label>
                  <input
                    type="text"
                    value={addForm.brand}
                    onChange={(e) => setAddForm({ ...addForm, brand: e.target.value })}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                </div>
                <div>
                  <label className="block uppercase text-[10px] text-slate-400 mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    value={addForm.category}
                    onChange={(e) => setAddForm({ ...addForm, category: e.target.value })}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                </div>
                <div>
                  <label className="block uppercase text-[10px] text-slate-400 mb-1">
                    Daily Rate (₱)
                  </label>
                  <input
                    type="number"
                    value={addForm.price}
                    onChange={(e) => setAddForm({ ...addForm, price: e.target.value })}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-bold text-slate-700">
                <div>
                  <label className="block uppercase text-[10px] text-slate-400 mb-1">
                    Upload Photo from Device
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileUpload(e, 'add')}
                    className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-indigo-50 file:text-indigo-600 hover:file:bg-indigo-100"
                  />
                </div>
                <div>
                  <label className="block uppercase text-[10px] text-slate-400 mb-1">
                    Or Paste Image URL
                  </label>
                  <input
                    type="text"
                    placeholder="https://..."
                    value={addForm.image}
                    onChange={(e) => setAddForm({ ...addForm, image: e.target.value })}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleSaveAdd}
                className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-all active:scale-95"
              >
                Save New Motorcycle
              </button>
            </div>
          )}

          {/* Mobile Fleet Cards (< md) */}
          <div className="md:hidden space-y-3">
            {fleet.map((bike) => (
              <article
                key={bike.id}
                className="border border-slate-200/80 rounded-2xl p-4 bg-slate-50/60 space-y-3 text-xs"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={bike.image || '/vespa-blue.png'}
                    alt={bike.name}
                    className="w-16 h-12 object-contain rounded-xl border border-slate-200/70 p-1 bg-white flex-shrink-0"
                    onError={(e) => {
                      e.target.src =
                        'https://png.pngtree.com/png-vector/20230105/ourmid/pngtree-vintage-blue-scooter-motorcycle-png-image_6552553.png';
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="font-extrabold text-slate-800 text-sm truncate">
                      {bike.name}
                    </h3>
                    <p className="text-[11px] text-slate-500 capitalize truncate">
                      {bike.brand || 'Honda'} · {bike.category} · {bike.power} cc
                    </p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100 font-extrabold text-[10px]">
                        {bike.plateNumber || 'N/A'}
                      </span>
                      <span className="font-black text-slate-900 text-sm">
                        ₱{bike.price}
                        <span className="text-[10px] text-slate-400 font-medium">/day</span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2.5 border-t border-slate-200/70">
                  <select
                    aria-label={`Status for ${bike.name}`}
                    value={bike.status}
                    onChange={(e) => handleStatusChange(bike.id, e.target.value)}
                    className={`flex-1 min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-bold border focus:outline-none ${getStatusSelectClass(
                      bike.status
                    )}`}
                  >
                    <option value="Available">Available</option>
                    <option value="Rented">Rented</option>
                    <option value="Maintenance">Maintenance</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => handleStartEdit(bike)}
                    className="min-h-[40px] px-3.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 border border-indigo-200 rounded-xl font-bold text-xs active:scale-95"
                  >
                    ✏️ Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeleteModalBike(bike)}
                    aria-label={`Delete ${bike.name}`}
                    className="min-h-[40px] px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-xl font-bold text-xs active:scale-95"
                  >
                    🗑️
                  </button>
                </div>

                {editingId === bike.id && renderEditForm(bike.id)}
              </article>
            ))}
          </div>

          {/* Desktop Fleet Table (md+) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[720px]">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-extrabold uppercase text-slate-400">
                  <th className="py-3 px-4">Motorcycle</th>
                  <th className="py-3 px-4">Plate Number</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">CC</th>
                  <th className="py-3 px-4">Daily Rate</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="text-xs font-semibold text-slate-700 divide-y divide-slate-100">
                {fleet.map((bike) => (
                  <React.Fragment key={bike.id}>
                    <tr className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-4 px-4 flex items-center space-x-3">
                        <img
                          src={bike.image || '/vespa-blue.png'}
                          alt={bike.name}
                          className="w-14 h-10 object-contain rounded-lg border border-slate-100 p-0.5 bg-white"
                          onError={(e) => {
                            e.target.src =
                              'https://png.pngtree.com/png-vector/20230105/ourmid/pngtree-vintage-blue-scooter-motorcycle-png-image_6552553.png';
                          }}
                        />
                        <div>
                          <p className="font-bold text-slate-800 text-sm">{bike.name}</p>
                          <p className="text-[10px] text-slate-400">
                            {bike.brand || 'Honda'} · {bike.year || '2023'}
                          </p>
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <span className="px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100 font-extrabold text-xs">
                          {bike.plateNumber || 'N/A'}
                        </span>
                      </td>

                      <td className="py-4 px-4 text-slate-500 capitalize">{bike.category}</td>

                      <td className="py-4 px-4 text-slate-500">{bike.power} cc power</td>

                      <td className="py-4 px-4 font-black text-slate-800 text-sm">
                        ₱{bike.price}
                      </td>

                      <td className="py-4 px-4">
                        <select
                          aria-label={`Status for ${bike.name}`}
                          value={bike.status}
                          onChange={(e) => handleStatusChange(bike.id, e.target.value)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border focus:outline-none transition-colors ${getStatusSelectClass(
                            bike.status
                          )}`}
                        >
                          <option value="Available">Available</option>
                          <option value="Rented">Rented</option>
                          <option value="Maintenance">Maintenance</option>
                        </select>
                      </td>

                      <td className="py-4 px-4 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => handleStartEdit(bike)}
                          className="px-3.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 border border-indigo-200 rounded-xl font-bold text-xs transition-colors inline-flex items-center space-x-1"
                        >
                          <span>✏️</span> <span>Edit</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeleteModalBike(bike)}
                          className="px-3.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-xl font-bold text-xs transition-colors inline-flex items-center space-x-1"
                        >
                          <span>🗑️</span> <span>Delete</span>
                        </button>
                      </td>
                    </tr>

                    {editingId === bike.id && (
                      <tr>
                        <td colSpan="7" className="p-4 border-b border-slate-200">
                          {renderEditForm(bike.id)}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Delete Modal */}
        {deleteModalBike && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full text-center space-y-5 shadow-2xl">
              <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center text-2xl mx-auto border border-rose-100">
                🗑️
              </div>

              <div>
                <h3 className="text-xl font-black text-slate-900">Delete Motorcycle?</h3>
                <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                  <span className="font-bold text-slate-800">{deleteModalBike.name}</span> (
                  {deleteModalBike.plateNumber}) will be permanently removed from the fleet. This
                  cannot be undone.
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setDeleteModalBike(null)}
                  className="w-1/2 min-h-[44px] py-3 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-xl text-xs transition-all active:scale-95"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="w-1/2 min-h-[44px] py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl text-xs shadow-lg shadow-red-200 transition-all active:scale-95"
                >
                  Yes, Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}