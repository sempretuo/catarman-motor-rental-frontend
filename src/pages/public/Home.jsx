import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const DEFAULT_FLEET = [
  { id: 1, name: 'Honda Click 160', category: 'Scooter', power: '160 cc power', price: 450, status: 'Available', image: '/motorcycles/honda-click-160.jpg' },
  { id: 2, name: 'Yamaha NMAX 155', category: 'Maxi-Scooter', power: '155 cc power', price: 900, status: 'Available', image: '/motorcycles/yamaha-nmax.jpg' },
  { id: 3, name: 'Honda XR 150 CC Trail', category: 'Sport', power: '149 cc power', price: 650, status: 'Available', image: '/motorcycles/honda-xr.jpg' },
  { id: 4, name: 'Kawasaki Ninja 250 SL', category: 'Sport', power: '250 cc power', price: 1000, status: 'Available', image: '/motorcycles/kawasaki-ninja.jpg' },
  { id: 5, name: 'Honda Click 125i', category: 'Scooter', power: '125 cc power', price: 450, status: 'Available', image: '/motorcycles/honda-click-125i.jpg' },
  { id: 6, name: 'Yamaha YBR 125', category: 'Motorcycles', power: '125 cc power', price: 700, status: 'Available', image: '/motorcycles/yamaha-ybr-125.jpg' },
];

const normalizeBike = (bike, idx = 0) => {
  const fallback = DEFAULT_FLEET[idx % DEFAULT_FLEET.length];
  return {
    ...fallback,
    ...bike,
    id: bike.id ?? fallback.id,
    name: bike.name || fallback.name,
    category: bike.category || fallback.category,
    power: bike.power || fallback.power,
    price: Number(bike.price ?? bike.daily_rate ?? fallback.price) || 450,
    status: bike.status || 'Available',
    image: bike.image || bike.image_url || fallback.image,
  };
};

export default function Home() {
  const [fleet, setFleet] = useState(DEFAULT_FLEET);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' });
  const [sentNotice, setSentNotice] = useState(false);

  useEffect(() => {
    const storedFleet = JSON.parse(localStorage.getItem('fleetData'));
    if (Array.isArray(storedFleet) && storedFleet.length > 0) {
      setFleet(storedFleet.map(normalizeBike));
    }

    const fetchPublicFleet = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/motorcycles`);
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          const normalizedDb = data.map(normalizeBike);
          setFleet(normalizedDb);
          localStorage.setItem('fleetData', JSON.stringify(normalizedDb));
        }
      } catch (err) {
        console.warn('Backend API unreachable; using localStorage/default fleet:', err);
      }
    };

    fetchPublicFleet();
  }, []);

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    const payload = { ...contactForm };

    try {
      await fetch(`${API_BASE_URL}/api/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } catch (err) {
      console.warn('Backend contact endpoint unreachable; showing local confirmation:', err);
    }

    setSentNotice(true);
    setContactForm({ name: '', email: '', message: '' });
  };

  return (
    <div id="home" className="min-h-screen bg-white text-slate-900 font-sans scroll-smooth">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xs border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 md:h-20 flex items-center justify-between">
          {/* Brand */}
          <a href="#home" className="flex items-center space-x-2.5">
            <img
              src="/transport.png"
              alt="CatarmanMoto"
              className="w-8 h-8 object-contain"
              onError={(e) => {
                e.target.onerror = null;
                e.target.style.display = 'none';
                if (e.target.nextSibling) e.target.nextSibling.style.display = 'inline-flex';
              }}
            />
            <span className="hidden w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 items-center justify-center text-lg">
              🛵
            </span>
            <span className="text-lg sm:text-xl font-black tracking-tight text-indigo-600">
              CatarmanMoto
            </span>
          </a>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center space-x-8 text-xs sm:text-sm font-semibold text-slate-600">
            <a href="#home" className="hover:text-indigo-600 transition-colors">
              Home
            </a>
            <a href="#motorcycles" className="hover:text-indigo-600 transition-colors">
              Motorcycles
            </a>
            <a href="#about" className="hover:text-indigo-600 transition-colors">
              About
            </a>
            <a href="#contact" className="hover:text-indigo-600 transition-colors">
              Contact
            </a>
          </nav>

          {/* Desktop Auth Buttons */}
          <div className="hidden md:flex items-center space-x-3">
            <Link
              to="/login"
              className="px-4 py-2 text-xs sm:text-sm font-bold text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg transition-all"
            >
              Log in
            </Link>
            <Link
              to="/register"
              className="px-4 py-2 text-xs sm:text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm transition-all"
            >
              Get Started
            </Link>
          </div>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-lg border border-slate-200 text-slate-700 text-sm font-bold"
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? '✕' : '☰'}
          </button>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-t border-slate-100 px-4 py-4 space-y-3 text-sm font-semibold text-slate-700">
            <a
              href="#home"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-1.5 hover:text-indigo-600"
            >
              Home
            </a>
            <a
              href="#motorcycles"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-1.5 hover:text-indigo-600"
            >
              Motorcycles
            </a>
            <a
              href="#about"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-1.5 hover:text-indigo-600"
            >
              About
            </a>
            <a
              href="#contact"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-1.5 hover:text-indigo-600"
            >
              Contact
            </a>
            <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full py-2.5 text-center font-bold text-slate-700 border border-slate-200 rounded-lg"
              >
                Log in
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full py-2.5 text-center font-bold text-white bg-indigo-600 rounded-lg"
              >
                Get Started
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-12 items-center">
          {/* Left Scooter Visual */}
          <div className="flex items-center justify-center p-4">
            <img
              src="/logo.png"
              alt="CatarmanMoto Scooter"
              className="w-full max-w-md h-64 sm:h-80 object-contain"
            />
          </div>

          {/* Right Hero Copy */}
          <div className="text-left space-y-5">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.08] text-slate-950">
              Rent Your Perfect
              <br />
              Ride
              <br />
              <span className="text-indigo-600">in Minutes</span>
            </h1>

            <p className="text-slate-500 text-sm sm:text-base max-w-md leading-relaxed">
              Affordable, reliable motorcycle rentals for every journey. From city cruising to off-road adventures across beautiful Northern Samar.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <Link
                to="/login"
                className="inline-flex items-center justify-center px-6 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold rounded-xl shadow-md shadow-indigo-200 transition-all"
              >
                Start Renting Today
              </Link>
              <a
                href="#motorcycles"
                className="inline-flex items-center justify-center px-5 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold rounded-xl transition-all"
              >
                View Fleet
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Motorcycles Section (Preview Only — Must Log In to Rent) */}
      <section id="motorcycles" className="py-16 bg-slate-50 border-t border-slate-100 scroll-mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-600">
                Available Fleet
              </p>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
                Explore Our Motorcycles
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Browse our models and daily rates. Sign in to your account to make a reservation.
              </p>
            </div>
            <Link
              to="/login"
              className="px-4 py-2.5 bg-white border border-slate-200 hover:border-indigo-300 text-indigo-600 font-bold text-xs rounded-xl transition-all self-start sm:self-auto"
            >
              Log in to Book →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {fleet.map((bike) => (
              <div
                key={bike.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between hover:shadow-md transition-all"
              >
                <div>
                  <div className="h-40 w-full bg-slate-50 rounded-xl flex items-center justify-center p-3 mb-4">
                    <img
                      src={bike.image || '/motorcycles/honda-click-160.jpg'}
                      alt={bike.name}
                      className="max-h-full max-w-full object-contain"
                      onError={(e) => {
                        e.target.src = '/motorcycles/honda-click-160.jpg';
                      }}
                    />
                  </div>

                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-extrabold text-slate-900 text-base">{bike.name}</h3>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-600 capitalize">
                      {bike.category}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{bike.power}</p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    <span className="text-lg font-black text-indigo-600">₱{bike.price}</span>
                    <span className="text-xs text-slate-400"> / day</span>
                  </div>

                  <Link
                    to="/login"
                    className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-indigo-600 text-slate-700 hover:text-white text-xs font-bold transition-all"
                  >
                    Sign in to Rent
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="py-16 bg-white border-t border-slate-100 scroll-mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-10">
            <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-600">
              About CatarmanMoto
            </p>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
              Built for Smooth & Dependable Rides in Catarman
            </h2>
            <p className="text-sm text-slate-500 mt-3 leading-relaxed">
              CatarmanMoto provides well-maintained scooters and motorcycles for students, locals, and visitors exploring Catarman and nearby municipalities in Northern Samar. Every unit undergoes routine safety checks before dispatch.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80">
              <div className="text-2xl mb-3">🛠️</div>
              <h3 className="font-extrabold text-slate-900 text-sm">Well-Maintained Fleet</h3>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                Regularly serviced engines, reliable brakes, and clean helmets ready for daily errands or coastal trips.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80">
              <div className="text-2xl mb-3">💸</div>
              <h3 className="font-extrabold text-slate-900 text-sm">Transparent Daily Rates</h3>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                Clear daily pricing with no hidden surprises—choose from practical scooters to trail and sport models.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80">
              <div className="text-2xl mb-3">📍</div>
              <h3 className="font-extrabold text-slate-900 text-sm">Local Catarman Support</h3>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                Convenient pickup and return coordination right in Catarman, Northern Samar.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="py-16 bg-slate-50 border-t border-slate-100 scroll-mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-600">
                Contact Us
              </p>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
                Need Help With a Booking?
              </h2>
              <p className="text-sm text-slate-500 mt-2 leading-relaxed">
                Reach out to our Catarman rental desk for availability inquiries, pickup arrangements, or general questions.
              </p>

              <div className="mt-6 space-y-3 text-sm text-slate-700">
                <div className="bg-white p-4 rounded-xl border border-slate-200">
                  <span className="font-bold text-slate-900">📍 Location:</span> Catarman, Northern Samar, Philippines
                </div>
                <div className="bg-white p-4 rounded-xl border border-slate-200">
                  <span className="font-bold text-slate-900">📞 Phone:</span> +63 (055) 251-8420 / 0917-555-0194
                </div>
                <div className="bg-white p-4 rounded-xl border border-slate-200">
                  <span className="font-bold text-slate-900">🕒 Hours:</span> Mon – Sun, 7:00 AM – 8:00 PM
                </div>
              </div>
            </div>

            <form
              onSubmit={handleContactSubmit}
              className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-xs space-y-4"
            >
              <h3 className="font-extrabold text-slate-900 text-base">Send a Message</h3>

              {sentNotice && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                  ✓ Message sent! We&apos;ll get back to you shortly.
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
                  Your Name
                </label>
                <input
                  type="text"
                  required
                  value={contactForm.name}
                  onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                  placeholder="Juan Dela Cruz"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={contactForm.email}
                  onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                  placeholder="juan@example.com"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
                  Message
                </label>
                <textarea
                  rows="3"
                  required
                  value={contactForm.message}
                  onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                  placeholder="Ask about motorcycle availability or pickup details..."
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-sm transition-all"
              >
                Send Message
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} CatarmanMoto — Catarman Motor Rental System. All rights reserved.
      </footer>
    </div>
  );
}