import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  UserCircle,
  CarFront,
  PlusCircle,
  CalendarClock,
  Inbox,
  CalendarCheck,
  Users,
  MessageSquare,
  Ticket,
  IndianRupee,
  Receipt,
  Bell,
  Star,
  Settings,
  Download,
  Send,
  AlertTriangle,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';

export default function DealerDashboard() {
  const { dealer, refreshUser } = useAuth();
  const { notifications, setNotifications, setUnreadCount } = useSocket();

  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState({});
  const [dealerProfile, setDealerProfile] = useState(dealer || {});
  const [vehicles, setVehicles] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [chats, setChats] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [replyText, setReplyText] = useState('');
  const [tickets, setTickets] = useState([]);
  const [earnings, setEarnings] = useState({ summary: {}, payments: [] });
  const [reviews, setReviews] = useState([]);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const [newVehicle, setNewVehicle] = useState({
    vehicleName: '',
    brand: '',
    model: '',
    year: new Date().getFullYear(),
    registrationNumber: '',
    category: 'Sedan',
    fuelType: 'Petrol',
    transmission: 'Automatic',
    seats: 5,
    pricePerDay: 80,
    location: '',
    imageUrls: '',
    description: '',
  });
  const [vehicleFiles, setVehicleFiles] = useState([]);
  const [docFile, setDocFile] = useState(null);
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '' });

  const notify = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback({ type: '', text: '' }), 4000);
  };

  const loadTab = async (tab) => {
    try {
      if (tab === 'overview') {
        const { data } = await api.get('/dealer/dashboard');
        setStats(data.stats || {});
        if (data.dealer) setDealerProfile(data.dealer);
      } else if (tab === 'profile') {
        const { data } = await api.get('/dealer/profile');
        setDealerProfile(data.dealer || {});
      } else if (['vehicles', 'availability'].includes(tab)) {
        const { data } = await api.get('/dealer/vehicles');
        setVehicles(data.vehicles || []);
      } else if (['booking-requests', 'manage-bookings'].includes(tab)) {
        const { data } = await api.get('/dealer/bookings');
        setBookings(data.bookings || []);
      } else if (tab === 'customers') {
        const { data } = await api.get('/dealer/customers');
        setCustomers(data.customers || []);
      } else if (tab === 'messages') {
        const { data } = await api.get('/dealer/messages');
        setChats(data.sessions || []);
      } else if (tab === 'tickets') {
        const { data } = await api.get('/dealer/tickets');
        setTickets(data.tickets || []);
      } else if (['earnings', 'payments'].includes(tab)) {
        const { data } = await api.get('/dealer/earnings');
        setEarnings({ summary: data.summary || {}, payments: data.payments || [] });
      } else if (tab === 'reviews') {
        const { data } = await api.get('/dealer/reviews');
        setReviews(data.reviews || []);
      }
    } catch (err) {
      notify('error', err.response?.data?.message || 'Error loading dealer data.');
    }
  };

  useEffect(() => {
    loadTab(activeTab);
  }, [activeTab]);

  const menuItems = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'profile', label: 'My Profile', icon: UserCircle },
    { id: 'vehicles', label: 'My Vehicles', icon: CarFront },
    { id: 'add-vehicle', label: 'Add New Vehicle', icon: PlusCircle },
    { id: 'availability', label: 'Vehicle Availability', icon: CalendarClock },
    { id: 'booking-requests', label: 'Booking Requests', icon: Inbox },
    { id: 'manage-bookings', label: 'Manage Bookings', icon: CalendarCheck },
    { id: 'customers', label: 'Customer Details', icon: Users },
    { id: 'messages', label: 'Customer Messages', icon: MessageSquare },
    { id: 'tickets', label: 'Support Requests', icon: Ticket },
    { id: 'earnings', label: 'Earnings', icon: IndianRupee },
    { id: 'payments', label: 'Payment History', icon: Receipt },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'reviews', label: 'Reviews', icon: Star },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleAddVehicle = async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      Object.entries(newVehicle).forEach(([k, v]) => {
        if (k === 'description') return;
        fd.append(k, v);
      });
      fd.append('specifications', JSON.stringify({ description: newVehicle.description }));
      Array.from(vehicleFiles).forEach((file) => fd.append('images', file));
      await api.post('/vehicles', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      notify('success', 'Vehicle added to your fleet!');
      setActiveTab('vehicles');
    } catch (err) {
      notify('error', err.response?.data?.message || 'Failed to add vehicle.');
    }
  };

  const statTiles = [
    { label: 'Total Vehicles', value: stats.totalVehicles ?? 0, icon: CarFront, grad: 'from-blue-500 to-cyan-400', tint: 'from-blue-500/15 via-cyan-400/10 to-white/80 dark:from-blue-600/25 dark:via-cyan-500/15 dark:to-slate-900/40', glow: 'bg-cyan-400/25' },
    { label: 'Available Vehicles', value: stats.availableVehicles ?? 0, icon: CheckCircle2, grad: 'from-emerald-500 to-teal-400', tint: 'from-emerald-500/15 via-teal-400/10 to-white/80 dark:from-emerald-600/25 dark:via-teal-500/15 dark:to-slate-900/40', glow: 'bg-emerald-400/25' },
    { label: 'Booked Vehicles', value: stats.bookedVehicles ?? 0, icon: CalendarCheck, grad: 'from-violet-500 to-indigo-500', tint: 'from-violet-500/15 via-indigo-400/10 to-white/80 dark:from-violet-600/25 dark:via-indigo-500/15 dark:to-slate-900/40', glow: 'bg-violet-400/25' },
    { label: 'Pending Requests', value: stats.pendingBookings ?? 0, icon: Clock, grad: 'from-amber-400 to-orange-500', tint: 'from-amber-400/20 via-orange-400/10 to-white/80 dark:from-amber-500/25 dark:via-orange-500/15 dark:to-slate-900/40', glow: 'bg-amber-400/25' },
    { label: 'Confirmed Bookings', value: stats.confirmedBookings ?? 0, icon: Inbox, grad: 'from-sky-500 to-blue-600', tint: 'from-sky-500/15 via-blue-400/10 to-white/80 dark:from-sky-600/25 dark:via-blue-500/15 dark:to-slate-900/40', glow: 'bg-sky-400/25' },
    { label: 'Completed Bookings', value: stats.completedBookings ?? 0, icon: Star, grad: 'from-teal-500 to-emerald-500', tint: 'from-teal-500/15 via-emerald-400/10 to-white/80 dark:from-teal-600/25 dark:via-emerald-500/15 dark:to-slate-900/40', glow: 'bg-teal-400/25' },
    { label: 'Total Earnings', value: `₹${stats.totalEarnings ?? 0}`, icon: IndianRupee, grad: 'from-emerald-500 to-green-600', tint: 'from-green-500/15 via-emerald-400/10 to-white/80 dark:from-green-600/25 dark:via-emerald-500/15 dark:to-slate-900/40', glow: 'bg-green-400/25' },
    { label: 'Pending Settlement', value: `₹${stats.pendingSettlement ?? 0}`, icon: Receipt, grad: 'from-rose-500 to-pink-500', tint: 'from-rose-500/15 via-pink-400/10 to-white/80 dark:from-rose-600/25 dark:via-pink-500/15 dark:to-slate-900/40', glow: 'bg-pink-400/25' },
  ];

  return (
    <DashboardLayout
      title={dealerProfile?.businessName || 'Dealer Portal'}
      menuItems={menuItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {dealerProfile?.approvalStatus && dealerProfile.approvalStatus !== 'approved' && (
        <div className="mb-4 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
          <div>
            <p className="font-bold">Dealer Account Status: {dealerProfile.approvalStatus.toUpperCase()}</p>
            <p>An administrator must approve your dealer registration before you can publish vehicles or accept bookings.</p>
          </div>
        </div>
      )}

      {feedback.text && (
        <div className={`mb-4 p-3 rounded-xl text-xs border font-medium ${feedback.type === 'error' ? 'bg-rose-50 border-rose-200 text-rose-700' : 'bg-emerald-50 border-emerald-200 text-emerald-700'}`}>
          {feedback.text}
        </div>
      )}

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="hero-dusk-bg text-white rounded-3xl p-6 flex flex-wrap items-center justify-between gap-4 shadow-xl relative overflow-hidden border border-white/20"
          >
            <div className="absolute -right-8 -top-8 w-52 h-52 bg-emerald-400/25 rounded-full blur-2xl animate-aurora-1 pointer-events-none" />
            <div className="absolute -left-10 -bottom-10 w-48 h-48 bg-pink-500/25 rounded-full blur-2xl animate-aurora-2 pointer-events-none" />
            <div className="absolute right-16 -bottom-12 w-44 h-44 bg-sky-400/20 rounded-full blur-2xl animate-aurora-1 pointer-events-none" />
            <div className="relative z-10">
              <p className="text-xs text-sky-300 font-semibold uppercase tracking-wider">Dealer Fleet Center</p>
              <h2 className="font-display text-2xl font-bold mt-1">{dealerProfile?.businessName || 'My Dealership'}</h2>
              <p className="text-xs text-blue-100/85 mt-0.5">Monitor bookings, vehicle availability, and earnings in real time.</p>
            </div>
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={() => setActiveTab('add-vehicle')}
              className="relative z-10 px-5 py-2.5 rounded-full btn-royal text-xs flex items-center gap-1.5"
            >
              <PlusCircle className="w-4 h-4" /> Add Vehicle
            </motion.button>
          </motion.div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {statTiles.map((c, idx) => (
              <motion.div
                key={c.label}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04 }}
                whileHover={{ y: -6, scale: 1.02 }}
                className={`dash-card animated-border rounded-2xl p-4 flex items-center gap-3.5 relative overflow-hidden bg-gradient-to-br ${c.tint}`}
              >
                <div className={`absolute -right-5 -bottom-5 w-20 h-20 ${c.glow} rounded-full blur-xl pointer-events-none`} />
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${c.grad} flex items-center justify-center shadow-lg shrink-0 relative z-10`}>
                  <c.icon className="w-5 h-5 text-white" />
                </div>
                <div className="relative z-10">
                  <p className="text-xl font-display font-bold leading-none">{c.value}</p>
                  <p className="text-[11px] text-slate-600 dark:text-blue-200 mt-1 font-medium">{c.label}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'profile' && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const fd = new FormData();
            ['businessName', 'businessLicenseNumber', 'taxId', 'address', 'city', 'phone'].forEach((k) => {
              fd.append(k, dealerProfile[k] || '');
            });
            if (docFile) fd.append('document', docFile);
            const { data } = await api.put('/dealer/profile', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
            setDealerProfile(data.dealer);
            await refreshUser();
            notify('success', 'Dealer profile updated.');
          }}
          className="max-w-xl dash-card rounded-2xl overflow-hidden text-xs"
        >
          <div className="dash-rainbow-strip" />
          <div className="p-6 space-y-3">
            <h3 className="font-bold text-base bg-gradient-to-r from-[#1D63FF] via-violet-600 to-pink-500 dark:from-sky-300 dark:to-pink-300 bg-clip-text text-transparent">Dealer Business Profile &amp; Documents</h3>
            <input value={dealerProfile.businessName || ''} onChange={(e) => setDealerProfile({ ...dealerProfile, businessName: e.target.value })} placeholder="Business Name" className="w-full dash-input rounded-xl px-3.5 py-2.5" />
            <input value={dealerProfile.businessLicenseNumber || ''} onChange={(e) => setDealerProfile({ ...dealerProfile, businessLicenseNumber: e.target.value })} placeholder="License Number" className="w-full dash-input rounded-xl px-3.5 py-2.5" />
            <input value={dealerProfile.city || ''} onChange={(e) => setDealerProfile({ ...dealerProfile, city: e.target.value })} placeholder="City" className="w-full dash-input rounded-xl px-3.5 py-2.5" />
            <input value={dealerProfile.address || ''} onChange={(e) => setDealerProfile({ ...dealerProfile, address: e.target.value })} placeholder="Business Address" className="w-full dash-input rounded-xl px-3.5 py-2.5" />
            <input value={dealerProfile.phone || ''} onChange={(e) => setDealerProfile({ ...dealerProfile, phone: e.target.value })} placeholder="Business Phone" className="w-full dash-input rounded-xl px-3.5 py-2.5" />
            <div>
              <label className="block mb-1 text-slate-500 dark:text-blue-200 font-medium">Upload Verification Document</label>
              <input type="file" onChange={(e) => setDocFile(e.target.files?.[0] || null)} />
            </div>
            <button type="submit" className="px-5 py-2.5 rounded-xl btn-royal">Save Profile</button>
          </div>
        </form>
      )}

      {(activeTab === 'vehicles' || activeTab === 'availability') && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {vehicles.length === 0 ? (
            <div className="col-span-full dash-card rounded-2xl p-8 text-center text-xs text-slate-500">
              You have not added any vehicles yet. Use &ldquo;Add New Vehicle&rdquo; to list your fleet.
            </div>
          ) : (
            vehicles.map((v) => (
              <div key={v._id} className="dash-card rounded-2xl overflow-hidden flex flex-col justify-between text-xs">
                <div>
                  <div className="h-32 bg-gradient-to-br from-[#0A2252] via-[#1D63FF] to-[#8B5CF6] relative overflow-hidden">
                    {v.images?.[0] ? (
                      <img src={v.images[0]} alt={v.vehicleName} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center"><CarFront className="w-10 h-10 text-white/60" /></div>
                    )}
                    <span className="absolute top-2 right-2 px-2.5 py-0.5 rounded-full bg-amber-300 text-slate-950 font-bold">
                      ₹{v.pricePerDay}/d
                    </span>
                  </div>
                  <div className="p-4 space-y-1.5">
                    <h4 className="font-bold text-sm">{v.vehicleName}</h4>
                    <p className="text-slate-500 dark:text-blue-200">{v.brand} {v.model} · {v.location}</p>
                    <p className="text-slate-500">Reg: {v.registrationNumber}</p>
                  </div>
                </div>
                <div className="px-4 pb-4 flex items-center justify-between pt-2 border-t border-slate-100 dark:border-white/10">
                  <select
                    value={v.availabilityStatus}
                    onChange={async (e) => {
                      await api.put(`/vehicles/${v._id}`, { availabilityStatus: e.target.value });
                      loadTab('vehicles');
                    }}
                    className="dash-select rounded-lg px-2.5 py-1"
                  >
                    {['available', 'booked', 'maintenance', 'unavailable'].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={async () => {
                      await api.delete(`/vehicles/${v._id}`);
                      loadTab('vehicles');
                    }}
                    className="px-3 py-1 rounded-lg bg-rose-50 dark:bg-rose-500/20 text-rose-600 dark:text-rose-300 font-medium"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'add-vehicle' && (
        <form onSubmit={handleAddVehicle} className="max-w-2xl dash-card rounded-2xl overflow-hidden text-xs">
          <div className="dash-rainbow-strip" />
          <div className="p-6 space-y-3">
            <h3 className="font-bold text-base bg-gradient-to-r from-[#1D63FF] via-violet-600 to-emerald-500 dark:from-sky-300 dark:to-emerald-300 bg-clip-text text-transparent">Add New Vehicle to Fleet</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input required placeholder="Vehicle Name *" value={newVehicle.vehicleName} onChange={(e) => setNewVehicle({ ...newVehicle, vehicleName: e.target.value })} className="dash-input rounded-xl px-3 py-2" />
              <input required placeholder="Brand *" value={newVehicle.brand} onChange={(e) => setNewVehicle({ ...newVehicle, brand: e.target.value })} className="dash-input rounded-xl px-3 py-2" />
              <input required placeholder="Model *" value={newVehicle.model} onChange={(e) => setNewVehicle({ ...newVehicle, model: e.target.value })} className="dash-input rounded-xl px-3 py-2" />
              <input required placeholder="Registration No *" value={newVehicle.registrationNumber} onChange={(e) => setNewVehicle({ ...newVehicle, registrationNumber: e.target.value })} className="dash-input rounded-xl px-3 py-2" />
              <select value={newVehicle.category} onChange={(e) => setNewVehicle({ ...newVehicle, category: e.target.value })} className="dash-select rounded-xl px-3 py-2">
                {['Sedan', 'SUV', 'Luxury', 'Electric', 'Sports', 'Van', 'Compact'].map((c) => <option key={c}>{c}</option>)}
              </select>
              <select value={newVehicle.fuelType} onChange={(e) => setNewVehicle({ ...newVehicle, fuelType: e.target.value })} className="dash-select rounded-xl px-3 py-2">
                {['Petrol', 'Diesel', 'Electric', 'Hybrid'].map((f) => <option key={f}>{f}</option>)}
              </select>
              <select value={newVehicle.transmission} onChange={(e) => setNewVehicle({ ...newVehicle, transmission: e.target.value })} className="dash-select rounded-xl px-3 py-2">
                {['Automatic', 'Manual'].map((t) => <option key={t}>{t}</option>)}
              </select>
              <input type="number" min={2} max={15} required placeholder="Seats" value={newVehicle.seats} onChange={(e) => setNewVehicle({ ...newVehicle, seats: e.target.value })} className="dash-input rounded-xl px-3 py-2" />
              <input type="number" min={1} required placeholder="Price per day (₹)" value={newVehicle.pricePerDay} onChange={(e) => setNewVehicle({ ...newVehicle, pricePerDay: e.target.value })} className="dash-input rounded-xl px-3 py-2" />
              <input required placeholder="Location *" value={newVehicle.location} onChange={(e) => setNewVehicle({ ...newVehicle, location: e.target.value })} className="dash-input rounded-xl px-3 py-2" />
            </div>
            <input placeholder="Image URLs (comma separated)" value={newVehicle.imageUrls} onChange={(e) => setNewVehicle({ ...newVehicle, imageUrls: e.target.value })} className="w-full dash-input rounded-xl px-3 py-2" />
            <textarea rows={2} placeholder="Description & specifications" value={newVehicle.description} onChange={(e) => setNewVehicle({ ...newVehicle, description: e.target.value })} className="w-full dash-input rounded-xl px-3 py-2" />
            <input type="file" multiple accept="image/*" onChange={(e) => setVehicleFiles(e.target.files)} />
            <button type="submit" className="px-5 py-2.5 rounded-xl btn-royal">Publish Vehicle</button>
          </div>
        </form>
      )}

      {(activeTab === 'booking-requests' || activeTab === 'manage-bookings') && (
        <div className="space-y-3">
          {bookings
            .filter((b) => (activeTab === 'booking-requests' ? b.bookingStatus === 'pending' : true))
            .map((b) => (
              <div key={b._id} className="dash-card rounded-2xl p-4 flex flex-wrap justify-between items-center gap-3 text-xs">
                <div>
                  <p className="font-bold text-[#1D63FF] dark:text-sky-300">{b.bookingId} · {b.vehicleId?.vehicleName}</p>
                  <p className="font-medium">Customer: {b.customerId?.fullName} ({b.customerId?.phone || b.customerId?.email})</p>
                  <p className="text-slate-500 dark:text-blue-200">{new Date(b.pickupDate).toLocaleDateString()} → {new Date(b.returnDate).toLocaleDateString()} · ₹{b.totalPrice} · Status: {b.bookingStatus}</p>
                </div>
                <div className="flex gap-2">
                  {b.bookingStatus === 'pending' && (
                    <>
                      <button type="button" onClick={async () => { await api.put(`/dealer/bookings/${b._id}`, { bookingStatus: 'confirmed' }); loadTab(activeTab); }} className="px-3 py-1.5 rounded-lg bg-emerald-500 text-white font-semibold">Accept</button>
                      <button type="button" onClick={async () => { await api.put(`/dealer/bookings/${b._id}`, { bookingStatus: 'rejected' }); loadTab(activeTab); }} className="px-3 py-1.5 rounded-lg bg-rose-500 text-white font-semibold">Reject</button>
                    </>
                  )}
                  {b.bookingStatus === 'confirmed' && (
                    <button type="button" onClick={async () => { await api.put(`/dealer/bookings/${b._id}`, { bookingStatus: 'active' }); loadTab(activeTab); }} className="px-3 py-1.5 rounded-lg btn-royal">Mark Active</button>
                  )}
                  {b.bookingStatus === 'active' && (
                    <button type="button" onClick={async () => { await api.put(`/dealer/bookings/${b._id}`, { bookingStatus: 'completed' }); loadTab(activeTab); }} className="px-3 py-1.5 rounded-lg bg-teal-500 text-white font-semibold">Complete</button>
                  )}
                </div>
              </div>
            ))}
          {bookings.length === 0 && (
            <div className="dash-card rounded-2xl p-6 text-center text-xs text-slate-500">No bookings yet.</div>
          )}
        </div>
      )}

      {activeTab === 'customers' && (
        <div className="dash-card rounded-2xl overflow-hidden text-xs">
          <div className="dash-rainbow-strip" />
          <div className="p-5 space-y-2">
            <h3 className="font-bold text-base mb-2 bg-gradient-to-r from-[#1D63FF] via-violet-600 to-pink-500 dark:from-sky-300 dark:to-pink-300 bg-clip-text text-transparent">Customers Who Booked Your Vehicles</h3>
            {customers.length === 0 ? (
              <p className="text-slate-500 dark:text-blue-200">No customer bookings yet.</p>
            ) : (
              customers.map((c) => (
                <div key={c._id} className="p-3 rounded-xl dash-row flex justify-between">
                  <span><strong>{c.fullName}</strong> ({c.email})</span>
                  <span className="text-[#1D63FF] dark:text-sky-300 font-bold">{c.bookingsCount} booking(s) · ₹{c.totalSpent}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'messages' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 h-[520px]">
          <div className="dash-card rounded-2xl p-4 space-y-2 overflow-y-auto text-xs">
            <h3 className="font-bold text-sm">Escalated Customer Chats</h3>
            {chats.length === 0 && <p className="text-slate-500">No escalated chats assigned to your fleet.</p>}
            {chats.map((s) => (
              <button
                key={s._id}
                type="button"
                onClick={async () => {
                  setSelectedChat(s);
                  const { data } = await api.get(`/chat/sessions/${s.sessionId}`);
                  setChatMessages(data.messages || []);
                }}
                className="w-full text-left p-3 rounded-xl bg-slate-50 dark:bg-white/10 border border-slate-200 dark:border-white/15"
              >
                <p className="font-semibold">{s.customerId?.fullName || s.sessionId}</p>
                <p className="text-slate-500">{s.status}</p>
              </button>
            ))}
          </div>
          <div className="lg:col-span-2 dash-card rounded-2xl p-4 flex flex-col text-xs">
            {!selectedChat ? (
              <div className="flex-1 flex items-center justify-center text-slate-400">Select a conversation</div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto space-y-2">
                  {chatMessages.map((m) => (
                    <div key={m._id} className="p-2.5 rounded-xl bg-slate-100 dark:bg-white/10">
                      <span className="text-[#1D63FF] dark:text-sky-300 uppercase text-[10px] font-bold mr-2">{m.senderRole}</span>
                      {m.message}
                    </div>
                  ))}
                </div>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const { data } = await api.post(`/chat/sessions/${selectedChat.sessionId}/reply`, { message: replyText });
                    setChatMessages((p) => [...p, data.message]);
                    setReplyText('');
                  }}
                  className="pt-3 flex gap-2"
                >
                  <input value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder="Reply..." className="flex-1 dash-input rounded-xl px-3 py-2" />
                  <button type="submit" className="px-4 py-2 rounded-xl btn-royal"><Send className="w-3.5 h-3.5" /></button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {activeTab === 'tickets' && (
        <div className="space-y-3 text-xs">
          {tickets.length === 0 ? (
            <div className="dash-card rounded-2xl p-6 text-center text-slate-500">No vehicle-related support tickets.</div>
          ) : (
            tickets.map((t) => (
              <div key={t._id} className="dash-card rounded-2xl p-4 space-y-1">
                <p className="font-bold text-sm">{t.ticketId}: {t.subject}</p>
                <p>{t.description}</p>
                <p className="text-[#1D63FF] font-semibold">Status: {t.status} · Priority: {t.priority}</p>
              </div>
            ))
          )}
        </div>
      )}

      {(activeTab === 'earnings' || activeTab === 'payments') && (
        <div className="space-y-4 text-xs">
          <div className="dash-card rounded-2xl overflow-hidden">
            <div className="dash-rainbow-strip" />
            <div className="p-5 flex flex-wrap justify-between items-center gap-3">
              <div className="flex gap-8">
                <div><p className="text-slate-500 dark:text-blue-200">Total Earnings</p><p className="text-2xl font-bold text-emerald-600 dark:text-emerald-300">₹{earnings.summary.totalEarnings ?? 0}</p></div>
                <div><p className="text-slate-500 dark:text-blue-200">Pending Settlement</p><p className="text-2xl font-bold text-[#1D63FF] dark:text-sky-300">₹{earnings.summary.pendingSettlement ?? 0}</p></div>
              </div>
              <button type="button" onClick={() => window.open('/api/dealer/earnings/export', '_blank')} className="px-4 py-2 rounded-xl btn-royal flex items-center gap-1.5">
                <Download className="w-3.5 h-3.5" /> Download Earnings PDF
              </button>
            </div>
          </div>
          <div className="dash-card rounded-2xl p-4 space-y-2">
            {earnings.payments.length === 0 ? (
              <p className="text-slate-500 dark:text-blue-200">No completed booking payments yet.</p>
            ) : (
              earnings.payments.map((p) => (
                <div key={p._id} className="p-3 rounded-xl dash-row flex justify-between">
                  <span><strong>{p.transactionId}</strong> · Booking {p.bookingId?.bookingId}</span>
                  <span className="text-emerald-600 dark:text-emerald-300 font-bold">+₹{p.dealerEarnings} (Gross ₹{p.amount})</span>
                </div>
              ))
            )}
          </div>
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
          {notifications.map((n) => (
            <div key={n._id} className="dash-card rounded-2xl p-4">
              <p className="font-bold">{n.title}</p>
              <p className="mt-1">{n.message}</p>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'reviews' && (
        <div className="space-y-3 text-xs">
          {reviews.length === 0 ? (
            <div className="dash-card rounded-2xl p-6 text-center text-slate-500">No customer reviews for your vehicles yet.</div>
          ) : (
            reviews.map((r) => (
              <div key={r._id} className="dash-card rounded-2xl p-4">
                <p className="font-bold">{r.vehicleId?.vehicleName} — {r.rating}/5 ★</p>
                <p className="mt-1">{r.comment}</p>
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
            notify('success', 'Password changed successfully.');
          }}
          className="max-w-md dash-card rounded-2xl overflow-hidden text-xs"
        >
          <div className="dash-rainbow-strip" />
          <div className="p-6 space-y-3">
            <h3 className="font-bold text-base bg-gradient-to-r from-[#1D63FF] via-violet-600 to-pink-500 dark:from-sky-300 dark:to-pink-300 bg-clip-text text-transparent">Security Settings</h3>
            <input type="password" required placeholder="Current Password" value={passwordForm.currentPassword} onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })} className="w-full dash-input rounded-xl px-3.5 py-2.5" />
            <input type="password" required minLength={8} placeholder="New Password (min 8 chars)" value={passwordForm.newPassword} onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })} className="w-full dash-input rounded-xl px-3.5 py-2.5" />
            <button type="submit" className="px-5 py-2.5 rounded-xl btn-royal">Change Password</button>
          </div>
        </form>
      )}
    </DashboardLayout>
  );
}
