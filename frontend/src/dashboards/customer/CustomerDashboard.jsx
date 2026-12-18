import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  UserCircle,
  Bot,
  CarFront,
  CalendarCheck,
  History,
  Navigation,
  CreditCard,
  Ticket,
  MessageSquare,
  Bell,
  Heart,
  Star,
  HelpCircle,
  Settings,
  Download,
  CheckCircle2,
  Clock,
  Sparkles,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import BookingModal from '../../components/BookingModal';
import RazorpayCheckoutModal from '../../components/RazorpayCheckoutModal';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';

const STATUS_BADGE = {
  confirmed: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
  active: 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-sky-300',
  pending: 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
  completed: 'bg-teal-100 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300',
  cancelled: 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
  rejected: 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
  paid: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
};

export default function CustomerDashboard({ onOpenChat }) {
  const { user, refreshUser } = useAuth();
  const { notifications, setNotifications, setUnreadCount } = useSocket();

  const [activeTab, setActiveTab] = useState('overview');
  const [dashboard, setDashboard] = useState({ stats: {}, recentBookings: [], recentChats: [] });
  const [vehicles, setVehicles] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [trackCode, setTrackCode] = useState('');
  const [trackedBooking, setTrackedBooking] = useState(null);
  const [payments, setPayments] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [chatHistory, setChatHistory] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [faqs, setFaqs] = useState([]);
  const [bookingVehicle, setBookingVehicle] = useState(null);
  const [payBooking, setPayBooking] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const [profileForm, setProfileForm] = useState({
    fullName: user?.fullName || '',
    phone: user?.phone || '',
    preferredLanguage: user?.preferredLanguage || 'en',
    drivingLicenseNumber: '',
  });
  const [ticketForm, setTicketForm] = useState({
    subject: '',
    description: '',
    category: 'booking',
    priority: 'medium',
    bookingId: '',
  });
  const [reviewForm, setReviewForm] = useState({ bookingId: '', rating: 5, title: '', comment: '' });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '' });

  const notify = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback({ type: '', text: '' }), 4000);
  };

  const loadTab = async (tab) => {
    try {
      if (tab === 'overview') {
        const { data } = await api.get('/customer/dashboard');
        setDashboard(data);
      } else if (tab === 'cars') {
        const { data } = await api.get('/vehicles');
        setVehicles(data.vehicles || []);
      } else if (['bookings', 'history', 'track', 'reviews'].includes(tab)) {
        const [bRes, rRes] = await Promise.all([api.get('/bookings'), api.get('/customer/reviews')]);
        setBookings(bRes.data.bookings || []);
        setReviews(rRes.data.reviews || []);
      } else if (tab === 'payments') {
        const { data } = await api.get('/customer/payments');
        setPayments(data.payments || []);
      } else if (tab === 'tickets') {
        const [tRes, bRes] = await Promise.all([api.get('/tickets'), api.get('/bookings')]);
        setTickets(tRes.data.tickets || []);
        setBookings(bRes.data.bookings || []);
      } else if (tab === 'chat-history') {
        const { data } = await api.get('/chat/sessions');
        setChatHistory(data.sessions || []);
      } else if (tab === 'favorites') {
        const { data } = await api.get('/customer/favorites');
        setFavorites(data.favorites || []);
      } else if (tab === 'help') {
        const { data } = await api.get('/public/faqs');
        setFaqs(data.faqs || []);
      }
    } catch (err) {
      notify('error', err.response?.data?.message || 'Could not load dashboard data.');
    }
  };

  useEffect(() => {
    loadTab(activeTab);
  }, [activeTab]);

  const menuItems = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'profile', label: 'My Profile', icon: UserCircle },
    { id: 'ai-support', label: 'AI Customer Support', icon: Bot },
    { id: 'cars', label: 'Available Cars', icon: CarFront },
    { id: 'bookings', label: 'My Bookings', icon: CalendarCheck },
    { id: 'history', label: 'Booking History', icon: History },
    { id: 'track', label: 'Track Booking', icon: Navigation },
    { id: 'payments', label: 'My Payments', icon: CreditCard },
    { id: 'tickets', label: 'My Support Tickets', icon: Ticket },
    { id: 'chat-history', label: 'Chat History', icon: MessageSquare },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'favorites', label: 'Favorites', icon: Heart },
    { id: 'reviews', label: 'Reviews & Feedback', icon: Star },
    { id: 'help', label: 'Help Center', icon: HelpCircle },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleTabSelect = (id) => {
    if (id === 'ai-support') {
      onOpenChat?.();
      return;
    }
    setActiveTab(id);
  };

  const statCards = [
    { label: 'Total Bookings', value: dashboard.stats?.totalBookings ?? 0, icon: CalendarCheck, grad: 'from-blue-500 to-cyan-400', tint: 'from-blue-500/15 via-cyan-400/10 to-white/80 dark:from-blue-600/25 dark:via-cyan-500/15 dark:to-slate-900/40', glow: 'bg-cyan-400/25' },
    { label: 'Active Bookings', value: dashboard.stats?.activeBookings ?? 0, icon: CarFront, grad: 'from-emerald-500 to-teal-400', tint: 'from-emerald-500/15 via-teal-400/10 to-white/80 dark:from-emerald-600/25 dark:via-teal-500/15 dark:to-slate-900/40', glow: 'bg-emerald-400/25' },
    { label: 'Upcoming Rentals', value: dashboard.stats?.upcomingRentals ?? 0, icon: Clock, grad: 'from-violet-500 to-indigo-500', tint: 'from-violet-500/15 via-indigo-400/10 to-white/80 dark:from-violet-600/25 dark:via-indigo-500/15 dark:to-slate-900/40', glow: 'bg-violet-400/25' },
    { label: 'Completed Rentals', value: dashboard.stats?.completedRentals ?? 0, icon: CheckCircle2, grad: 'from-amber-400 to-orange-500', tint: 'from-amber-400/20 via-orange-400/10 to-white/80 dark:from-amber-500/25 dark:via-orange-500/15 dark:to-slate-900/40', glow: 'bg-amber-400/25' },
    { label: 'Open Tickets', value: dashboard.stats?.openTickets ?? 0, icon: Ticket, grad: 'from-rose-500 to-pink-500', tint: 'from-rose-500/15 via-pink-400/10 to-white/80 dark:from-rose-600/25 dark:via-pink-500/15 dark:to-slate-900/40', glow: 'bg-pink-400/25' },
  ];

  return (
    <DashboardLayout
      title={`Welcome, ${user?.fullName || 'Customer'}`}
      menuItems={menuItems}
      activeTab={activeTab}
      onTabChange={handleTabSelect}
    >
      {feedback.text && (
        <div
          className={`mb-4 p-3 rounded-xl text-xs border font-medium ${
            feedback.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-700'
              : 'bg-emerald-50 border-emerald-200 text-emerald-700'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Vibrant Hero Banner */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="hero-dusk-bg text-white rounded-3xl p-6 sm:p-8 flex flex-wrap justify-between items-center gap-4 shadow-xl relative overflow-hidden border border-white/20"
          >
            <div className="absolute -right-10 -top-10 w-56 h-56 bg-cyan-400/25 rounded-full blur-2xl animate-aurora-1 pointer-events-none" />
            <div className="absolute -left-10 -bottom-10 w-48 h-48 bg-pink-500/25 rounded-full blur-2xl animate-aurora-2 pointer-events-none" />
            <div className="absolute right-16 -bottom-12 w-44 h-44 bg-emerald-400/20 rounded-full blur-2xl animate-aurora-1 pointer-events-none" />
            <div className="relative z-10 space-y-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider font-semibold text-sky-300">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Customer Concierge Hub
              </span>
              <h2 className="font-display text-2xl font-bold">Hello, {user?.fullName}!</h2>
              <p className="text-xs text-blue-100/90">
                Manage bookings, download PDF receipts, or ask our AI assistant anything 24/7.
              </p>
            </div>
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={onOpenChat}
              className="relative z-10 px-6 py-3 rounded-full btn-royal text-xs flex items-center gap-2"
            >
              <Bot className="w-4 h-4" /> Open AI Support Assistant
            </motion.button>
          </motion.div>

          {/* Colourful Animated Stat Tiles */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {statCards.map((s, idx) => (
              <motion.div
                key={s.label}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.06 }}
                whileHover={{ y: -6, scale: 1.02 }}
                className={`dash-card animated-border rounded-2xl p-4 flex items-center gap-3.5 relative overflow-hidden bg-gradient-to-br ${s.tint}`}
              >
                <div className={`absolute -right-5 -bottom-5 w-20 h-20 ${s.glow} rounded-full blur-xl pointer-events-none`} />
                <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${s.grad} flex items-center justify-center shadow-lg shrink-0 relative z-10`}>
                  <s.icon className="w-5 h-5 text-white" />
                </div>
                <div className="relative z-10">
                  <p className="text-2xl font-display font-bold leading-none">{s.value}</p>
                  <p className="text-[11px] text-slate-600 dark:text-blue-200 mt-1 font-medium">{s.label}</p>
                </div>
              </motion.div>
            ))}
          </div>

          <div className="dash-card rounded-2xl overflow-hidden text-xs">
            <div className="dash-rainbow-strip" />
            <div className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm">Recent Activity</h3>
                <button type="button" onClick={() => setActiveTab('bookings')} className="text-[#1D63FF] font-semibold hover:underline">
                  View All →
                </button>
              </div>
              {dashboard.recentBookings?.length === 0 ? (
                <p className="text-slate-500 dark:text-blue-200">No bookings yet. Browse available cars to start your journey.</p>
              ) : (
                dashboard.recentBookings?.map((b) => (
                  <motion.div
                    whileHover={{ x: 4 }}
                    key={b._id}
                    className="p-3.5 rounded-xl bg-gradient-to-r from-blue-50/70 to-indigo-50/50 dark:from-white/10 dark:to-white/5 border border-blue-100 dark:border-white/10 flex justify-between items-center"
                  >
                    <span>
                      <strong className="text-[#1D63FF] dark:text-sky-300">{b.bookingId}</strong> — {b.vehicleId?.vehicleName}
                    </span>
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${STATUS_BADGE[b.bookingStatus] || 'bg-slate-200 text-slate-700'}`}>
                      {b.bookingStatus}
                    </span>
                  </motion.div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'profile' && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await api.put('/auth/profile', profileForm);
              await refreshUser();
              notify('success', 'Profile & verification reference updated.');
            }}
            className="max-w-lg dash-card rounded-2xl overflow-hidden text-xs"
          >
            <div className="dash-rainbow-strip" />
            <div className="p-6 space-y-3.5">
              <h3 className="font-bold text-base bg-gradient-to-r from-[#1D63FF] via-violet-600 to-pink-500 dark:from-sky-300 dark:to-pink-300 bg-clip-text text-transparent">
                My Profile &amp; Driver Verification
              </h3>
              <input value={profileForm.fullName} onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })} placeholder="Full Name" className="w-full dash-input rounded-xl px-3.5 py-2.5" />
              <input value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} placeholder="Mobile Number" className="w-full dash-input rounded-xl px-3.5 py-2.5" />
              <input value={profileForm.drivingLicenseNumber} onChange={(e) => setProfileForm({ ...profileForm, drivingLicenseNumber: e.target.value })} placeholder="Submit Driving License Number (masked & hashed securely)" className="w-full dash-input rounded-xl px-3.5 py-2.5" />
              {user?.drivingLicense?.maskedNumber && (
                <p className="text-emerald-600 dark:text-emerald-300 font-medium">
                  Saved License: {user.drivingLicense.maskedNumber} ({user.drivingLicense.verificationStatus})
                </p>
              )}
              <button type="submit" className="px-5 py-2.5 rounded-xl btn-royal font-semibold">Save Profile</button>
            </div>
          </form>
      )}

      {activeTab === 'cars' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {vehicles.length === 0 ? (
            <div className="col-span-full dash-card rounded-2xl p-8 text-center text-xs text-slate-500">
              No vehicles currently listed.
            </div>
          ) : (
            vehicles.map((v) => (
              <motion.div whileHover={{ y: -4 }} key={v._id} className="dash-card rounded-2xl overflow-hidden flex flex-col justify-between text-xs">
                <div className="dash-rainbow-strip" />
                <div className="h-36 bg-gradient-to-br from-[#0A2252] via-[#1D63FF] to-[#8B5CF6] relative">
                  {v.images?.[0] ? (
                    <img src={v.images[0]} alt={v.vehicleName} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center"><CarFront className="w-12 h-12 text-white/70" /></div>
                  )}
                  <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-gradient-to-r from-amber-300 to-orange-400 text-slate-950 font-bold shadow">
                    ₹{v.pricePerDay}/d
                  </span>
                </div>
                <div className="p-4 space-y-3">
                  <div>
                    <h4 className="font-bold text-sm">{v.vehicleName}</h4>
                    <p className="text-slate-500 dark:text-blue-200">{v.brand} {v.model} · {v.location}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await api.post(`/customer/favorites/${v._id}`);
                        notify('success', 'Favorites updated.');
                      }}
                      className="p-2 rounded-xl bg-rose-50 dark:bg-rose-500/20 text-rose-500"
                      title="Toggle Favorite"
                    >
                      <Heart className="w-4 h-4" />
                    </button>
                    <button type="button" onClick={() => setBookingVehicle(v)} className="flex-1 py-2 rounded-xl btn-royal">
                      Book Now
                    </button>
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </div>
      )}

      {(activeTab === 'bookings' || activeTab === 'history') && (
        <div className="space-y-3 text-xs">
          {bookings.length === 0 ? (
            <div className="dash-card rounded-2xl p-8 text-center text-slate-500">No bookings found.</div>
          ) : (
            bookings.map((b) => (
              <div key={b._id} className="dash-card rounded-2xl p-5 flex flex-wrap justify-between items-center gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-[#1D63FF] dark:text-sky-300">{b.bookingId}</span>
                    <span className="font-semibold">— {b.vehicleId?.vehicleName}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${STATUS_BADGE[b.bookingStatus] || ''}`}>
                      {b.bookingStatus}
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-blue-100">
                    {b.pickupLocation} → {b.dropLocation} | {new Date(b.pickupDate).toLocaleDateString()} to {new Date(b.returnDate).toLocaleDateString()}
                  </p>
                  <p className="text-slate-500 dark:text-blue-200">Total: <strong>₹{b.totalPrice}</strong> · Payment: {b.paymentStatus.toUpperCase()}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {b.paymentStatus !== 'paid' && !['cancelled', 'rejected'].includes(b.bookingStatus) && (
                    <button
                      type="button"
                      onClick={() => setPayBooking(b)}
                      className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-105 text-white font-semibold shadow-sm flex items-center gap-1.5"
                    >
                      <CreditCard className="w-3.5 h-3.5" /> Pay Now (Razorpay)
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => window.open(`/api/bookings/${b._id}/receipt`, '_blank')}
                    className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-white/20 hover:border-[#1D63FF] flex items-center gap-1 font-medium"
                  >
                    <Download className="w-3.5 h-3.5" /> Receipt PDF
                  </button>
                  {['pending', 'confirmed'].includes(b.bookingStatus) && (
                    <button
                      type="button"
                      onClick={async () => {
                        await api.patch(`/bookings/${b._id}/cancel`, { reason: 'Customer cancelled from dashboard' });
                        loadTab('bookings');
                      }}
                      className="px-3.5 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-500/20 text-rose-600 dark:text-rose-300 font-medium"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'track' && (
        <div className="max-w-xl dash-card rounded-2xl overflow-hidden text-xs">
          <div className="dash-rainbow-strip" />
          <div className="p-6 space-y-4">
            <h3 className="font-bold text-base bg-gradient-to-r from-[#1D63FF] via-violet-600 to-cyan-500 dark:from-sky-300 dark:to-cyan-300 bg-clip-text text-transparent">Track Booking by Reference ID</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  const { data } = await api.get(`/bookings/${trackCode.trim()}`);
                  setTrackedBooking(data.booking);
                } catch (err) {
                  setTrackedBooking(null);
                  notify('error', err.response?.data?.message || 'Booking not found.');
                }
              }}
              className="flex gap-2"
            >
              <input required value={trackCode} onChange={(e) => setTrackCode(e.target.value)} placeholder="Enter Booking ID (e.g. BK-1A2B3C4D)" className="flex-1 dash-input rounded-xl px-3.5 py-2" />
              <button type="submit" className="px-5 py-2 rounded-xl btn-royal">Track</button>
            </form>
            {trackedBooking && (
              <div className="p-4 rounded-xl dash-row space-y-1.5">
                <p className="font-bold text-[#1D63FF] dark:text-sky-300">{trackedBooking.bookingId} · {trackedBooking.bookingStatus.toUpperCase()}</p>
                <p>Vehicle: {trackedBooking.vehicleId?.vehicleName}</p>
                <p>Pickup Instructions: {trackedBooking.pickupInstructions}</p>
                <p>Return Instructions: {trackedBooking.returnInstructions}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'payments' && (
        <div className="dash-card rounded-2xl overflow-hidden text-xs">
          <div className="dash-rainbow-strip" />
          <div className="p-5 space-y-2.5">
            <h3 className="font-bold text-base mb-2 bg-gradient-to-r from-emerald-600 via-teal-600 to-blue-600 dark:from-emerald-300 dark:to-sky-300 bg-clip-text text-transparent">My Payment History</h3>
            {payments.length === 0 ? (
              <p className="text-slate-500 dark:text-blue-200">No payments recorded yet.</p>
            ) : (
              payments.map((p) => (
                <div key={p._id} className="p-3.5 rounded-xl dash-row flex flex-wrap justify-between items-center gap-2">
                  <span>
                    <strong>{p.transactionId}</strong> · Booking {p.bookingId?.bookingId}
                    {p.razorpayPaymentId && (
                      <span className="ml-2 px-2 py-0.5 rounded-full bg-blue-500/15 text-[#1D63FF] dark:text-sky-300 text-[10px] font-semibold">
                        Razorpay: {p.razorpayPaymentId}
                      </span>
                    )}
                  </span>
                  <span className="text-emerald-600 dark:text-emerald-300 font-bold">₹{p.amount} ({p.paymentStatus})</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'tickets' && (
        <div className="space-y-5 text-xs">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await api.post('/tickets', ticketForm);
              setTicketForm({ subject: '', description: '', category: 'booking', priority: 'medium', bookingId: '' });
              notify('success', 'Support ticket created.');
              loadTab('tickets');
            }}
            className="dash-card rounded-2xl overflow-hidden"
          >
            <div className="dash-rainbow-strip" />
            <div className="p-5 space-y-3">
              <h3 className="font-bold text-base bg-gradient-to-r from-violet-600 via-[#1D63FF] to-pink-500 dark:from-violet-300 dark:to-pink-300 bg-clip-text text-transparent">Create Support Ticket</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input required placeholder="Subject" value={ticketForm.subject} onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })} className="dash-input rounded-xl px-3 py-2" />
                <select value={ticketForm.category} onChange={(e) => setTicketForm({ ...ticketForm, category: e.target.value })} className="dash-select rounded-xl px-3 py-2">
                  {['booking', 'payment', 'refund', 'vehicle', 'technical', 'general', 'other'].map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <select value={ticketForm.bookingId} onChange={(e) => setTicketForm({ ...ticketForm, bookingId: e.target.value })} className="dash-select rounded-xl px-3 py-2">
                  <option value="">Optional Booking</option>
                  {bookings.map((b) => <option key={b._id} value={b._id}>{b.bookingId}</option>)}
                </select>
              </div>
              <textarea required rows={3} placeholder="Describe your issue..." value={ticketForm.description} onChange={(e) => setTicketForm({ ...ticketForm, description: e.target.value })} className="w-full dash-input rounded-xl px-3 py-2" />
              <button type="submit" className="px-5 py-2.5 rounded-xl btn-royal">Submit Ticket</button>
            </div>
          </form>

          <div className="space-y-2">
            {tickets.map((t) => (
              <div key={t._id} className="dash-card rounded-2xl p-4 space-y-1">
                <div className="flex justify-between">
                  <span className="font-bold text-[#1D63FF] dark:text-sky-300">{t.ticketId} — {t.subject}</span>
                  <span className="uppercase font-semibold">{t.status}</span>
                </div>
                <p className="text-slate-600 dark:text-blue-100">{t.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'chat-history' && (
        <div className="space-y-2 text-xs">
          {chatHistory.length === 0 ? (
            <div className="dash-card rounded-2xl p-6 text-center text-slate-500">No chat sessions yet.</div>
          ) : (
            chatHistory.map((c) => (
              <div key={c._id} className="dash-card rounded-2xl p-4 flex justify-between items-center">
                <span><strong>{c.sessionId}</strong> — {c.conversationSummary || 'AI Support Session'}</span>
                <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-[#1D63FF] font-semibold uppercase text-[10px]">{c.status}</span>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'notifications' && (
        <div className="space-y-2 text-xs">
          <button
            type="button"
            onClick={async () => {
              await api.patch('/notifications/read-all');
              setNotifications((p) => p.map((n) => ({ ...n, isRead: true })));
              setUnreadCount(0);
            }}
            className="text-[#1D63FF] font-semibold"
          >
            Mark all read
          </button>
          {notifications.length === 0 ? (
            <div className="dash-card rounded-2xl p-6 text-center text-slate-500">No notifications yet.</div>
          ) : (
            notifications.map((n) => (
              <div key={n._id} className="dash-card rounded-2xl p-4">
                <p className="font-bold">{n.title}</p>
                <p className="text-slate-600 dark:text-blue-100 mt-1">{n.message}</p>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'favorites' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          {favorites.length === 0 ? (
            <div className="col-span-full dash-card rounded-2xl p-6 text-center text-slate-500">No saved favorite vehicles.</div>
          ) : (
            favorites.map((v) => (
              <div key={v._id} className="dash-card rounded-2xl p-4 space-y-2">
                <p className="font-bold text-sm">{v.vehicleName}</p>
                <p className="text-[#1D63FF] font-semibold">₹{v.pricePerDay}/day · {v.location}</p>
                <button type="button" onClick={() => setBookingVehicle(v)} className="w-full py-2 rounded-xl btn-royal">
                  Book Now
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'reviews' && (
        <div className="space-y-5 text-xs">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await api.post('/customer/reviews', reviewForm);
                setReviewForm({ bookingId: '', rating: 5, title: '', comment: '' });
                notify('success', 'Verified review submitted!');
                loadTab('reviews');
              } catch (err) {
                notify('error', err.response?.data?.message || 'Could not submit review.');
              }
            }}
            className="dash-card rounded-2xl overflow-hidden"
          >
            <div className="dash-rainbow-strip" />
            <div className="p-5 space-y-3">
              <h3 className="font-bold text-base bg-gradient-to-r from-amber-500 via-pink-500 to-violet-600 dark:from-amber-300 dark:to-pink-300 bg-clip-text text-transparent">Submit Verified Booking Review</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select required value={reviewForm.bookingId} onChange={(e) => setReviewForm({ ...reviewForm, bookingId: e.target.value })} className="dash-select rounded-xl px-3 py-2">
                  <option value="">Select Confirmed/Completed Booking *</option>
                  {bookings.filter((b) => ['confirmed', 'active', 'completed'].includes(b.bookingStatus)).map((b) => (
                    <option key={b._id} value={b._id}>{b.bookingId} — {b.vehicleId?.vehicleName}</option>
                  ))}
                </select>
                <select value={reviewForm.rating} onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })} className="dash-select rounded-xl px-3 py-2">
                  {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Stars</option>)}
                </select>
              </div>
              <input placeholder="Review Title" value={reviewForm.title} onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })} className="w-full dash-input rounded-xl px-3 py-2" />
              <textarea required rows={2} placeholder="Share your experience..." value={reviewForm.comment} onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })} className="w-full dash-input rounded-xl px-3 py-2" />
              <button type="submit" className="px-5 py-2.5 rounded-xl btn-royal">Publish Review</button>
            </div>
          </form>

          <div className="space-y-2">
            {reviews.map((r) => (
              <div key={r._id} className="dash-card rounded-2xl p-4">
                <p className="font-bold">{r.vehicleId?.vehicleName} — {r.rating}/5 ★</p>
                <p className="text-slate-600 dark:text-blue-100 mt-1">{r.comment}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'help' && (
        <div className="space-y-3 text-xs">
          {faqs.length === 0 ? (
            <div className="dash-card rounded-2xl p-6 text-slate-500">No FAQs available yet. Use the AI Support Chatbot for help.</div>
          ) : (
            faqs.map((f) => (
              <div key={f._id} className="dash-card rounded-2xl p-4">
                <p className="font-bold text-sm">{f.question}</p>
                <p className="text-slate-600 dark:text-blue-100 mt-1">{f.answer}</p>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'settings' && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await api.put('/auth/change-password', passwordForm);
            setPasswordForm({ currentPassword: '', newPassword: '' });
            notify('success', 'Password updated.');
          }}
          className="max-w-md dash-card rounded-2xl overflow-hidden text-xs"
        >
          <div className="dash-rainbow-strip" />
          <div className="p-6 space-y-3">
            <h3 className="font-bold text-base bg-gradient-to-r from-[#1D63FF] via-violet-600 to-pink-500 dark:from-sky-300 dark:to-pink-300 bg-clip-text text-transparent">Change Account Password</h3>
            <input type="password" required placeholder="Current Password" value={passwordForm.currentPassword} onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })} className="w-full dash-input rounded-xl px-3.5 py-2.5" />
            <input type="password" required minLength={8} placeholder="New Password" value={passwordForm.newPassword} onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })} className="w-full dash-input rounded-xl px-3.5 py-2.5" />
            <button type="submit" className="px-5 py-2.5 rounded-xl btn-royal">Update Password</button>
          </div>
        </form>
      )}

      {bookingVehicle && <BookingModal vehicle={bookingVehicle} onClose={() => setBookingVehicle(null)} onBooked={() => loadTab('bookings')} />}
      {payBooking && (
        <RazorpayCheckoutModal
          booking={payBooking}
          onClose={() => setPayBooking(null)}
          onPaid={() => {
            notify('success', `Razorpay payment confirmed for ${payBooking.bookingId}.`);
            loadTab(activeTab);
          }}
        />
      )}
    </DashboardLayout>
  );
}
