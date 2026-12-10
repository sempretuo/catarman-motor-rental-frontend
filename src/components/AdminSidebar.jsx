import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

export default function AdminSidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const [pendingCount, setPendingCount] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const localReservations = JSON.parse(localStorage.getItem('adminReservations')) || [];
    const localPending = localReservations.filter((r) => r.status === 'Pending').length;
    setPendingCount(localPending);
    setMobileMenuOpen(false);

    const fetchPendingCount = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/reservations`);
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data)) {
          const dbPending = data.filter((r) => r.status === 'Pending').length;
          setPendingCount(dbPending);
        }
      } catch (err) {
        console.warn('Backend API unreachable; using localStorage pending count:', err);
      }
    };

    fetchPendingCount();
  }, [location.pathname]);

  const handleLogout = () => {
    setMobileMenuOpen(false);
    localStorage.removeItem('adminToken');
    navigate('/admin/login');
  };

  const navItems = [
    { label: 'Dashboard', path: '/admin/dashboard', icon: '📊' },
    { label: 'Motorcycles', path: '/admin/motorcycles', icon: '🛵' },
    { label: 'Reservations', path: '/admin/reservations', icon: '📝', badge: pendingCount },
    { label: 'Customers', path: '/admin/customers', icon: '👤' },
    { label: 'Payments', path: '/admin/payments', icon: '💳' },
    { label: 'Rental / Return', path: '/admin/rental-return', icon: '🔄' },
    { label: 'Reports', path: '/admin/reports', icon: '📈' },
    { label: 'GPS Monitoring', path: '/admin/gps-monitoring', icon: '📡' }
  ];

  const renderSidebarContent = () => (
    <>
      <div>
        {/* Brand Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <img
              src="/transport.png"
              alt="Transport Icon"
              className="w-8 h-8 object-contain rounded-xl brightness-0 invert"
              onError={(e) => {
                e.target.onerror = null;
                e.target.style.display = 'none';
                if (e.target.nextSibling) {
                  e.target.nextSibling.style.display = 'flex';
                }
              }}
            />
            <div className="hidden bg-indigo-600 text-white p-2 rounded-xl font-bold items-center justify-center w-8 h-8">
              🛵
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white leading-none tracking-tight">
                CatarmanMoto
              </h3>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-1">
                Admin Panel
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close admin menu"
            className="md:hidden w-9 h-9 rounded-xl bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center text-base font-bold"
          >
            ✕
          </button>
        </div>

        {/* Pending Badge Notification Box */}
        <div className="bg-slate-800/80 border border-amber-500/30 text-amber-400 text-xs font-bold px-3 py-2.5 rounded-xl mb-6 text-center">
          {pendingCount} pending reservation{pendingCount !== 1 ? 's' : ''}
        </div>

        {/* Navigation Items */}
        <nav aria-label="Admin navigation" className="space-y-1.5 text-xs font-bold">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center justify-between px-4 py-3 rounded-xl transition-all min-h-[44px] ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20 font-bold'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <div className="flex items-center space-x-3 truncate">
                  <span className="text-sm shrink-0">{item.icon}</span>
                  <span className="truncate">{item.label}</span>
                </div>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="bg-amber-500 text-slate-900 font-black text-[10px] px-2 py-0.5 rounded-full ml-2">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Administrator Profile & Logout */}
      <div className="border-t border-slate-800 pt-4 mt-6">
        <p className="text-xs font-extrabold text-white">Administrator</p>
        <p className="text-[11px] text-slate-400 font-medium truncate mb-3">
          admin@catarmanmoto.ph
        </p>
        <button
          type="button"
          onClick={handleLogout}
          className="flex items-center space-x-2 text-slate-400 hover:text-rose-400 font-bold text-xs transition-colors w-full text-left min-h-[40px]"
        >
          <span className="text-sm">🚪</span>
          <span>Logout</span>
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile Top Bar (< md) */}
      <header className="md:hidden sticky top-0 z-30 bg-slate-900 text-white px-4 py-3 flex items-center justify-between border-b border-slate-800 shadow-sm">
        <div className="flex items-center space-x-2.5 min-w-0">
          <img
            src="/transport.png"
            alt="Transport Icon"
            className="w-7 h-7 object-contain rounded-lg brightness-0 invert shrink-0"
            onError={(e) => {
              e.target.onerror = null;
              e.target.style.display = 'none';
              if (e.target.nextSibling) {
                e.target.nextSibling.style.display = 'flex';
              }
            }}
          />
          <div className="hidden bg-indigo-600 text-white rounded-lg font-bold items-center justify-center w-7 h-7 text-sm shrink-0">
            🛵
          </div>
          <div className="min-w-0">
            <span className="text-sm font-extrabold tracking-tight block leading-none truncate">
              CatarmanMoto
            </span>
            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">
              Admin Panel
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {pendingCount > 0 && (
            <Link
              to="/admin/reservations"
              className="bg-amber-500 text-slate-900 font-black text-[10px] px-2.5 py-1 rounded-full"
            >
              {pendingCount} Pending
            </Link>
          )}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label="Open admin menu"
            className="min-h-[40px] min-w-[40px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center text-sm font-bold transition-colors"
          >
            {mobileMenuOpen ? '✕' : '☰'}
          </button>
        </div>
      </header>

      {/* Mobile Slide-Over Drawer (< md) */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-40 flex">
          <div
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]"
          />
          <aside className="relative z-50 w-72 max-w-[82vw] bg-slate-900 text-slate-300 flex flex-col justify-between p-6 h-full overflow-y-auto shadow-2xl font-sans">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Desktop Sidebar (md+) */}
      <aside className="hidden md:flex w-64 bg-slate-900 text-slate-300 flex-col justify-between p-6 shrink-0 font-sans min-h-screen">
        {renderSidebarContent()}
      </aside>
    </>
  );
}