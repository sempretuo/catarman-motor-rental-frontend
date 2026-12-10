import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

export default function CustomerSidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState({ fullName: '', email: '' });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem('currentUser'));
    if (storedUser) {
      setUser({
        ...storedUser,
        fullName: storedUser.fullName || storedUser.full_name || '',
        email: storedUser.email || '',
      });
    }

    const fetchCustomerInfo = async () => {
      try {
        const endpoint = storedUser?.id
          ? `${API_BASE_URL}/api/users/${encodeURIComponent(storedUser.id)}`
          : storedUser?.email
          ? `${API_BASE_URL}/api/users?email=${encodeURIComponent(storedUser.email)}`
          : null;

        if (!endpoint) return;
        const res = await fetch(endpoint);
        if (!res.ok) return;

        const data = await res.json();
        const profile = Array.isArray(data) ? data[0] : data?.user || data;
        if (!profile) return;

        const resolvedName =
          profile.fullName || profile.full_name || storedUser?.fullName || '';
        const resolvedEmail = profile.email || storedUser?.email || '';

        setUser((prev) => ({
          ...prev,
          fullName: resolvedName,
          email: resolvedEmail,
        }));
      } catch (err) {
        console.warn('Backend API unreachable; using localStorage customer profile:', err);
      }
    };

    fetchCustomerInfo();
  }, [location.pathname]);

  // Close drawer automatically whenever route changes
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    setMobileMenuOpen(false);
    localStorage.removeItem('currentUser');
    navigate('/login');
  };

  const initialLetter = user.fullName ? user.fullName.charAt(0).toUpperCase() : 'M';

  const navItems = [
    { label: 'Dashboard', path: '/customer/dashboard', icon: '📊' },
    { label: 'Browse Motorcycle', path: '/customer/browse', icon: '🛵' },
    { label: 'Make Reservation', path: '/customer/make-reservation', icon: '📝' },
    { label: 'My Reservations', path: '/customer/my-reservations', icon: '📅' },
    { label: 'Rental History', path: '/customer/rental-history', icon: '🧾' },
    { label: 'My Profile', path: '/customer/my-profile', icon: '👤' },
  ];

  const renderSidebarContent = () => (
    <>
      <div>
        {/* Consistent Top Brand Header */}
        <div className="flex items-center justify-between mb-8">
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
            <span className="text-xl font-extrabold text-white tracking-tight">
              CatarmanMoto
            </span>
          </div>

          {/* Close button inside mobile drawer */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="md:hidden w-9 h-9 rounded-xl bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center text-base font-bold"
          >
            ✕
          </button>
        </div>

        {/* User Badge */}
        <div className="flex items-center space-x-3 bg-slate-800/80 p-3 rounded-2xl mb-8 border border-slate-700/50">
          <div className="w-10 h-10 bg-indigo-600 rounded-2xl flex items-center justify-center font-bold text-white text-base shadow-xs shrink-0">
            {initialLetter}
          </div>
          <div className="overflow-hidden">
            <h4 className="text-sm font-bold text-white truncate">
              {user.fullName || 'Micah Gulas'}
            </h4>
            <p className="text-xs text-slate-400">Customer</p>
          </div>
        </div>

        {/* Navigation Items */}
        <nav aria-label="Customer navigation" className="space-y-1.5 text-xs font-bold">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center space-x-3 px-4 py-3 rounded-xl transition-all min-h-[44px] ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20 font-bold'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span className="text-sm shrink-0">{item.icon}</span>
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Logout Action */}
      <button
        type="button"
        onClick={handleLogout}
        className="flex items-center space-x-3 text-slate-400 hover:text-rose-400 px-4 py-3 rounded-xl font-bold text-xs transition-colors w-full text-left border-t border-slate-800 pt-4 mt-6 min-h-[44px]"
      >
        <span className="text-sm shrink-0">🚪</span>
        <span>Logout</span>
      </button>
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
          <span className="text-base font-extrabold tracking-tight truncate">
            CatarmanMoto
          </span>
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-label="Open navigation menu"
          className="min-h-[40px] min-w-[40px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center text-sm font-bold transition-colors"
        >
          {mobileMenuOpen ? '✕' : '☰'}
        </button>
      </header>

      {/* Mobile Slide-Over Backdrop & Drawer (< md) */}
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

      {/* Desktop Fixed/Static Sidebar (md+) */}
      <aside className="hidden md:flex w-64 bg-slate-900 text-slate-300 flex-col justify-between p-6 shrink-0 font-sans min-h-screen">
        {renderSidebarContent()}
      </aside>
    </>
  );
}