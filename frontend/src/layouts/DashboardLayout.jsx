import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, CarFront, LogOut, Menu, Moon, Sun, X, Home } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useSocket } from '../context/SocketContext';
import api from '../services/api';

const ICON_ACCENTS = [
  'text-sky-300',
  'text-emerald-300',
  'text-violet-300',
  'text-amber-300',
  'text-pink-300',
  'text-cyan-300',
];

const ACTIVE_PILLS = [
  'from-blue-600 via-indigo-500 to-cyan-500',
  'from-violet-600 via-fuchsia-500 to-pink-500',
  'from-emerald-500 via-teal-500 to-cyan-500',
  'from-amber-500 via-orange-500 to-rose-500',
];

export default function DashboardLayout({ title, menuItems, activeTab, onTabChange, children }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { setNotifications, unreadCount, setUnreadCount } = useSocket();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    api
      .get('/notifications')
      .then(({ data }) => {
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      })
      .catch(() => {});
  }, [setNotifications, setUnreadCount]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex dash-canvas-bg text-slate-900 dark:text-white relative overflow-hidden">
      {/* Vibrant Multi-Corner Animated Aurora Orbs */}
      <div className="fixed -top-16 -left-16 w-80 h-80 bg-blue-500/25 dark:bg-blue-500/30 rounded-full blur-3xl animate-aurora-1 pointer-events-none" />
      <div className="fixed -top-16 -right-16 w-96 h-96 bg-gradient-to-br from-pink-400/30 via-fuchsia-400/25 to-amber-300/25 dark:from-fuchsia-500/30 dark:via-pink-500/20 dark:to-amber-400/20 rounded-full blur-3xl animate-aurora-2 pointer-events-none" />
      <div className="fixed -bottom-20 -right-16 w-96 h-96 bg-gradient-to-tl from-emerald-400/30 via-cyan-400/25 to-sky-400/25 dark:from-emerald-500/28 dark:via-cyan-500/25 dark:to-blue-500/20 rounded-full blur-3xl animate-aurora-1 pointer-events-none" />
      <div className="fixed -bottom-20 left-56 w-80 h-80 bg-gradient-to-tr from-violet-400/30 via-indigo-400/20 to-amber-300/25 dark:from-violet-500/28 dark:via-indigo-500/25 dark:to-amber-400/18 rounded-full blur-3xl animate-aurora-2 pointer-events-none" />
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-amber-300/15 dark:bg-cyan-400/12 rounded-full blur-3xl animate-aurora-1 pointer-events-none" />

      {/* Colourful Royal Navy Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-gradient-to-b from-[#0A1F5C] via-[#1B2D80] to-[#0C2454] text-white border-r border-cyan-300/20 flex flex-col transition-transform duration-300 lg:static lg:translate-x-0 shadow-2xl overflow-hidden ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="relative flex flex-col flex-1 h-full overflow-hidden">
          <div className="absolute -top-12 -right-12 w-40 h-40 bg-cyan-400/20 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute -bottom-12 -left-12 w-44 h-44 bg-fuchsia-500/25 rounded-full blur-2xl pointer-events-none" />
        <div className="dash-rainbow-strip relative z-10" />
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/15 relative z-10 bg-gradient-to-r from-blue-600/15 via-violet-500/15 to-cyan-500/15">
          <Link to="/" className="flex items-center gap-2.5">
            <motion.div
              whileHover={{ rotate: 8, scale: 1.05 }}
              className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#38BDF8] via-[#1D63FF] to-[#EC4899] flex items-center justify-center shadow-lg"
            >
              <CarFront className="w-5 h-5 text-white" />
            </motion.div>
            <div>
              <p className="font-display font-bold text-sm leading-none text-white">Car Rental</p>
              <p className="text-[10px] bg-gradient-to-r from-cyan-300 via-amber-300 to-pink-300 bg-clip-text text-transparent uppercase tracking-wider mt-0.5 font-bold">
                {user?.role} Portal
              </p>
            </div>
          </Link>
          <button type="button" onClick={() => setSidebarOpen(false)} className="lg:hidden p-1.5 rounded-lg hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1 relative z-10">
          {menuItems.map((item, idx) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const pillGrad = ACTIVE_PILLS[idx % ACTIVE_PILLS.length];
            const iconTone = ICON_ACCENTS[idx % ICON_ACCENTS.length];
            return (
              <motion.button
                key={item.id}
                type="button"
                whileHover={{ x: 4 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  onTabChange(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition ${
                  active
                    ? `bg-gradient-to-r ${pillGrad} text-white shadow-lg`
                    : 'text-blue-100/90 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : iconTone}`} />
                  <span>{item.label}</span>
                </span>
                {item.badge > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-rose-500 text-white">{item.badge}</span>
                )}
              </motion.button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/15 space-y-1 relative z-10 bg-gradient-to-r from-indigo-900/40 via-purple-900/30 to-cyan-900/30">
          <Link to="/" className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs text-blue-100 hover:bg-white/10 transition">
            <Home className="w-4 h-4 text-cyan-300" /> Public Homepage
          </Link>
          <button type="button" onClick={handleLogout} className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs text-rose-300 hover:bg-rose-500/20 transition">
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        <div className="dash-rainbow-strip sticky top-0 z-40" />
        <header className="h-16 px-4 sm:px-6 dash-header-bar flex items-center justify-between sticky top-[4px] z-30 shadow-sm">
          <div className="flex items-center gap-3 min-w-0">
            <button type="button" onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow">
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display font-bold text-lg truncate bg-gradient-to-r from-[#1D63FF] via-violet-600 to-pink-500 dark:from-sky-300 dark:via-fuchsia-300 dark:to-amber-300 bg-clip-text text-transparent">
              {title}
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <motion.button
              whileTap={{ rotate: 20 }}
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-xl bg-gradient-to-br from-amber-100 via-orange-100 to-pink-100 dark:from-amber-500/25 dark:to-pink-500/20 border border-amber-300/70 dark:border-amber-400/30 shadow-sm transition"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-indigo-600" />}
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.06 }}
              type="button"
              onClick={() => onTabChange('notifications')}
              className="relative p-2 rounded-xl bg-gradient-to-br from-sky-100 via-blue-100 to-violet-100 dark:from-sky-500/25 dark:to-indigo-500/25 border border-sky-300/70 dark:border-sky-400/30 shadow-sm transition"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4 text-[#1D63FF] dark:text-sky-300" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-gradient-to-r from-rose-500 to-pink-500 text-[10px] font-bold flex items-center justify-center text-white animate-pulse">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </motion.button>
            <div className="hidden sm:flex items-center gap-2 pl-2.5 pr-3 py-1 rounded-2xl bg-gradient-to-r from-blue-500/10 via-violet-500/10 to-pink-500/10 dark:from-white/10 dark:to-violet-500/15 border border-indigo-200/70 dark:border-white/15">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#2575FC] via-violet-500 to-[#EC4899] flex items-center justify-center text-xs font-bold text-white overflow-hidden shadow">
                {user?.profileImage ? (
                  <img src={user.profileImage} alt={user.fullName} className="w-full h-full object-cover" />
                ) : (
                  user?.fullName?.charAt(0).toUpperCase()
                )}
              </div>
              <div className="text-xs">
                <p className="font-semibold leading-none">{user?.fullName}</p>
                <p className="text-[10px] text-indigo-600 dark:text-sky-200 mt-0.5">{user?.email}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 overflow-y-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>

        <footer className="relative z-20 mt-auto">
          <div className="px-4 sm:px-6 py-2.5 dash-header-bar border-t border-indigo-200/60 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center gap-2 font-semibold bg-gradient-to-r from-[#1D63FF] via-violet-600 to-emerald-600 dark:from-sky-300 dark:via-violet-300 dark:to-emerald-300 bg-clip-text text-transparent">
              <span className="w-2 h-2 rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 animate-pulse" />
              DriveAssist AI · {user?.role?.toUpperCase()} Portal
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-blue-500/15 via-purple-500/15 to-pink-500/15 dark:from-blue-500/25 dark:to-pink-500/25 text-indigo-700 dark:text-sky-200 font-medium border border-indigo-300/40 dark:border-white/15">
              24/7 Real-Time Fleet &amp; Support Sync
            </span>
          </div>
          <div className="dash-rainbow-strip" />
        </footer>
      </div>
    </div>
  );
}
