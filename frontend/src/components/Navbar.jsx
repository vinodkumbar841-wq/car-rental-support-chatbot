import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CarFront, LogOut, Menu, Moon, Search, Sun, User, UserPlus, LogIn, X, LayoutDashboard, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { getDashboardPathByRole } from '../routes/ProtectedRoute';

export default function Navbar({ onOpenChat, companyName = 'Car Rental', onSearchFocus }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const navLinks = [
    { label: 'Home', href: '/#hero', active: true },
    { label: 'Fleet', href: '/#cars' },
    { label: 'How It Works', href: '/#how-it-works' },
    { label: 'My Bookings', href: user ? getDashboardPathByRole(user.role) : '/login', isRoute: true },
    { label: 'About', href: '/#about' },
    { label: 'Contact', href: '/#contact' },
  ];

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 bg-[#050D24]/85 backdrop-blur-2xl border-b border-white/10 text-white shadow-[0_8px_32px_rgba(4,10,30,0.35)]">
      <div className="dash-rainbow-strip h-[2px]" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-[68px]">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#38BDF8] via-[#1D63FF] to-[#8B5CF6] flex items-center justify-center shadow-lg shadow-blue-500/30 group-hover:scale-105 transition">
              <CarFront className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-display font-bold text-lg tracking-tight text-white block leading-none">
                {companyName}
              </span>
              <span className="text-[10px] bg-gradient-to-r from-sky-300 via-cyan-200 to-amber-200 bg-clip-text text-transparent font-semibold tracking-[0.14em] uppercase block mt-1">
                Executive Mobility
              </span>
            </div>
          </Link>

          {/* Center Nav Links */}
          <nav className="hidden lg:flex items-center gap-1 p-1 rounded-full bg-white/[0.06] border border-white/10 text-xs font-medium">
            {navLinks.map((item) =>
              item.isRoute ? (
                <Link
                  key={item.label}
                  to={item.href}
                  className="px-4 py-1.5 rounded-full text-blue-100/85 hover:text-white hover:bg-white/10 transition"
                >
                  {item.label}
                </Link>
              ) : (
                <a
                  key={item.label}
                  href={item.href}
                  className={`px-4 py-1.5 rounded-full transition ${
                    item.active
                      ? 'bg-gradient-to-r from-[#2575FC] to-[#06B6D4] text-white font-semibold shadow-md shadow-blue-500/25'
                      : 'text-blue-100/85 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {item.label}
                </a>
              )
            )}
          </nav>

          {/* Right Actions */}
          <div className="hidden md:flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenChat?.()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-gradient-to-r from-cyan-500/20 via-blue-500/20 to-violet-500/20 border border-cyan-400/35 text-cyan-100 hover:border-cyan-300/60 transition"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" /> AI Concierge
            </button>

            <a
              href="/#cars"
              onClick={() => onSearchFocus?.()}
              aria-label="Search cars"
              className="p-2 rounded-full text-blue-100 hover:bg-white/10 border border-transparent hover:border-white/15 transition"
            >
              <Search className="w-4 h-4" />
            </a>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-full text-blue-100 hover:bg-white/10 border border-transparent hover:border-white/15 transition"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4" />}
            </button>

            {!user ? (
              <>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-medium bg-white/10 border border-white/20 hover:bg-white/20 transition"
                >
                  <LogIn className="w-3.5 h-3.5" /> Login
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold btn-royal transition"
                >
                  <UserPlus className="w-3.5 h-3.5" /> Register
                </Link>
              </>
            ) : (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/10 border border-white/20 hover:bg-white/20 transition"
                >
                  <div className="w-6 h-6 rounded-full bg-[#1D63FF] flex items-center justify-center text-xs font-bold text-white overflow-hidden">
                    {user.profileImage ? (
                      <img src={user.profileImage} alt={user.fullName} className="w-full h-full object-cover" />
                    ) : (
                      user.fullName?.charAt(0).toUpperCase()
                    )}
                  </div>
                  <span className="text-xs font-medium max-w-[110px] truncate">{user.fullName}</span>
                </button>
                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-52 rounded-2xl bg-white text-slate-800 border border-slate-200 p-2 shadow-2xl">
                    <div className="px-3 py-2 border-b border-slate-100 mb-1">
                      <p className="text-xs font-bold truncate">{user.fullName}</p>
                      <p className="text-[11px] text-[#1D63FF] uppercase font-semibold">{user.role}</p>
                    </div>
                    <Link
                      to={getDashboardPathByRole(user.role)}
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs hover:bg-blue-50 transition"
                    >
                      <LayoutDashboard className="w-4 h-4 text-[#1D63FF]" />
                      Dashboard
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-rose-600 hover:bg-rose-50 transition"
                    >
                      <LogOut className="w-4 h-4" />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Mobile Hamburger */}
          <div className="flex md:hidden items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              className="p-2 rounded-xl bg-white/10"
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden px-4 pb-4 space-y-2 border-t border-white/10 bg-[#081C47]">
          {navLinks.map((item) =>
            item.isRoute ? (
              <Link key={item.label} to={item.href} onClick={() => setMobileOpen(false)} className="block py-2 text-xs text-blue-100">
                {item.label}
              </Link>
            ) : (
              <a key={item.label} href={item.href} onClick={() => setMobileOpen(false)} className="block py-2 text-xs text-blue-100">
                {item.label}
              </a>
            )
          )}
          <div className="pt-2 flex gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenChat?.();
              }}
              className="flex-1 py-2 px-3 rounded-xl btn-royal text-xs"
            >
              Start Chatting
            </button>
            {!user ? (
              <>
                <Link to="/login" onClick={() => setMobileOpen(false)} className="py-2 px-4 rounded-xl bg-white/10 text-xs">
                  Login
                </Link>
                <Link to="/register" onClick={() => setMobileOpen(false)} className="py-2 px-4 rounded-xl btn-royal text-xs">
                  Register
                </Link>
              </>
            ) : (
              <Link to={getDashboardPathByRole(user.role)} onClick={() => setMobileOpen(false)} className="py-2 px-4 rounded-xl bg-white/10 text-xs">
                <User className="w-4 h-4 inline mr-1" /> Dashboard
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
