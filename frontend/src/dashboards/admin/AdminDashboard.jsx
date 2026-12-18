import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LayoutDashboard,
  Users,
  Building2,
  CarFront,
  CalendarCheck,
  Bot,
  MessageSquare,
  Ticket,
  MailWarning,
  HelpCircle,
  BookOpen,
  Star,
  BarChart3,
  Bell,
  UserCog,
  Settings,
  Download,
  Trash2,
  Plus,
  Send,
  IndianRupee,
  CheckCircle2,
  Clock,
  XCircle,
  Pencil,
  Upload,
  X,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';

export default function AdminDashboard() {
  const { user, refreshUser } = useAuth();
  const { notifications, setNotifications, setUnreadCount } = useSocket();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const [stats, setStats] = useState({});
  const [customers, setCustomers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [selectedUserDetail, setSelectedUserDetail] = useState(null);
  const [dealers, setDealers] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [chatSessions, setChatSessions] = useState([]);
  const [activeChatSession, setActiveChatSession] = useState(null);
  const [activeChatMessages, setActiveChatMessages] = useState([]);
  const [agentReplyText, setAgentReplyText] = useState('');
  const [faqs, setFaqs] = useState([]);
  const [knowledgeDocs, setKnowledgeDocs] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [chatbotConfig, setChatbotConfig] = useState(null);
  const [unansweredQuestions, setUnansweredQuestions] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);

  const [vehicleForm, setVehicleForm] = useState({
    dealerId: '',
    vehicleName: '',
    brand: '',
    model: '',
    year: new Date().getFullYear(),
    registrationNumber: '',
    category: 'SUV',
    fuelType: 'Electric',
    transmission: 'Automatic',
    seats: 5,
    pricePerDay: 3999,
    location: '',
    imageUrls: '',
    description: '',
  });
  const [vehicleFiles, setVehicleFiles] = useState([]);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [editVehicleFiles, setEditVehicleFiles] = useState([]);
  const [savingEditVehicle, setSavingEditVehicle] = useState(false);
  const [faqForm, setFaqForm] = useState({ question: '', answer: '', category: 'General', keywords: '' });
  const [kbForm, setKbForm] = useState({ title: '', category: 'general', content: '', tags: '' });
  const [kbFile, setKbFile] = useState(null);
  const [settingsForm, setSettingsForm] = useState({});
  const [profileForm, setProfileForm] = useState({ fullName: user?.fullName || '', phone: user?.phone || '' });

  const notifyMsg = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback({ type: '', text: '' }), 4000);
  };

  const loadTabData = async (tab) => {
    setLoading(true);
    try {
      if (tab === 'overview') {
        const { data } = await api.get('/admin/dashboard');
        setStats(data.stats || {});
      } else if (tab === 'customers') {
        const { data } = await api.get('/admin/users', { params: { role: 'customer', search: userSearch } });
        setCustomers(data.users || []);
      } else if (tab === 'dealers') {
        const { data } = await api.get('/admin/dealers');
        setDealers(data.dealers || []);
      } else if (tab === 'vehicles') {
        const [vRes, dRes] = await Promise.all([api.get('/vehicles'), api.get('/admin/dealers')]);
        setVehicles(vRes.data.vehicles || []);
        setDealers(dRes.data.dealers || []);
      } else if (tab === 'bookings') {
        const { data } = await api.get('/admin/bookings');
        setBookings(data.bookings || []);
      } else if (tab === 'chatbot') {
        const { data } = await api.get('/admin/chatbot');
        setChatbotConfig(data);
        setSettingsForm(data.settings || {});
        setUnansweredQuestions(data.unansweredQuestions || []);
      } else if (tab === 'live-chat') {
        const { data } = await api.get('/chat/sessions');
        setChatSessions(data.sessions || []);
      } else if (tab === 'tickets') {
        const { data } = await api.get('/admin/tickets');
        setTickets(data.tickets || []);
      } else if (tab === 'complaints') {
        const { data } = await api.get('/admin/contacts');
        setContacts(data.messages || []);
      } else if (tab === 'faqs') {
        const { data } = await api.get('/admin/faqs');
        setFaqs(data.faqs || []);
      } else if (tab === 'knowledge') {
        const { data } = await api.get('/admin/knowledge');
        setKnowledgeDocs(data.documents || []);
      } else if (tab === 'reviews') {
        const { data } = await api.get('/admin/reviews');
        setReviews(data.reviews || []);
      } else if (tab === 'analytics') {
        const [aRes, lRes] = await Promise.all([api.get('/admin/analytics'), api.get('/admin/audit-logs')]);
        setAnalytics(aRes.data.analytics || null);
        setAuditLogs(lRes.data.logs || []);
      } else if (tab === 'settings') {
        const { data } = await api.get('/admin/chatbot');
        setSettingsForm(data.settings || {});
      }
    } catch (err) {
      notifyMsg('error', err.response?.data?.message || 'Failed to load data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTabData(activeTab);
  }, [activeTab]);

  const menuItems = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'customers', label: 'Manage Customers', icon: Users },
    { id: 'dealers', label: 'Manage Dealers', icon: Building2 },
    { id: 'vehicles', label: 'Manage Vehicles', icon: CarFront },
    { id: 'bookings', label: 'Manage Bookings', icon: CalendarCheck },
    { id: 'chatbot', label: 'AI Chatbot Management', icon: Bot },
    { id: 'live-chat', label: 'Live Chat Management', icon: MessageSquare },
    { id: 'tickets', label: 'Support Tickets', icon: Ticket },
    { id: 'complaints', label: 'Customer Complaints', icon: MailWarning },
    { id: 'faqs', label: 'FAQ Management', icon: HelpCircle },
    { id: 'knowledge', label: 'Knowledge Base', icon: BookOpen },
    { id: 'reviews', label: 'Reviews & Feedback', icon: Star },
    { id: 'analytics', label: 'Reports & Analytics', icon: BarChart3 },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'profile', label: 'Admin Profile', icon: UserCog },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleOpenChatSession = async (session) => {
    setActiveChatSession(session);
    const { data } = await api.get(`/chat/sessions/${session.sessionId}`);
    setActiveChatMessages(data.messages || []);
  };

  const handleJoinAndReply = async (e) => {
    e.preventDefault();
    if (!activeChatSession || !agentReplyText.trim()) return;
    if (activeChatSession.status !== 'agent_active') {
      await api.post(`/chat/sessions/${activeChatSession.sessionId}/join`);
    }
    const { data } = await api.post(`/chat/sessions/${activeChatSession.sessionId}/reply`, {
      message: agentReplyText,
    });
    setActiveChatMessages((prev) => [...prev, data.message]);
    setActiveChatSession(data.session);
    setAgentReplyText('');
  };

  const handleExport = (type, format) => {
    window.open(`/api/admin/reports/export?type=${type}&format=${format}`, '_blank');
  };

  const overviewCards = [
    { label: 'Total Customers', value: stats.totalCustomers ?? 0, icon: Users, grad: 'from-blue-500 to-cyan-400', tint: 'from-blue-500/15 via-cyan-400/10 to-white/80 dark:from-blue-600/25 dark:via-cyan-500/15 dark:to-slate-900/40', glow: 'bg-cyan-400/25' },
    { label: 'Total Dealers', value: stats.totalDealers ?? 0, icon: Building2, grad: 'from-violet-500 to-indigo-500', tint: 'from-violet-500/15 via-indigo-400/10 to-white/80 dark:from-violet-600/25 dark:via-indigo-500/15 dark:to-slate-900/40', glow: 'bg-violet-400/25' },
    { label: 'Total Vehicles', value: stats.totalVehicles ?? 0, icon: CarFront, grad: 'from-sky-500 to-blue-600', tint: 'from-sky-500/15 via-blue-400/10 to-white/80 dark:from-sky-600/25 dark:via-blue-500/15 dark:to-slate-900/40', glow: 'bg-sky-400/25' },
    { label: 'Total Bookings', value: stats.totalBookings ?? 0, icon: CalendarCheck, grad: 'from-emerald-500 to-teal-400', tint: 'from-emerald-500/15 via-teal-400/10 to-white/80 dark:from-emerald-600/25 dark:via-teal-500/15 dark:to-slate-900/40', glow: 'bg-emerald-400/25' },
    { label: 'Active Bookings', value: stats.activeBookings ?? 0, icon: CheckCircle2, grad: 'from-teal-500 to-emerald-500', tint: 'from-teal-500/15 via-emerald-400/10 to-white/80 dark:from-teal-600/25 dark:via-emerald-500/15 dark:to-slate-900/40', glow: 'bg-teal-400/25' },
    { label: 'Pending Bookings', value: stats.pendingBookings ?? 0, icon: Clock, grad: 'from-amber-400 to-orange-500', tint: 'from-amber-400/20 via-orange-400/10 to-white/80 dark:from-amber-500/25 dark:via-orange-500/15 dark:to-slate-900/40', glow: 'bg-amber-400/25' },
    { label: 'Completed Bookings', value: stats.completedBookings ?? 0, icon: Star, grad: 'from-indigo-500 to-purple-500', tint: 'from-indigo-500/15 via-purple-400/10 to-white/80 dark:from-indigo-600/25 dark:via-purple-500/15 dark:to-slate-900/40', glow: 'bg-purple-400/25' },
    { label: 'Cancelled Bookings', value: stats.cancelledBookings ?? 0, icon: XCircle, grad: 'from-rose-500 to-pink-500', tint: 'from-rose-500/15 via-pink-400/10 to-white/80 dark:from-rose-600/25 dark:via-pink-500/15 dark:to-slate-900/40', glow: 'bg-pink-400/25' },
    { label: 'Open Tickets', value: stats.openTickets ?? 0, icon: Ticket, grad: 'from-orange-500 to-red-500', tint: 'from-orange-500/15 via-rose-400/10 to-white/80 dark:from-orange-600/25 dark:via-rose-500/15 dark:to-slate-900/40', glow: 'bg-orange-400/25' },
    { label: 'Resolved Tickets', value: stats.resolvedTickets ?? 0, icon: CheckCircle2, grad: 'from-green-500 to-emerald-500', tint: 'from-green-500/15 via-emerald-400/10 to-white/80 dark:from-green-600/25 dark:via-emerald-500/15 dark:to-slate-900/40', glow: 'bg-green-400/25' },
    { label: 'AI Chat Sessions', value: stats.totalChatSessions ?? 0, icon: Bot, grad: 'from-cyan-500 to-blue-500', tint: 'from-cyan-500/15 via-blue-400/10 to-white/80 dark:from-cyan-600/25 dark:via-blue-500/15 dark:to-slate-900/40', glow: 'bg-cyan-400/25' },
    { label: 'Total Revenue', value: `₹${stats.totalRevenue ?? 0}`, icon: IndianRupee, grad: 'from-emerald-600 to-teal-500', tint: 'from-emerald-500/20 via-cyan-400/10 to-white/80 dark:from-emerald-600/25 dark:via-cyan-500/15 dark:to-slate-900/40', glow: 'bg-emerald-400/25' },
  ];

  return (
    <DashboardLayout
      title="Administrator Control Center"
      menuItems={menuItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {feedback.text && (
        <div className={`mb-4 p-3 rounded-xl text-xs border font-medium ${feedback.type === 'error' ? 'bg-rose-50 border-rose-200 text-rose-700' : 'bg-emerald-50 border-emerald-200 text-emerald-700'}`}>
          {feedback.text}
        </div>
      )}

      {loading && <p className="text-xs text-[#1D63FF] font-semibold mb-3 animate-pulse">Syncing live MongoDB records...</p>}

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="hero-dusk-bg text-white rounded-3xl p-6 flex flex-wrap justify-between items-center gap-4 shadow-xl relative overflow-hidden border border-white/20"
          >
            <div className="absolute -right-8 -top-8 w-56 h-56 bg-violet-400/25 rounded-full blur-2xl animate-aurora-2 pointer-events-none" />
            <div className="absolute -left-10 -bottom-10 w-52 h-52 bg-pink-500/25 rounded-full blur-2xl animate-aurora-1 pointer-events-none" />
            <div className="absolute right-20 -bottom-12 w-44 h-44 bg-emerald-400/25 rounded-full blur-2xl animate-aurora-2 pointer-events-none" />
            <div className="relative z-10">
              <p className="text-xs text-sky-300 font-semibold uppercase tracking-wider">Platform Telemetry</p>
              <h2 className="font-display text-2xl font-bold mt-1">Real-Time Operations Overview</h2>
              <p className="text-xs text-blue-100/85 mt-0.5">Live metrics across customers, dealers, fleet, bookings, and AI support.</p>
            </div>
            <div className="flex gap-2 relative z-10">
              <motion.button whileHover={{ scale: 1.04 }} type="button" onClick={() => setActiveTab('live-chat')} className="px-4 py-2 rounded-full btn-royal text-xs">
                Live Support Desk
              </motion.button>
              <motion.button whileHover={{ scale: 1.04 }} type="button" onClick={() => setActiveTab('chatbot')} className="px-4 py-2 rounded-full bg-white/15 border border-white/25 text-xs font-medium">
                AI Settings
              </motion.button>
            </div>
          </motion.div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {overviewCards.map((card, idx) => (
              <motion.div
                key={card.label}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.03 }}
                whileHover={{ y: -6, scale: 1.02 }}
                className={`dash-card animated-border rounded-2xl p-4 flex items-center gap-3.5 relative overflow-hidden bg-gradient-to-br ${card.tint}`}
              >
                <div className={`absolute -right-5 -bottom-5 w-20 h-20 ${card.glow} rounded-full blur-xl pointer-events-none`} />
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${card.grad} flex items-center justify-center shadow-lg shrink-0 relative z-10`}>
                  <card.icon className="w-5 h-5 text-white" />
                </div>
                <div className="relative z-10">
                  <p className="text-xl font-display font-bold leading-none">{card.value}</p>
                  <p className="text-[11px] text-slate-600 dark:text-blue-200 mt-1 font-medium">{card.label}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'customers' && (
        <div className="space-y-4">
          <div className="flex gap-2">
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Search customers by name, email, phone..."
              className="dash-input px-4 py-2 rounded-xl text-xs flex-1 max-w-md"
            />
            <button type="button" onClick={() => loadTabData('customers')} className="px-4 py-2 rounded-xl btn-royal text-xs">
              Search
            </button>
          </div>

          <div className="dash-card rounded-2xl overflow-hidden">
            <div className="dash-rainbow-strip" />
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="border-b border-indigo-200/70 dark:border-white/10 text-indigo-900 dark:text-blue-100 dash-thead">
                <tr>
                  <th className="p-3.5">Name</th>
                  <th className="p-3.5">Email</th>
                  <th className="p-3.5">Phone</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {customers.length === 0 ? (
                  <tr><td colSpan={5} className="p-6 text-center text-slate-500">No customers found.</td></tr>
                ) : (
                  customers.map((c) => (
                    <tr key={c._id}>
                      <td className="p-3.5 font-semibold">{c.fullName}</td>
                      <td className="p-3.5">{c.email}</td>
                      <td className="p-3.5">{c.phone || '—'}</td>
                      <td className="p-3.5"><span className="px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-white/10 text-[#1D63FF] dark:text-sky-300 uppercase text-[10px] font-bold">{c.accountStatus}</span></td>
                      <td className="p-3.5 flex flex-wrap gap-1.5">
                        <button type="button" onClick={async () => { const { data } = await api.get(`/admin/users/${c._id}`); setSelectedUserDetail(data); }} className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-white/20">History</button>
                        <button type="button" onClick={async () => { await api.put(`/admin/users/${c._id}/status`, { accountStatus: c.accountStatus === 'active' ? 'blocked' : 'active' }); loadTabData('customers'); }} className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 font-medium">{c.accountStatus === 'active' ? 'Block' : 'Unblock'}</button>
                        <button type="button" onClick={async () => { await api.delete(`/admin/users/${c._id}`); loadTabData('customers'); }} className="px-2 py-1 rounded-lg bg-rose-100 text-rose-700"><Trash2 className="w-3.5 h-3.5" /></button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            </div>
          </div>

          {selectedUserDetail && (
            <div className="dash-card rounded-2xl p-5 space-y-2">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-sm">Customer Profile: {selectedUserDetail.user.fullName}</h3>
                <button type="button" onClick={() => setSelectedUserDetail(null)} className="text-xs text-[#1D63FF] font-semibold">Close</button>
              </div>
              <p className="text-xs text-slate-500">Bookings: {selectedUserDetail.bookings.length} · Tickets: {selectedUserDetail.tickets.length} · Chats: {selectedUserDetail.chats.length}</p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'dealers' && (
        <div className="dash-card rounded-2xl overflow-hidden">
          <div className="dash-rainbow-strip" />
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-indigo-200/70 dark:border-white/10 text-indigo-900 dark:text-blue-100 dash-thead">
              <tr>
                <th className="p-3.5">Business</th>
                <th className="p-3.5">Owner</th>
                <th className="p-3.5">City / License</th>
                <th className="p-3.5">Vehicles / Bookings</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {dealers.length === 0 ? (
                <tr><td colSpan={6} className="p-6 text-center text-slate-500">No dealer applications yet.</td></tr>
              ) : (
                dealers.map((d) => (
                  <tr key={d._id}>
                    <td className="p-3.5 font-bold">{d.businessName}</td>
                    <td className="p-3.5">{d.userId?.fullName} ({d.userId?.email})</td>
                    <td className="p-3.5">{d.city || '—'} · {d.businessLicenseNumber || 'N/A'}</td>
                    <td className="p-3.5">{d.vehicleCount} / {d.bookingCount}</td>
                    <td className="p-3.5"><span className="px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-white/10 text-[#1D63FF] dark:text-sky-300 uppercase text-[10px] font-bold">{d.approvalStatus}</span></td>
                    <td className="p-3.5 flex gap-1.5">
                      <button type="button" onClick={async () => { await api.put(`/admin/dealers/${d._id}/status`, { approvalStatus: 'approved' }); notifyMsg('success', `${d.businessName} approved.`); loadTabData('dealers'); }} className="px-2.5 py-1 rounded-lg bg-emerald-500 text-white font-medium">Approve</button>
                      <button type="button" onClick={async () => { await api.put(`/admin/dealers/${d._id}/status`, { approvalStatus: 'rejected' }); loadTabData('dealers'); }} className="px-2.5 py-1 rounded-lg bg-rose-500 text-white font-medium">Reject</button>
                      <button type="button" onClick={async () => { await api.put(`/admin/dealers/${d._id}/status`, { approvalStatus: 'suspended' }); loadTabData('dealers'); }} className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 font-medium">Suspend</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          </div>
        </div>
      )}

      {activeTab === 'vehicles' && (
        <div className="space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                const fd = new FormData();
                Object.entries(vehicleForm).forEach(([k, v]) => {
                  if (k === 'description') return;
                  fd.append(k, v);
                });
                fd.append('specifications', JSON.stringify({ description: vehicleForm.description || '' }));
                Array.from(vehicleFiles).forEach((file) => fd.append('images', file));
                await api.post('/vehicles', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
                notifyMsg('success', 'Vehicle added to MongoDB.');
                setVehicleForm({
                  dealerId: '',
                  vehicleName: '',
                  brand: '',
                  model: '',
                  year: new Date().getFullYear(),
                  registrationNumber: '',
                  category: 'SUV',
                  fuelType: 'Electric',
                  transmission: 'Automatic',
                  seats: 5,
                  pricePerDay: 3999,
                  location: '',
                  imageUrls: '',
                  description: '',
                });
                setVehicleFiles([]);
                loadTabData('vehicles');
              } catch (err) {
                notifyMsg('error', err.response?.data?.message || 'Failed to add vehicle.');
              }
            }}
            className="dash-card rounded-2xl overflow-hidden"
          >
            <div className="dash-rainbow-strip" />
            <div className="p-5 space-y-3">
              <h3 className="font-bold text-sm flex items-center gap-2 bg-gradient-to-r from-[#1D63FF] via-violet-600 to-pink-500 dark:from-sky-300 dark:to-pink-300 bg-clip-text text-transparent"><Plus className="w-4 h-4 text-[#1D63FF]" /> Add Vehicle &amp; Assign Dealer</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-3 text-xs">
                <select required value={vehicleForm.dealerId} onChange={(e) => setVehicleForm({ ...vehicleForm, dealerId: e.target.value })} className="dash-select rounded-xl px-3 py-2">
                  <option value="">Select Approved Dealer *</option>
                  {dealers.filter((d) => d.approvalStatus === 'approved').map((d) => (
                    <option key={d._id} value={d._id}>{d.businessName}</option>
                  ))}
                </select>
                <input required placeholder="Vehicle Name *" value={vehicleForm.vehicleName} onChange={(e) => setVehicleForm({ ...vehicleForm, vehicleName: e.target.value })} className="dash-input rounded-xl px-3 py-2" />
                <input required placeholder="Brand *" value={vehicleForm.brand} onChange={(e) => setVehicleForm({ ...vehicleForm, brand: e.target.value })} className="dash-input rounded-xl px-3 py-2" />
                <input required placeholder="Model *" value={vehicleForm.model} onChange={(e) => setVehicleForm({ ...vehicleForm, model: e.target.value })} className="dash-input rounded-xl px-3 py-2" />
                <input type="number" min={1990} max={2035} required placeholder="Year" value={vehicleForm.year} onChange={(e) => setVehicleForm({ ...vehicleForm, year: e.target.value })} className="dash-input rounded-xl px-3 py-2" />
                <input required placeholder="Registration No *" value={vehicleForm.registrationNumber} onChange={(e) => setVehicleForm({ ...vehicleForm, registrationNumber: e.target.value })} className="dash-input rounded-xl px-3 py-2" />
                <select value={vehicleForm.category} onChange={(e) => setVehicleForm({ ...vehicleForm, category: e.target.value })} className="dash-select rounded-xl px-3 py-2">
                  {['Sedan', 'SUV', 'Luxury', 'Electric', 'Sports', 'Van', 'Compact'].map((c) => <option key={c}>{c}</option>)}
                </select>
                <select value={vehicleForm.fuelType} onChange={(e) => setVehicleForm({ ...vehicleForm, fuelType: e.target.value })} className="dash-select rounded-xl px-3 py-2">
                  {['Petrol', 'Diesel', 'Electric', 'Hybrid'].map((f) => <option key={f}>{f}</option>)}
                </select>
                <select value={vehicleForm.transmission} onChange={(e) => setVehicleForm({ ...vehicleForm, transmission: e.target.value })} className="dash-select rounded-xl px-3 py-2">
                  {['Automatic', 'Manual'].map((t) => <option key={t}>{t}</option>)}
                </select>
                <input type="number" min={2} max={15} required placeholder="Seats" value={vehicleForm.seats} onChange={(e) => setVehicleForm({ ...vehicleForm, seats: e.target.value })} className="dash-input rounded-xl px-3 py-2" />
                <input type="number" min={1} required placeholder="Price/Day (₹)" value={vehicleForm.pricePerDay} onChange={(e) => setVehicleForm({ ...vehicleForm, pricePerDay: e.target.value })} className="dash-input rounded-xl px-3 py-2" />
                <input required placeholder="Location *" value={vehicleForm.location} onChange={(e) => setVehicleForm({ ...vehicleForm, location: e.target.value })} className="dash-input rounded-xl px-3 py-2" />
                <input placeholder="Image URLs (comma separated)" value={vehicleForm.imageUrls} onChange={(e) => setVehicleForm({ ...vehicleForm, imageUrls: e.target.value })} className="dash-input rounded-xl px-3 py-2 sm:col-span-2" />
                <label className="dash-input rounded-xl px-3 py-2 flex items-center gap-2 cursor-pointer sm:col-span-2">
                  <Upload className="w-3.5 h-3.5 text-[#1D63FF] shrink-0" />
                  <span className="truncate">{vehicleFiles.length ? `${vehicleFiles.length} image(s) selected` : 'Upload Car Images (optional)'}</span>
                  <input type="file" multiple accept="image/*" className="hidden" onChange={(e) => setVehicleFiles(Array.from(e.target.files || []))} />
                </label>
              </div>
              <input placeholder="Short description (optional)" value={vehicleForm.description} onChange={(e) => setVehicleForm({ ...vehicleForm, description: e.target.value })} className="w-full dash-input rounded-xl px-3 py-2 text-xs" />
              <button type="submit" className="px-5 py-2 rounded-xl btn-royal text-xs">Save Vehicle</button>
            </div>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {vehicles.map((v) => (
              <div key={v._id} className="dash-card rounded-2xl overflow-hidden flex flex-col justify-between text-xs">
                <div>
                  <div className="h-36 bg-gradient-to-br from-[#0A2252] via-[#1D63FF] to-[#8B5CF6] relative overflow-hidden">
                    {v.images?.[0] ? (
                      <img src={v.images[0]} alt={v.vehicleName} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center"><CarFront className="w-10 h-10 text-white/70" /></div>
                    )}
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-black/55 backdrop-blur text-white font-semibold text-[10px]">
                      {v.category}
                    </span>
                    <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-amber-300 text-slate-950 font-bold">
                      ₹{v.pricePerDay}/d
                    </span>
                  </div>
                  <div className="p-4 space-y-1.5">
                    <h4 className="font-bold text-sm">{v.vehicleName}</h4>
                    <p className="text-slate-500 dark:text-blue-200">{v.brand} {v.model} ({v.year}) · {v.registrationNumber}</p>
                    <p className="text-slate-500 dark:text-blue-200">{v.fuelType} · {v.transmission} · {v.seats} seats · {v.location}</p>
                    <p className="text-slate-500 dark:text-blue-200">Dealer: {v.dealerId?.businessName || 'N/A'} · Status: <strong className="uppercase">{v.availabilityStatus}</strong></p>
                  </div>
                </div>
                <div className="px-4 pb-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingVehicle({
                        _id: v._id,
                        dealerId: v.dealerId?._id || v.dealerId || '',
                        vehicleName: v.vehicleName || '',
                        brand: v.brand || '',
                        model: v.model || '',
                        year: v.year || new Date().getFullYear(),
                        registrationNumber: v.registrationNumber || '',
                        category: v.category || 'Sedan',
                        fuelType: v.fuelType || 'Petrol',
                        transmission: v.transmission || 'Automatic',
                        seats: v.seats || 5,
                        pricePerDay: v.pricePerDay || 2500,
                        location: v.location || '',
                        availabilityStatus: v.availabilityStatus || 'available',
                        description: v.specifications?.description || '',
                        existingImages: Array.isArray(v.images) ? [...v.images] : [],
                        newImageUrls: '',
                      });
                      setEditVehicleFiles([]);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-blue-500/15 to-indigo-500/15 text-[#1D63FF] dark:text-sky-300 font-semibold flex items-center gap-1 border border-blue-300/40"
                  >
                    <Pencil className="w-3 h-3" /> Edit
                  </button>
                  <button type="button" onClick={async () => { await api.put(`/vehicles/${v._id}`, { availabilityStatus: v.availabilityStatus === 'available' ? 'maintenance' : 'available' }); loadTabData('vehicles'); }} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/20">Toggle Status</button>
                  <button type="button" onClick={async () => { await api.delete(`/vehicles/${v._id}`); loadTabData('vehicles'); }} className="px-3 py-1.5 rounded-lg bg-rose-100 text-rose-700 font-medium">Delete</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'bookings' && (
        <div className="dash-card rounded-2xl overflow-hidden">
          <div className="dash-rainbow-strip" />
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-indigo-200/70 dark:border-white/10 text-indigo-900 dark:text-blue-100 dash-thead">
              <tr>
                <th className="p-3.5">Booking ID</th>
                <th className="p-3.5">Customer</th>
                <th className="p-3.5">Vehicle</th>
                <th className="p-3.5">Dates</th>
                <th className="p-3.5">Total / Payment</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {bookings.length === 0 ? (
                <tr><td colSpan={7} className="p-6 text-center text-slate-500">No bookings recorded yet.</td></tr>
              ) : (
                bookings.map((b) => (
                  <tr key={b._id}>
                    <td className="p-3.5 font-bold text-[#1D63FF]">{b.bookingId}</td>
                    <td className="p-3.5">{b.customerId?.fullName}</td>
                    <td className="p-3.5">{b.vehicleId?.vehicleName}</td>
                    <td className="p-3.5">{new Date(b.pickupDate).toLocaleDateString()} → {new Date(b.returnDate).toLocaleDateString()}</td>
                    <td className="p-3.5">₹{b.totalPrice} ({b.paymentStatus})</td>
                    <td className="p-3.5 uppercase font-semibold">{b.bookingStatus}</td>
                    <td className="p-3.5 flex gap-1">
                      {['confirmed', 'completed', 'cancelled', 'rejected'].map((st) => (
                        <button key={st} type="button" onClick={async () => { await api.put(`/admin/bookings/${b._id}`, { bookingStatus: st }); loadTabData('bookings'); }} className="px-2 py-1 rounded-lg border border-slate-200 dark:border-white/20 capitalize">
                          {st}
                        </button>
                      ))}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          </div>
        </div>
      )}

      {activeTab === 'chatbot' && (
        <div className="space-y-6">
          <div className="dash-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-sm">External LLM Provider Status</h3>
              <p className="text-xs text-slate-500 mt-1">
                Provider: <strong className="text-[#1D63FF]">{chatbotConfig?.aiStatus?.provider || 'gemini'}</strong> · Model: <strong>{chatbotConfig?.aiStatus?.model}</strong>
              </p>
            </div>
            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${chatbotConfig?.aiStatus?.configured ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
              {chatbotConfig?.aiStatus?.configured ? 'API Key Configured' : 'API Key Not Configured in backend/.env'}
            </span>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await api.put('/admin/settings', settingsForm);
              notifyMsg('success', 'AI Chatbot settings saved.');
              loadTabData('chatbot');
            }}
            className="dash-card rounded-2xl p-6 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm">Chatbot Personality &amp; Instructions</h3>
              <label className="flex items-center gap-2 font-medium">
                <input type="checkbox" checked={Boolean(settingsForm.chatbotEnabled)} onChange={(e) => setSettingsForm({ ...settingsForm, chatbotEnabled: e.target.checked })} />
                Chatbot Enabled
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input value={settingsForm.chatbotName || ''} onChange={(e) => setSettingsForm({ ...settingsForm, chatbotName: e.target.value })} placeholder="Chatbot Name" className="dash-input rounded-xl px-3 py-2" />
              <div className="dash-input rounded-xl px-3 py-2 flex items-center justify-between font-semibold text-[#1D63FF] dark:text-sky-300">
                <span>Provider</span>
                <span>Google Gemini</span>
              </div>
              <input value={settingsForm.aiModel || 'gemini-2.5-flash'} onChange={(e) => setSettingsForm({ ...settingsForm, aiModel: e.target.value })} placeholder="Gemini model (e.g. gemini-2.5-flash)" className="dash-input rounded-xl px-3 py-2" />
            </div>

            <div>
              <label className="block mb-1 text-slate-500 font-medium">Welcome Message</label>
              <textarea rows={2} value={settingsForm.welcomeMessage || ''} onChange={(e) => setSettingsForm({ ...settingsForm, welcomeMessage: e.target.value })} className="w-full dash-input rounded-xl px-3 py-2" />
            </div>
            <div>
              <label className="block mb-1 text-slate-500 font-medium">Personality &amp; Tone</label>
              <input value={settingsForm.personality || ''} onChange={(e) => setSettingsForm({ ...settingsForm, personality: e.target.value })} className="w-full dash-input rounded-xl px-3 py-2" />
            </div>
            <div>
              <label className="block mb-1 text-slate-500 font-medium">Custom Instructions</label>
              <textarea rows={3} value={settingsForm.customInstructions || ''} onChange={(e) => setSettingsForm({ ...settingsForm, customInstructions: e.target.value })} className="w-full dash-input rounded-xl px-3 py-2" />
            </div>
            <div>
              <label className="block mb-1 text-slate-500 font-medium">Quick Replies (comma separated)</label>
              <input value={(settingsForm.quickReplies || []).join(', ')} onChange={(e) => setSettingsForm({ ...settingsForm, quickReplies: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })} className="w-full dash-input rounded-xl px-3 py-2" />
            </div>
            <button type="submit" className="px-5 py-2.5 rounded-xl btn-royal">Save Chatbot Configuration</button>
          </form>

          <div className="dash-card rounded-2xl p-5">
            <h3 className="font-bold text-sm mb-3">Unanswered Questions Log</h3>
            {unansweredQuestions.length === 0 ? (
              <p className="text-xs text-slate-500">No unanswered policy questions logged yet.</p>
            ) : (
              <ul className="space-y-2 text-xs">
                {unansweredQuestions.map((u) => (
                  <li key={u._id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/5">
                    <span className="text-[#1D63FF] font-semibold">{u.sessionId}:</span> {u.unansweredQuestions.join(' | ')}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {activeTab === 'live-chat' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 h-[600px]">
          <div className="dash-card rounded-2xl p-4 overflow-y-auto space-y-2">
            <h3 className="font-bold text-sm mb-2">Conversations ({chatSessions.length})</h3>
            {chatSessions.map((s) => (
              <button
                key={s._id}
                type="button"
                onClick={() => handleOpenChatSession(s)}
                className={`w-full text-left p-3 rounded-xl border text-xs transition ${
                  activeChatSession?.sessionId === s.sessionId
                    ? 'bg-blue-50 dark:bg-[#1D63FF]/25 border-[#1D63FF]'
                    : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10'
                }`}
              >
                <div className="flex justify-between">
                  <span className="font-semibold">{s.customerId?.fullName || 'Guest Visitor'}</span>
                  <span className="uppercase text-[10px] text-[#1D63FF] font-bold">{s.status}</span>
                </div>
                <p className="text-slate-500 truncate mt-1">{s.conversationSummary || s.sessionId}</p>
              </button>
            ))}
          </div>

          <div className="lg:col-span-2 dash-card rounded-2xl p-4 flex flex-col">
            {!activeChatSession ? (
              <div className="flex-1 flex items-center justify-center text-xs text-slate-400">
                Select a conversation on the left to inspect transcript or join live.
              </div>
            ) : (
              <>
                <div className="pb-3 border-b border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold">{activeChatSession.sessionId}</p>
                    <p className="text-[11px] text-slate-500">Status: {activeChatSession.status} · Priority: {activeChatSession.priority}</p>
                  </div>
                  <div className="flex gap-2 text-xs">
                    <button type="button" onClick={async () => { const { data } = await api.post(`/chat/sessions/${activeChatSession.sessionId}/join`); setActiveChatSession(data.session); }} className="px-3 py-1.5 rounded-lg btn-royal">Join Live</button>
                    <button type="button" onClick={async () => { const { data } = await api.post(`/chat/sessions/${activeChatSession.sessionId}/close`); setActiveChatSession(data.session); }} className="px-3 py-1.5 rounded-lg bg-rose-100 text-rose-700 font-medium">Close Chat</button>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto py-3 space-y-2.5 text-xs">
                  {activeChatMessages.map((m) => (
                    <div
                      key={m._id}
                      className={`p-3 rounded-2xl max-w-[85%] ${
                        ['admin', 'dealer'].includes(m.senderRole)
                          ? 'ml-auto bg-[#1D63FF] text-white'
                          : 'bg-slate-100 dark:bg-white/10'
                      }`}
                    >
                      <p className="text-[10px] uppercase font-bold opacity-75 mb-1">{m.senderRole}</p>
                      <p className="whitespace-pre-wrap">{m.message}</p>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleJoinAndReply} className="pt-3 border-t border-slate-200 dark:border-white/10 flex gap-2">
                  <input value={agentReplyText} onChange={(e) => setAgentReplyText(e.target.value)} placeholder="Reply to customer as human support agent..." className="flex-1 dash-input rounded-xl px-3 py-2 text-xs" />
                  <button type="submit" className="px-4 py-2 rounded-xl btn-royal text-xs flex items-center gap-1"><Send className="w-3.5 h-3.5" /> Send</button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {activeTab === 'tickets' && (
        <div className="space-y-3">
          {tickets.length === 0 ? (
            <div className="dash-card rounded-2xl p-6 text-center text-xs text-slate-500">No support tickets found.</div>
          ) : (
            tickets.map((t) => (
              <div key={t._id} className="dash-card rounded-2xl p-4 space-y-2 text-xs">
                <div className="flex flex-wrap justify-between gap-2">
                  <div>
                    <span className="text-[#1D63FF] font-bold mr-2">{t.ticketId}</span>
                    <span className="font-bold text-sm">{t.subject}</span>
                  </div>
                  <div className="flex gap-2">
                    <select value={t.status} onChange={async (e) => { await api.put(`/admin/tickets/${t._id}`, { status: e.target.value }); loadTabData('tickets'); }} className="dash-select rounded-lg px-2.5 py-1">
                      {['open', 'in_progress', 'waiting_customer', 'escalated', 'resolved', 'closed'].map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 uppercase font-bold">{t.priority}</span>
                  </div>
                </div>
                <p>{t.description}</p>
                <p className="text-slate-500">Customer: {t.customerId?.fullName || 'Guest'} · Category: {t.category} · Created: {new Date(t.createdAt).toLocaleString()}</p>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'complaints' && (
        <div className="space-y-3">
          {contacts.length === 0 ? (
            <div className="dash-card rounded-2xl p-6 text-center text-xs text-slate-500">No contact inquiries or complaints yet.</div>
          ) : (
            contacts.map((c) => (
              <div key={c._id} className="dash-card rounded-2xl p-4 text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="font-bold text-sm">{c.subject}</span>
                  <select value={c.status} onChange={async (e) => { await api.put(`/admin/contacts/${c._id}`, { status: e.target.value }); loadTabData('complaints'); }} className="dash-select rounded-lg px-2 py-1">
                    <option value="new">new</option>
                    <option value="in_review">in_review</option>
                    <option value="resolved">resolved</option>
                  </select>
                </div>
                <p>{c.message}</p>
                <p className="text-slate-500">From: {c.name} ({c.email})</p>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'faqs' && (
        <div className="space-y-5">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await api.post('/admin/faqs', { ...faqForm, keywords: faqForm.keywords.split(',').map((k) => k.trim()).filter(Boolean) });
              setFaqForm({ question: '', answer: '', category: 'General', keywords: '' });
              loadTabData('faqs');
            }}
            className="dash-card rounded-2xl p-5 space-y-3 text-xs"
          >
            <h3 className="font-bold text-sm">Add FAQ</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input required placeholder="Question" value={faqForm.question} onChange={(e) => setFaqForm({ ...faqForm, question: e.target.value })} className="dash-input rounded-xl px-3 py-2" />
              <input placeholder="Category (e.g. Booking, Policy)" value={faqForm.category} onChange={(e) => setFaqForm({ ...faqForm, category: e.target.value })} className="dash-input rounded-xl px-3 py-2" />
            </div>
            <textarea required rows={2} placeholder="Verified Answer" value={faqForm.answer} onChange={(e) => setFaqForm({ ...faqForm, answer: e.target.value })} className="w-full dash-input rounded-xl px-3 py-2" />
            <input placeholder="Keywords (comma separated)" value={faqForm.keywords} onChange={(e) => setFaqForm({ ...faqForm, keywords: e.target.value })} className="w-full dash-input rounded-xl px-3 py-2" />
            <button type="submit" className="px-4 py-2 rounded-xl btn-royal">Publish FAQ</button>
          </form>

          <div className="space-y-2">
            {faqs.map((f) => (
              <div key={f._id} className="dash-card rounded-2xl p-4 flex justify-between items-start gap-4 text-xs">
                <div>
                  <p className="font-bold text-sm">{f.question}</p>
                  <p className="text-slate-600 dark:text-blue-100 mt-1">{f.answer}</p>
                </div>
                <button type="button" onClick={async () => { await api.delete(`/admin/faqs/${f._id}`); loadTabData('faqs'); }} className="p-2 rounded-lg bg-rose-100 text-rose-700"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'knowledge' && (
        <div className="space-y-5">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const fd = new FormData();
              fd.append('title', kbForm.title);
              fd.append('category', kbForm.category);
              fd.append('content', kbForm.content);
              fd.append('tags', kbForm.tags);
              if (kbFile) fd.append('document', kbFile);
              await api.post('/admin/knowledge', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
              setKbForm({ title: '', category: 'general', content: '', tags: '' });
              setKbFile(null);
              loadTabData('knowledge');
            }}
            className="dash-card rounded-2xl p-5 space-y-3 text-xs"
          >
            <h3 className="font-bold text-sm">Add Policy or Upload Knowledge Document</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input placeholder="Policy Title" value={kbForm.title} onChange={(e) => setKbForm({ ...kbForm, title: e.target.value })} className="dash-input rounded-xl px-3 py-2" />
              <select value={kbForm.category} onChange={(e) => setKbForm({ ...kbForm, category: e.target.value })} className="dash-select rounded-xl px-3 py-2">
                {['rental_requirements', 'licence', 'age', 'deposit', 'fuel', 'insurance', 'cancellation', 'refunds', 'late_returns', 'charges', 'pickup_dropoff', 'emergency', 'general'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <textarea rows={3} placeholder="Verified Policy Content..." value={kbForm.content} onChange={(e) => setKbForm({ ...kbForm, content: e.target.value })} className="w-full dash-input rounded-xl px-3 py-2" />
            <div className="flex flex-wrap gap-3 items-center">
              <input type="file" accept=".txt,.md,.pdf" onChange={(e) => setKbFile(e.target.files?.[0] || null)} className="text-xs" />
              <button type="submit" className="px-4 py-2 rounded-xl btn-royal">Add to Knowledge Base</button>
            </div>
          </form>

          <div className="space-y-2">
            {knowledgeDocs.map((doc) => (
              <div key={doc._id} className="dash-card rounded-2xl p-4 flex justify-between items-start gap-4 text-xs">
                <div>
                  <span className="text-[10px] uppercase text-[#1D63FF] font-bold">{doc.category}</span>
                  <p className="font-bold text-sm">{doc.title}</p>
                  <p className="mt-1 whitespace-pre-wrap">{doc.content}</p>
                </div>
                <button type="button" onClick={async () => { await api.delete(`/admin/knowledge/${doc._id}`); loadTabData('knowledge'); }} className="p-2 rounded-lg bg-rose-100 text-rose-700"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'reviews' && (
        <div className="space-y-3">
          {reviews.length === 0 ? (
            <div className="dash-card rounded-2xl p-6 text-center text-xs text-slate-500">No customer reviews yet.</div>
          ) : (
            reviews.map((r) => (
              <div key={r._id} className="dash-card rounded-2xl p-4 flex justify-between items-center text-xs">
                <div>
                  <p className="font-bold">{r.customerId?.fullName} — {r.rating}/5 ★</p>
                  <p className="mt-1">{r.comment}</p>
                </div>
                <button type="button" onClick={async () => { await api.put(`/admin/reviews/${r._id}`, { isApproved: !r.isApproved }); loadTabData('reviews'); }} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/20 font-medium">
                  {r.isApproved ? 'Hide' : 'Approve'}
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'analytics' && (
        <div className="space-y-6">
          <div className="dash-card rounded-2xl overflow-hidden">
            <div className="dash-rainbow-strip" />
            <div className="p-5 flex flex-wrap gap-2 items-center justify-between">
              <div>
                <h3 className="font-bold text-sm bg-gradient-to-r from-[#1D63FF] via-violet-600 to-emerald-500 dark:from-sky-300 dark:to-emerald-300 bg-clip-text text-transparent">Export Verified Reports</h3>
                <p className="text-xs text-slate-500 dark:text-blue-200">Download live MongoDB datasets as PDF or Excel</p>
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                {['bookings', 'tickets', 'dealers', 'chatbot'].map((type) => (
                  <div key={type} className="flex gap-1">
                    <button type="button" onClick={() => handleExport(type, 'pdf')} className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-blue-500/15 to-indigo-500/15 text-[#1D63FF] dark:text-sky-300 font-semibold flex items-center gap-1 capitalize border border-blue-300/40">
                      <Download className="w-3 h-3" /> {type} PDF
                    </button>
                    <button type="button" onClick={() => handleExport(type, 'xlsx')} className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-emerald-500/15 to-teal-500/15 text-emerald-700 dark:text-emerald-300 font-semibold flex items-center gap-1 capitalize border border-emerald-300/40">
                      <Download className="w-3 h-3" /> {type} XLSX
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {analytics && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="dash-card rounded-2xl p-5 space-y-2">
                <h4 className="font-bold text-sm">Customer Satisfaction (CSAT)</h4>
                <p className="text-2xl font-bold text-[#1D63FF]">{analytics.customerSatisfaction.average} / 5</p>
                <p className="text-slate-500">Based on {analytics.customerSatisfaction.responses} rated sessions</p>
              </div>
              <div className="dash-card rounded-2xl p-5 space-y-2">
                <h4 className="font-bold text-sm">Recent Security Audit Logs</h4>
                <div className="max-h-40 overflow-y-auto space-y-1">
                  {auditLogs.slice(0, 8).map((l) => (
                    <div key={l._id} className="flex justify-between text-[11px]">
                      <span>{l.action} ({l.actorRole})</span>
                      <span className="text-slate-400">{new Date(l.createdAt).toLocaleTimeString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'notifications' && (
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-sm">System Notifications</h3>
            <button type="button" onClick={async () => { await api.patch('/notifications/read-all'); setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true }))); setUnreadCount(0); }} className="text-xs text-[#1D63FF] font-semibold">Mark all read</button>
          </div>
          {notifications.length === 0 ? (
            <div className="dash-card rounded-2xl p-6 text-center text-xs text-slate-500">No notifications yet.</div>
          ) : (
            notifications.map((n) => (
              <div key={n._id} className={`dash-card rounded-2xl p-4 text-xs ${!n.isRead ? 'border-[#1D63FF]' : ''}`}>
                <p className="font-bold">{n.title}</p>
                <p className="mt-1">{n.message}</p>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'profile' && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await api.put('/auth/profile', profileForm);
            await refreshUser();
            notifyMsg('success', 'Admin profile updated.');
          }}
          className="max-w-lg dash-card rounded-2xl overflow-hidden text-xs"
        >
          <div className="dash-rainbow-strip" />
          <div className="p-6 space-y-4">
            <h3 className="font-bold text-base bg-gradient-to-r from-[#1D63FF] via-violet-600 to-pink-500 dark:from-sky-300 dark:to-pink-300 bg-clip-text text-transparent">Admin Profile</h3>
            <input value={profileForm.fullName} onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })} placeholder="Full Name" className="w-full dash-input rounded-xl px-3.5 py-2.5" />
            <input value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} placeholder="Phone" className="w-full dash-input rounded-xl px-3.5 py-2.5" />
            <button type="submit" className="px-5 py-2.5 rounded-xl btn-royal">Update Profile</button>
          </div>
        </form>
      )}

      {activeTab === 'settings' && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await api.put('/admin/settings', settingsForm);
            notifyMsg('success', 'Platform & company contact settings saved.');
          }}
          className="max-w-2xl dash-card rounded-2xl overflow-hidden text-xs"
        >
          <div className="dash-rainbow-strip" />
          <div className="p-6 space-y-3">
            <h3 className="font-bold text-base bg-gradient-to-r from-[#1D63FF] via-violet-600 to-pink-500 dark:from-sky-300 dark:to-pink-300 bg-clip-text text-transparent">Company &amp; Emergency Configuration</h3>
            <input placeholder="Company Name" value={settingsForm.companyName || ''} onChange={(e) => setSettingsForm({ ...settingsForm, companyName: e.target.value })} className="w-full dash-input rounded-xl px-3.5 py-2.5" />
            <input placeholder="Support Email" value={settingsForm.supportEmail || ''} onChange={(e) => setSettingsForm({ ...settingsForm, supportEmail: e.target.value })} className="w-full dash-input rounded-xl px-3.5 py-2.5" />
            <input placeholder="Support Phone" value={settingsForm.supportPhone || ''} onChange={(e) => setSettingsForm({ ...settingsForm, supportPhone: e.target.value })} className="w-full dash-input rounded-xl px-3.5 py-2.5" />
            <input placeholder="Office Address" value={settingsForm.officeAddress || ''} onChange={(e) => setSettingsForm({ ...settingsForm, officeAddress: e.target.value })} className="w-full dash-input rounded-xl px-3.5 py-2.5" />
            <input placeholder="Verified Emergency Roadside Phone" value={settingsForm.emergencyPhone || ''} onChange={(e) => setSettingsForm({ ...settingsForm, emergencyPhone: e.target.value })} className="w-full dash-input rounded-xl px-3.5 py-2.5" />
            <textarea rows={2} placeholder="Emergency Instructions" value={settingsForm.emergencyInstructions || ''} onChange={(e) => setSettingsForm({ ...settingsForm, emergencyInstructions: e.target.value })} className="w-full dash-input rounded-xl px-3.5 py-2.5" />
            <button type="submit" className="px-5 py-2.5 rounded-xl btn-royal">Save Settings</button>
          </div>
        </form>
      )}
      <AnimatePresence>
        {editingVehicle && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#040B1E]/75 backdrop-blur-md p-4"
          >
            <motion.form
              initial={{ scale: 0.94, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.94, y: 12 }}
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingEditVehicle(true);
                try {
                  const fd = new FormData();
                  [
                    'dealerId',
                    'vehicleName',
                    'brand',
                    'model',
                    'year',
                    'registrationNumber',
                    'category',
                    'fuelType',
                    'transmission',
                    'seats',
                    'pricePerDay',
                    'location',
                    'availabilityStatus',
                  ].forEach((field) => {
                    if (editingVehicle[field] !== undefined && editingVehicle[field] !== '') {
                      fd.append(field, editingVehicle[field]);
                    }
                  });
                  fd.append('specifications', JSON.stringify({ description: editingVehicle.description || '' }));
                  fd.append('existingImages', JSON.stringify(editingVehicle.existingImages || []));
                  if (editingVehicle.newImageUrls) fd.append('imageUrls', editingVehicle.newImageUrls);
                  Array.from(editVehicleFiles).forEach((file) => fd.append('images', file));

                  await api.put(`/vehicles/${editingVehicle._id}`, fd, {
                    headers: { 'Content-Type': 'multipart/form-data' },
                  });
                  notifyMsg('success', `Updated ${editingVehicle.vehicleName} successfully.`);
                  setEditingVehicle(null);
                  setEditVehicleFiles([]);
                  loadTabData('vehicles');
                } catch (err) {
                  notifyMsg('error', err.response?.data?.message || 'Failed to update vehicle.');
                } finally {
                  setSavingEditVehicle(false);
                }
              }}
              className="w-full max-w-2xl glass-panel rounded-3xl overflow-hidden shadow-2xl max-h-[90vh] flex flex-col text-xs"
            >
              <div className="dash-rainbow-strip shrink-0" />
              <div className="p-6 overflow-y-auto space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-lg bg-gradient-to-r from-[#1D63FF] via-violet-600 to-pink-500 dark:from-sky-300 dark:to-pink-300 bg-clip-text text-transparent">
                    Edit Vehicle Details
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditingVehicle(null)}
                    className="p-2 rounded-xl bg-slate-100 dark:bg-white/10"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <select required value={editingVehicle.dealerId} onChange={(e) => setEditingVehicle({ ...editingVehicle, dealerId: e.target.value })} className="dash-select rounded-xl px-3 py-2">
                    <option value="">Select Approved Dealer *</option>
                    {dealers.filter((d) => d.approvalStatus === 'approved').map((d) => (
                      <option key={d._id} value={d._id}>{d.businessName}</option>
                    ))}
                  </select>
                  <input required placeholder="Vehicle Name *" value={editingVehicle.vehicleName} onChange={(e) => setEditingVehicle({ ...editingVehicle, vehicleName: e.target.value })} className="dash-input rounded-xl px-3 py-2" />
                  <input required placeholder="Brand *" value={editingVehicle.brand} onChange={(e) => setEditingVehicle({ ...editingVehicle, brand: e.target.value })} className="dash-input rounded-xl px-3 py-2" />
                  <input required placeholder="Model *" value={editingVehicle.model} onChange={(e) => setEditingVehicle({ ...editingVehicle, model: e.target.value })} className="dash-input rounded-xl px-3 py-2" />
                  <input type="number" min={1990} max={2035} required placeholder="Year" value={editingVehicle.year} onChange={(e) => setEditingVehicle({ ...editingVehicle, year: e.target.value })} className="dash-input rounded-xl px-3 py-2" />
                  <input required placeholder="Registration No *" value={editingVehicle.registrationNumber} onChange={(e) => setEditingVehicle({ ...editingVehicle, registrationNumber: e.target.value })} className="dash-input rounded-xl px-3 py-2" />
                  <select value={editingVehicle.category} onChange={(e) => setEditingVehicle({ ...editingVehicle, category: e.target.value })} className="dash-select rounded-xl px-3 py-2">
                    {['Sedan', 'SUV', 'Luxury', 'Electric', 'Sports', 'Van', 'Compact'].map((c) => <option key={c}>{c}</option>)}
                  </select>
                  <select value={editingVehicle.fuelType} onChange={(e) => setEditingVehicle({ ...editingVehicle, fuelType: e.target.value })} className="dash-select rounded-xl px-3 py-2">
                    {['Petrol', 'Diesel', 'Electric', 'Hybrid'].map((f) => <option key={f}>{f}</option>)}
                  </select>
                  <select value={editingVehicle.transmission} onChange={(e) => setEditingVehicle({ ...editingVehicle, transmission: e.target.value })} className="dash-select rounded-xl px-3 py-2">
                    {['Automatic', 'Manual'].map((t) => <option key={t}>{t}</option>)}
                  </select>
                  <input type="number" min={2} max={15} required placeholder="Seats" value={editingVehicle.seats} onChange={(e) => setEditingVehicle({ ...editingVehicle, seats: e.target.value })} className="dash-input rounded-xl px-3 py-2" />
                  <input type="number" min={1} required placeholder="Price/Day (₹)" value={editingVehicle.pricePerDay} onChange={(e) => setEditingVehicle({ ...editingVehicle, pricePerDay: e.target.value })} className="dash-input rounded-xl px-3 py-2" />
                  <input required placeholder="Location *" value={editingVehicle.location} onChange={(e) => setEditingVehicle({ ...editingVehicle, location: e.target.value })} className="dash-input rounded-xl px-3 py-2" />
                  <select value={editingVehicle.availabilityStatus} onChange={(e) => setEditingVehicle({ ...editingVehicle, availabilityStatus: e.target.value })} className="dash-select rounded-xl px-3 py-2">
                    {['available', 'booked', 'maintenance', 'unavailable'].map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>

                <textarea
                  rows={2}
                  placeholder="Vehicle description"
                  value={editingVehicle.description}
                  onChange={(e) => setEditingVehicle({ ...editingVehicle, description: e.target.value })}
                  className="w-full dash-input rounded-xl px-3 py-2"
                />

                {editingVehicle.existingImages?.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="font-semibold text-slate-600 dark:text-blue-200">Current Images (click × to remove)</p>
                    <div className="flex flex-wrap gap-2">
                      {editingVehicle.existingImages.map((imgUrl, idx) => (
                        <div key={`${imgUrl}-${idx}`} className="relative w-24 h-16 rounded-xl overflow-hidden border border-indigo-200/60">
                          <img src={imgUrl} alt={`Vehicle ${idx + 1}`} className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() =>
                              setEditingVehicle((prev) => ({
                                ...prev,
                                existingImages: prev.existingImages.filter((_, i) => i !== idx),
                              }))
                            }
                            className="absolute top-1 right-1 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center text-[10px] font-bold shadow"
                            title="Remove image"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    placeholder="Add Image URLs (comma separated)"
                    value={editingVehicle.newImageUrls}
                    onChange={(e) => setEditingVehicle({ ...editingVehicle, newImageUrls: e.target.value })}
                    className="dash-input rounded-xl px-3 py-2"
                  />
                  <label className="dash-input rounded-xl px-3 py-2 flex items-center gap-2 cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-[#1D63FF] shrink-0" />
                    <span className="truncate">{editVehicleFiles.length ? `${editVehicleFiles.length} file(s) selected` : 'Upload New Images'}</span>
                    <input type="file" multiple accept="image/*" className="hidden" onChange={(e) => setEditVehicleFiles(Array.from(e.target.files || []))} />
                  </label>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setEditingVehicle(null)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/20">
                    Cancel
                  </button>
                  <button type="submit" disabled={savingEditVehicle} className="px-6 py-2 rounded-xl btn-royal disabled:opacity-60">
                    {savingEditVehicle ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </DashboardLayout>
  );
}
