import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CarFront,
  ShieldCheck,
  Zap,
  Headphones,
  CheckCircle2,
  MapPin,
  Fuel,
  Users,
  Settings2,
  ChevronDown,
  Star,
  Building2,
  Send,
  ArrowRight,
  ChevronRight,
  MessageSquare,
  Smile,
  Sparkles,
  Bot,
  Mic,
  AlertCircle,
  Mail,
  Phone,
  Clock,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import HeroCarCanvas from '../components/three/HeroCarCanvas';
import BookingModal from '../components/BookingModal';
import api from '../services/api';

export default function HomePage({ onOpenChat }) {
  const [stats, setStats] = useState({ vehicles: 0, customers: 0, approvedDealers: 0, bookings: 0, chatSessions: 0 });
  const [vehicles, setVehicles] = useState([]);
  const [faqs, setFaqs] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loadingData, setLoadingData] = useState(true);

  const [carSearch, setCarSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [fuelFilter, setFuelFilter] = useState('');
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [bookingVehicle, setBookingVehicle] = useState(null);
  const [openFaq, setOpenFaq] = useState(null);

  const [contactForm, setContactForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [contactStatus, setContactStatus] = useState({ loading: false, error: '', success: '' });

  const fetchVehicles = async (search = '', category = '', fuelType = '') => {
    try {
      const params = {};
      if (search) params.search = search;
      if (category) params.category = category;
      if (fuelType) params.fuelType = fuelType;
      const { data } = await api.get('/vehicles', { params });
      setVehicles(data.vehicles || []);
    } catch (_) {
      setVehicles([]);
    }
  };

  useEffect(() => {
    async function loadHomepageData() {
      setLoadingData(true);
      try {
        const [statsRes, vehiclesRes, faqsRes, reviewsRes, settingsRes] = await Promise.allSettled([
          api.get('/public/stats'),
          api.get('/vehicles', { params: { limit: 6 } }),
          api.get('/public/faqs'),
          api.get('/public/reviews'),
          api.get('/public/settings'),
        ]);
        if (statsRes.status === 'fulfilled') setStats(statsRes.value.data.stats || {});
        if (vehiclesRes.status === 'fulfilled') setVehicles(vehiclesRes.value.data.vehicles || []);
        if (faqsRes.status === 'fulfilled') setFaqs(faqsRes.value.data.faqs || []);
        if (reviewsRes.status === 'fulfilled') setReviews(reviewsRes.value.data.reviews || []);
        if (settingsRes.status === 'fulfilled') setSettings(settingsRes.value.data.settings || null);
      } finally {
        setLoadingData(false);
      }
    }
    loadHomepageData();
  }, []);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    fetchVehicles(carSearch, categoryFilter, fuelFilter);
  };

  const handleResetFilters = () => {
    setCarSearch('');
    setCategoryFilter('');
    setFuelFilter('');
    fetchVehicles('', '', '');
  };

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    setContactStatus({ loading: true, error: '', success: '' });
    try {
      const { data } = await api.post('/public/contact', contactForm);
      setContactStatus({ loading: false, error: '', success: data.message });
      setContactForm({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (err) {
      setContactStatus({
        loading: false,
        error: err.response?.data?.message || 'Failed to send inquiry.',
        success: '',
      });
    }
  };

  const heroFeatures = [
    {
      icon: CarFront,
      title: 'Curated Luxury Fleet',
      desc: 'From agile sedans to electric flagship SUVs',
      gradient: 'from-sky-400 to-blue-600',
    },
    {
      icon: ShieldCheck,
      title: 'Verified Bookings',
      desc: 'Encrypted checkout, receipts & transparent policies',
      gradient: 'from-emerald-400 to-teal-600',
    },
    {
      icon: Headphones,
      title: '24/7 AI & Live Desk',
      desc: 'Instant Gemini AI answers with human takeover',
      gradient: 'from-violet-400 to-indigo-600',
    },
    {
      icon: MapPin,
      title: 'Multi-City Coverage',
      desc: 'Seamless pickup & drop-off across approved dealers',
      gradient: 'from-amber-400 to-orange-500',
    },
  ];

  const aiFeatureCards = [
    {
      icon: Bot,
      title: '12 Live Backend AI Tools',
      desc: 'Search cars, verify dates, create or modify bookings, and inspect payment status in real time.',
      badge: 'from-blue-500 to-cyan-400',
    },
    {
      icon: ShieldCheck,
      title: 'Verified Knowledge Base RAG',
      desc: 'Answers rental, insurance, and cancellation policies directly from verified admin documents.',
      badge: 'from-emerald-500 to-teal-400',
    },
    {
      icon: AlertCircle,
      title: 'Emergency Roadside Protocol',
      desc: 'Detects urgent breakdowns or accidents immediately and dispatches high-priority support tickets.',
      badge: 'from-rose-500 to-orange-400',
    },
    {
      icon: Mic,
      title: 'Voice & Multilingual Support',
      desc: 'Speak naturally with voice input, audio playback, multi-language support, and live agent handoff.',
      badge: 'from-violet-500 to-fuchsia-400',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FC] dark:bg-[#050C1F] text-slate-900 dark:text-white overflow-x-hidden">
      <Navbar onOpenChat={onOpenChat} companyName={settings?.companyName || 'Car Rental'} />

      {/* 1. EXECUTIVE HERO & 3D CONCIERGE SHOWROOM */}
      <section id="hero" className="relative hero-dusk-bg text-white pt-10 pb-16 overflow-hidden">
        <div className="absolute inset-0 bg-grid-luxury opacity-60 pointer-events-none" />
        <div className="absolute -top-24 -left-24 w-[28rem] h-[28rem] bg-cyan-400/20 rounded-full blur-3xl animate-aurora-1 pointer-events-none" />
        <div className="absolute top-12 right-1/4 w-[26rem] h-[26rem] bg-violet-500/20 rounded-full blur-3xl animate-aurora-2 pointer-events-none" />
        <div className="absolute -bottom-24 right-0 w-[26rem] h-[26rem] bg-emerald-400/15 rounded-full blur-3xl animate-aurora-1 pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Left Editorial Copy */}
            <motion.div
              initial={{ opacity: 0, x: -24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.65 }}
              className="lg:col-span-6 space-y-6 py-2"
            >
              <motion.div
                animate={{ y: [0, -3, 0] }}
                transition={{ duration: 3.6, repeat: Infinity }}
                className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/[0.08] backdrop-blur-xl border border-white/20 text-xs font-semibold text-cyan-100 shadow-lg"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Powered by Google Gemini AI Concierge</span>
              </motion.div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.7rem] font-extrabold leading-[1.06] tracking-tight">
                Luxury Mobility,
                <span className="block mt-1.5">
                  <span className="relative inline-block italic bg-gradient-to-r from-sky-300 via-cyan-200 to-amber-200 bg-clip-text text-transparent">
                    Always Within Reach.
                    <motion.span
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 0.85, delay: 0.2 }}
                      className="origin-left absolute left-0 -bottom-1.5 w-full h-1.5 bg-gradient-to-r from-[#38BDF8] via-[#8B5CF6] to-[#F59E0B] rounded-full"
                    />
                  </span>
                </span>
              </h1>

              <p className="text-sm sm:text-base text-blue-100/85 max-w-xl leading-relaxed">
                Reserve verified vehicles in seconds, verify real-time availability, or talk with our{' '}
                <strong className="text-white">24/7 Gemini AI Customer Support Concierge</strong> for instant booking,
                policy answers, and live roadside care.
              </p>

              <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium">
                {[
                  { label: 'Instant Fleet Match', color: 'text-emerald-300' },
                  { label: 'Transparent Pricing', color: 'text-sky-300' },
                  { label: '24/7 Live Escalation', color: 'text-amber-300' },
                ].map((pill) => (
                  <span
                    key={pill.label}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.07] border border-white/15 text-blue-100"
                  >
                    <CheckCircle2 className={`w-3.5 h-3.5 ${pill.color}`} />
                    {pill.label}
                  </span>
                ))}
              </div>

              <div className="pt-1 flex flex-wrap items-center gap-3.5">
                <motion.button
                  whileHover={{ scale: 1.03, y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={onOpenChat}
                  className="px-7 py-3.5 rounded-full bg-gradient-to-r from-[#2575FC] via-[#1D63FF] to-[#06B6D4] text-white font-semibold shadow-2xl shadow-blue-500/35 text-sm inline-flex items-center gap-2 border border-white/20"
                >
                  <MessageSquare className="w-4 h-4" />
                  Launch AI Concierge
                  <ChevronRight className="w-4 h-4" />
                </motion.button>
                <motion.a
                  whileHover={{ scale: 1.03, y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  href="#cars"
                  className="px-6 py-3.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/25 backdrop-blur-md text-sm font-medium transition inline-flex items-center gap-2"
                >
                  Explore Live Fleet <ArrowRight className="w-4 h-4 text-sky-300" />
                </motion.a>
              </div>

              {/* Executive Live Stats Strip */}
              <div className="grid grid-cols-3 gap-3 pt-3 max-w-md border-t border-white/15">
                {[
                  { label: 'Live Fleet', value: loadingData ? '—' : stats.vehicles },
                  { label: 'Verified Dealers', value: loadingData ? '—' : stats.approvedDealers },
                  { label: 'Happy Drivers', value: loadingData ? '—' : stats.customers },
                ].map((metric) => (
                  <div key={metric.label} className="pt-1">
                    <p className="font-display text-2xl font-bold text-white leading-none">{metric.value}</p>
                    <p className="text-[11px] text-blue-200/75 mt-1">{metric.label}</p>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Right Interactive 3D Showroom Frame */}
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7 }}
              className="lg:col-span-6 relative"
            >
              <div className="glass-hero-card animated-border rounded-[28px] p-3 sm:p-4 relative overflow-hidden">
                <div className="flex items-center justify-between px-2 pb-2 text-[11px] text-blue-100/80 border-b border-white/10">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-sky-200">
                    <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
                    360° Interactive Showroom
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-[10px] uppercase tracking-wider font-semibold text-amber-200">
                    Drag to Inspect
                  </span>
                </div>

                <div className="relative">
                  <div className="absolute inset-6 rounded-full bg-gradient-to-tr from-sky-500/25 via-violet-500/20 to-amber-400/20 blur-2xl pointer-events-none" />
                  <HeroCarCanvas className="h-[290px] sm:h-[360px] lg:h-[390px] w-full relative z-10" />
                </div>

                {/* Floating Concierge Prompt Bar */}
                <button
                  type="button"
                  onClick={onOpenChat}
                  className="w-full mt-2 px-4 py-3 rounded-2xl bg-[#06112E]/85 hover:bg-[#08173D] border border-white/15 flex items-center justify-between gap-3 text-left transition group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 via-violet-500 to-cyan-400 flex items-center justify-center shrink-0 shadow">
                      <Bot className="w-4 h-4 text-white" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-sky-300 uppercase tracking-wider">Ask Gemini AI Assistant</p>
                      <p className="text-xs text-blue-100/90 truncate">&ldquo;Show available electric or luxury SUVs near me&rdquo;</p>
                    </div>
                  </div>
                  <span className="px-3 py-1.5 rounded-full btn-royal text-[11px] shrink-0 group-hover:translate-x-0.5 transition">
                    Ask AI →
                  </span>
                </button>
              </div>
            </motion.div>
          </div>

          {/* 4 Executive Value Pillars */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-10">
            {heroFeatures.map((card, idx) => (
              <motion.div
                key={card.title}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * idx, duration: 0.45 }}
                whileHover={{ y: -6 }}
                className="glass-hero-card animated-border rounded-2xl p-5 flex items-start gap-3.5"
              >
                <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${card.gradient} flex items-center justify-center shrink-0 shadow-lg`}>
                  <card.icon className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-sm text-white">{card.title}</h3>
                  <p className="text-[11px] text-blue-100/80 mt-1 leading-relaxed">{card.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. SEAMLESS CONCIERGE FLOW ("HOW IT WORKS") */}
      <section id="how-it-works" className="py-16 premium-section-bg border-b border-slate-200/80 dark:border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center max-w-2xl mx-auto mb-12 space-y-2"
          >
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/10 text-[#1D63FF] dark:text-sky-300 text-[11px] font-bold uppercase tracking-[0.16em]">
              Concierge Experience
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold bg-gradient-to-r from-[#0B1F4D] via-[#1D63FF] to-violet-600 dark:from-white dark:via-sky-300 dark:to-cyan-300 bg-clip-text text-transparent">
              From Question to Keys in Minutes
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-blue-200/80">
              Guided by real-time Gemini AI intelligence and verified dealer availability.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                num: '01',
                icon: CarFront,
                title: 'Ask or Browse Live Fleet',
                desc: 'Filter cars by category, fuel type, and city—or ask the AI Concierge in plain language.',
                grad: 'from-blue-600 to-cyan-500',
              },
              {
                num: '02',
                icon: Zap,
                title: 'Instant Verification & Help',
                desc: 'Check live rental dates, verified policies, and pricing transparency without waiting.',
                grad: 'from-violet-600 to-fuchsia-500',
              },
              {
                num: '03',
                icon: Smile,
                title: 'Book & Drive Confidently',
                desc: 'Confirm online, download instant PDF receipts, and count on 24/7 roadside support.',
                grad: 'from-emerald-500 to-teal-500',
              },
            ].map((step, i) => (
              <motion.div
                key={step.num}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                whileHover={{ y: -6 }}
                className="glass-card rounded-3xl overflow-hidden relative group"
              >
                <div className="dash-rainbow-strip" />
                <div className="p-6 space-y-4 relative">
                  <span className="absolute top-3 right-5 font-display text-5xl font-extrabold text-slate-200/80 dark:text-white/[0.06] select-none pointer-events-none">
                    {step.num}
                  </span>
                  <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${step.grad} flex items-center justify-center shadow-lg`}>
                    <step.icon className="w-6 h-6 text-white" />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="font-display font-bold text-lg">{step.title}</h3>
                    <p className="text-xs text-slate-600 dark:text-blue-200/80 leading-relaxed">{step.desc}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. CURATED LIVE FLEET GALLERY */}
      <section id="cars" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-[#1D63FF] dark:text-sky-300">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Live Fleet Inventory
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold">Explore Available Vehicles</h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-blue-200/75">
              Real-time vehicles synced directly from approved dealership fleets.
            </p>
          </div>

          <form onSubmit={handleFilterSubmit} className="flex flex-wrap items-center gap-2 glass-card p-2.5 rounded-2xl">
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100/90 dark:bg-white/10 border border-slate-200/80 dark:border-white/15">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#1D63FF] dark:text-sky-300 shrink-0" />
              <input
                type="text"
                value={carSearch}
                onChange={(e) => setCarSearch(e.target.value)}
                placeholder="Brand, model, city..."
                className="bg-transparent text-xs focus:outline-none w-36 sm:w-44"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-100/90 dark:bg-[#0D2354] border border-slate-200/80 dark:border-white/15 text-xs focus:outline-none"
            >
              <option value="">All Categories</option>
              {['Sedan', 'SUV', 'Luxury', 'Electric', 'Sports', 'Van', 'Compact'].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select
              value={fuelFilter}
              onChange={(e) => setFuelFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-100/90 dark:bg-[#0D2354] border border-slate-200/80 dark:border-white/15 text-xs focus:outline-none"
            >
              <option value="">All Fuel Types</option>
              {['Petrol', 'Diesel', 'Electric', 'Hybrid'].map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
            {(carSearch || categoryFilter || fuelFilter) && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-3 py-2 rounded-xl text-xs text-slate-600 dark:text-blue-200 hover:bg-slate-200/60 dark:hover:bg-white/10 transition"
              >
                Reset
              </button>
            )}
            <button type="submit" className="px-5 py-2 rounded-xl btn-royal text-xs">
              Filter Fleet
            </button>
          </form>
        </div>

        {loadingData ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="glass-card rounded-3xl h-80 animate-pulse" />
            ))}
          </div>
        ) : vehicles.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="glass-card animated-border rounded-3xl p-12 text-center space-y-4"
          >
            <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-blue-600 via-violet-500 to-cyan-400 flex items-center justify-center shadow-xl">
              <CarFront className="w-8 h-8 text-white" />
            </div>
            <h3 className="font-display font-bold text-xl">No Vehicles Match Right Now</h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-blue-200/80 max-w-md mx-auto">
              Approved dealers and administrators can list live vehicles from their portals. Once added, they appear
              immediately here and inside Gemini AI search.
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-3">
              <button type="button" onClick={handleResetFilters} className="px-6 py-2.5 rounded-full btn-royal text-xs">
                Reset Filters
              </button>
              <button type="button" onClick={onOpenChat} className="px-6 py-2.5 rounded-full glass-card text-xs font-semibold">
                Ask AI Support
              </button>
            </div>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {vehicles.map((v, idx) => (
              <motion.div
                key={v._id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.05 }}
                whileHover={{ y: -8 }}
                className="glass-card animated-border rounded-3xl overflow-hidden flex flex-col justify-between group"
              >
                <div>
                  <div className="h-48 bg-gradient-to-br from-[#07163A] via-[#1D4ED8] to-[#06B6D4] relative overflow-hidden">
                    {v.images?.[0] ? (
                      <img
                        src={v.images[0]}
                        alt={v.vehicleName}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <CarFront className="w-16 h-16 text-white/75" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#050C1F]/65 via-transparent to-transparent pointer-events-none" />
                    <span className="absolute top-3.5 left-3.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-black/55 backdrop-blur-md border border-white/15 text-white">
                      {v.category}
                    </span>
                    <span className="absolute top-3.5 right-3.5 px-3.5 py-1 rounded-full text-xs font-extrabold bg-gradient-to-r from-amber-300 via-amber-400 to-orange-400 text-slate-950 shadow-lg">
                      ₹{v.pricePerDay}/day
                    </span>
                  </div>

                  <div className="p-5 space-y-4">
                    <div>
                      <h3 className="font-display font-bold text-lg leading-snug">{v.vehicleName}</h3>
                      <p className="text-xs text-slate-500 dark:text-blue-200/75 mt-0.5">
                        {v.brand} {v.model} · {v.year}
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs text-slate-700 dark:text-blue-100">
                      <span className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.07]">
                        <Fuel className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> {v.fuelType}
                      </span>
                      <span className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.07]">
                        <Settings2 className="w-3.5 h-3.5 text-violet-500 shrink-0" /> {v.transmission}
                      </span>
                      <span className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.07]">
                        <Users className="w-3.5 h-3.5 text-sky-500 shrink-0" /> {v.seats} Seats
                      </span>
                      <span className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.07] truncate">
                        <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" /> <span className="truncate">{v.location}</span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-1 flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSelectedVehicle(v)}
                    className="flex-1 py-2.5 rounded-xl border border-slate-300/80 dark:border-white/20 text-xs font-semibold hover:border-[#1D63FF] hover:text-[#1D63FF] dark:hover:text-sky-300 transition"
                  >
                    Specifications
                  </button>
                  <button type="button" onClick={() => setBookingVehicle(v)} className="flex-1 py-2.5 rounded-xl btn-royal text-xs">
                    Reserve Now
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* 4. INTELLIGENT PLATFORM & BENTO TELEMETRY */}
      <section id="about" className="py-20 hero-dusk-bg text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-grid-luxury opacity-50 pointer-events-none" />
        <div className="absolute -top-24 right-1/4 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 left-1/4 w-96 h-96 bg-violet-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center relative z-10">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="lg:col-span-5 space-y-5"
          >
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-[11px] font-bold uppercase tracking-[0.16em] text-sky-300">
              Platform Intelligence
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold leading-tight">
              Built Around Real-Time{' '}
              <span className="bg-gradient-to-r from-sky-300 via-cyan-200 to-amber-200 bg-clip-text text-transparent">
                Gemini AI Support
              </span>
            </h2>
            <p className="text-sm text-blue-100/85 leading-relaxed">
              Connected directly to live MongoDB inventory and verified policy records, our concierge checks real
              availability, manages bookings, verifies driver details, and escalates emergencies without guesswork.
            </p>

            <div className="grid grid-cols-2 gap-3.5 pt-2">
              {[
                { label: 'Available Cars', value: stats.vehicles, grad: 'from-sky-300 to-cyan-300' },
                { label: 'Verified Customers', value: stats.customers, grad: 'from-emerald-300 to-teal-300' },
                { label: 'Approved Dealers', value: stats.approvedDealers, grad: 'from-violet-300 to-pink-300' },
                { label: 'AI Chat Sessions', value: stats.chatSessions, grad: 'from-amber-300 to-orange-300' },
              ].map((s) => (
                <motion.div
                  key={s.label}
                  whileHover={{ y: -4 }}
                  className="glass-hero-card rounded-2xl p-4"
                >
                  <p className={`text-3xl font-display font-extrabold bg-gradient-to-r ${s.grad} bg-clip-text text-transparent`}>
                    {loadingData ? '—' : s.value}
                  </p>
                  <p className="text-[11px] text-blue-100/75 mt-1 font-medium">{s.label}</p>
                </motion.div>
              ))}
            </div>
          </motion.div>

          <div id="ai-features" className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {aiFeatureCards.map((item, idx) => (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.08 }}
                  whileHover={{ y: -5 }}
                  className="glass-hero-card animated-border rounded-2xl p-5 space-y-2.5"
                >
                  <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${item.badge} flex items-center justify-center shadow-lg`}>
                    <item.icon className="w-5 h-5 text-white" />
                  </div>
                  <h3 className="font-display font-bold text-sm text-white">{item.title}</h3>
                  <p className="text-xs text-blue-100/80 leading-relaxed">{item.desc}</p>
                </motion.div>
              ))}
            </div>

            <div className="glass-hero-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 border border-cyan-400/30">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center shadow">
                  <Sparkles className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="font-display font-bold text-sm text-white">Experience the Gemini AI Concierge Live</p>
                  <p className="text-[11px] text-blue-100/75">Instant answers for bookings, policies, and fleet availability.</p>
                </div>
              </div>
              <button type="button" onClick={onOpenChat} className="px-5 py-2.5 rounded-full btn-royal text-xs">
                Open Live Chat →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 5. DRIVER TESTIMONIALS & INTERACTIVE FAQ ACCORDION */}
      <section id="faqs" className="py-20 premium-section-bg border-b border-slate-200/80 dark:border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
              Verified Reviews
            </span>
            <h2 className="font-display text-3xl font-extrabold mt-1 mb-6">Trusted by Drivers</h2>
            {reviews.length === 0 ? (
              <div className="glass-card rounded-3xl p-7 text-xs sm:text-sm text-slate-500 dark:text-blue-200/80">
                No verified customer reviews published yet. Verified reviews appear here once customers complete bookings.
              </div>
            ) : (
              <div className="space-y-4">
                {reviews.slice(0, 4).map((rev) => (
                  <motion.div
                    whileHover={{ y: -3 }}
                    key={rev._id}
                    className="glass-card rounded-2xl p-5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1 text-amber-400">
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <Star key={idx} className="w-4 h-4 fill-amber-400" />
                        ))}
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 text-[10px] font-bold uppercase">
                        Verified Trip
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm leading-relaxed text-slate-700 dark:text-blue-50">
                      &ldquo;{rev.comment}&rdquo;
                    </p>
                    <p className="text-[11px] font-medium text-slate-500 dark:text-blue-200/75">
                      {rev.customerId?.fullName || 'Verified Customer'} · {rev.vehicleId?.vehicleName || 'Rental'}
                    </p>
                  </motion.div>
                ))}
              </div>
            )}
          </div>

          <div>
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-violet-600 dark:text-violet-400">
              Help Center
            </span>
            <h2 className="font-display text-3xl font-extrabold mt-1 mb-6">Frequently Asked Questions</h2>
            {faqs.length === 0 ? (
              <div className="glass-card rounded-3xl p-7 text-xs sm:text-sm text-slate-500 dark:text-blue-200/80">
                No FAQs published yet. Administrators can manage FAQs in Admin Dashboard → FAQ Management.
              </div>
            ) : (
              <div className="space-y-3">
                {faqs.map((f, idx) => {
                  const isOpen = openFaq === f._id;
                  return (
                    <div key={f._id} className="glass-card rounded-2xl overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : f._id)}
                        className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 text-xs sm:text-sm font-semibold"
                      >
                        <span className="flex items-center gap-3">
                          <span className="w-6 h-6 rounded-lg bg-gradient-to-br from-blue-500/15 to-violet-500/15 text-[#1D63FF] dark:text-sky-300 text-[11px] font-bold flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <span>{f.question}</span>
                        </span>
                        <ChevronDown className={`w-4 h-4 text-[#1D63FF] shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
                      </button>
                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden"
                          >
                            <div className="px-5 pb-4 text-xs sm:text-sm text-slate-600 dark:text-blue-100/85 border-t border-slate-200/60 dark:border-white/10 pt-3">
                              {f.answer}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 6. DEALER PARTNER SHOWCASE & CONCIERGE CONTACT STUDIO */}
      <section id="become-dealer" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full space-y-14">
        <motion.div
          whileHover={{ scale: 1.003 }}
          className="hero-dusk-bg animated-border text-white rounded-[32px] p-8 sm:p-12 flex flex-col lg:flex-row items-center justify-between gap-8 shadow-2xl relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-grid-luxury opacity-45 pointer-events-none" />
          <div className="space-y-3.5 max-w-2xl relative z-10">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-400/15 border border-amber-300/30 text-xs font-semibold text-amber-200 uppercase tracking-wider">
              <Building2 className="w-4 h-4 text-amber-300" /> Partner Network
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold">Partner With Our Dealership Network</h2>
            <p className="text-sm text-blue-100/90 leading-relaxed">
              Publish your fleet, approve bookings in real time, export earnings PDFs, and let our Gemini AI Concierge
              answer customer questions around the clock.
            </p>
            <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-medium text-blue-100">
              {['Fleet Availability Control', 'Automated AI Lead Support', 'Real-Time Earnings PDF'].map((tag) => (
                <span key={tag} className="px-3 py-1 rounded-full bg-white/10 border border-white/15">
                  ✓ {tag}
                </span>
              ))}
            </div>
          </div>
          <a href="#contact" className="px-7 py-3.5 rounded-full btn-royal text-sm font-semibold shrink-0 relative z-10 shadow-xl">
            Contact Partnership Desk →
          </a>
        </motion.div>

        <div id="contact" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-5 glass-card rounded-3xl overflow-hidden flex flex-col justify-between">
            <div className="dash-rainbow-strip" />
            <div className="p-7 space-y-6 flex-1 flex flex-col justify-between">
              <div className="space-y-2">
                <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#1D63FF] dark:text-sky-300">
                  Concierge Desk
                </span>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold">Get in Touch</h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-blue-200/80 leading-relaxed">
                  Have a bespoke fleet request, partnership question, or booking inquiry? Reach our support desk directly.
                </p>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-slate-100/85 dark:bg-white/[0.06] flex items-center gap-3">
                  <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-white shrink-0">
                    <Mail className="w-4 h-4" />
                  </span>
                  <div>
                    <p className="text-[10px] uppercase font-bold text-slate-500 dark:text-blue-200/70">Support Email</p>
                    <p className="font-semibold">{settings?.supportEmail || 'Configure in Admin > Settings'}</p>
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-100/85 dark:bg-white/[0.06] flex items-center gap-3">
                  <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center text-white shrink-0">
                    <Phone className="w-4 h-4" />
                  </span>
                  <div>
                    <p className="text-[10px] uppercase font-bold text-slate-500 dark:text-blue-200/70">Phone Desk</p>
                    <p className="font-semibold">{settings?.supportPhone || 'Configure in Admin > Settings'}</p>
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-100/85 dark:bg-white/[0.06] flex items-center gap-3">
                  <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-pink-500 flex items-center justify-center text-white shrink-0">
                    <Clock className="w-4 h-4" />
                  </span>
                  <div>
                    <p className="text-[10px] uppercase font-bold text-slate-500 dark:text-blue-200/70">AI Response</p>
                    <p className="font-semibold">24/7 Instant Gemini Concierge</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 glass-card animated-border rounded-3xl overflow-hidden">
            <div className="dash-rainbow-strip" />
            <div className="p-7 sm:p-8">
              <div className="mb-6">
                <span className="text-xs font-bold uppercase tracking-[0.16em] bg-gradient-to-r from-blue-600 to-violet-600 dark:from-sky-300 dark:to-violet-300 bg-clip-text text-transparent">
                  Direct Inquiry
                </span>
                <h3 className="font-display text-2xl font-bold mt-1">Send Us a Message</h3>
              </div>

              {contactStatus.error && (
                <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  {contactStatus.error}
                </div>
              )}
              {contactStatus.success && (
                <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs">
                  {contactStatus.success}
                </div>
              )}

              <form onSubmit={handleContactSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    type="text"
                    required
                    placeholder="Your Name"
                    value={contactForm.name}
                    onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                    className="px-4 py-3 rounded-xl bg-slate-100/80 dark:bg-white/5 border border-slate-200 dark:border-white/15 text-sm focus:outline-none focus:border-[#1D63FF]"
                  />
                  <input
                    type="email"
                    required
                    placeholder="Email Address"
                    value={contactForm.email}
                    onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                    className="px-4 py-3 rounded-xl bg-slate-100/80 dark:bg-white/5 border border-slate-200 dark:border-white/15 text-sm focus:outline-none focus:border-[#1D63FF]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    type="tel"
                    placeholder="Phone (optional)"
                    value={contactForm.phone}
                    onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                    className="px-4 py-3 rounded-xl bg-slate-100/80 dark:bg-white/5 border border-slate-200 dark:border-white/15 text-sm focus:outline-none focus:border-[#1D63FF]"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Subject"
                    value={contactForm.subject}
                    onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
                    className="px-4 py-3 rounded-xl bg-slate-100/80 dark:bg-white/5 border border-slate-200 dark:border-white/15 text-sm focus:outline-none focus:border-[#1D63FF]"
                  />
                </div>
                <textarea
                  rows={4}
                  required
                  placeholder="How can our support team assist you?"
                  value={contactForm.message}
                  onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl bg-slate-100/80 dark:bg-white/5 border border-slate-200 dark:border-white/15 text-sm focus:outline-none focus:border-[#1D63FF]"
                />
                <button type="submit" disabled={contactStatus.loading} className="px-7 py-3.5 rounded-full btn-royal text-sm inline-flex items-center gap-2">
                  <Send className="w-4 h-4" /> {contactStatus.loading ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      <Footer settings={settings} onOpenChat={onOpenChat} />

      <AnimatePresence>
        {selectedVehicle && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#040B1E]/75 backdrop-blur-md p-4"
          >
            <motion.div
              initial={{ scale: 0.94, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.94, y: 12 }}
              className="max-w-lg w-full glass-panel rounded-3xl overflow-hidden shadow-2xl"
            >
              <div className="dash-rainbow-strip" />
              <div className="p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#1D63FF] dark:text-sky-300">
                      {selectedVehicle.category}
                    </span>
                    <h3 className="font-display text-2xl font-bold">{selectedVehicle.vehicleName}</h3>
                    <p className="text-xs text-slate-500 dark:text-blue-200/80">
                      {selectedVehicle.brand} {selectedVehicle.model} · {selectedVehicle.year}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedVehicle(null)}
                    className="p-2 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 transition"
                    aria-label="Close modal"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {selectedVehicle.images?.[0] && (
                  <img src={selectedVehicle.images[0]} alt={selectedVehicle.vehicleName} className="w-full h-52 object-cover rounded-2xl" />
                )}

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="p-3 rounded-xl bg-slate-100/90 dark:bg-white/10"><strong>Category:</strong> {selectedVehicle.category}</div>
                  <div className="p-3 rounded-xl bg-slate-100/90 dark:bg-white/10"><strong>Fuel:</strong> {selectedVehicle.fuelType}</div>
                  <div className="p-3 rounded-xl bg-slate-100/90 dark:bg-white/10"><strong>Transmission:</strong> {selectedVehicle.transmission}</div>
                  <div className="p-3 rounded-xl bg-slate-100/90 dark:bg-white/10"><strong>Seats:</strong> {selectedVehicle.seats}</div>
                  <div className="p-3 rounded-xl bg-slate-100/90 dark:bg-white/10"><strong>Location:</strong> {selectedVehicle.location}</div>
                  <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-500/20 text-[#1D63FF] dark:text-sky-300 font-bold">
                    ₹{selectedVehicle.pricePerDay}/day
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setBookingVehicle(selectedVehicle);
                    setSelectedVehicle(null);
                  }}
                  className="w-full py-3 rounded-full btn-royal text-sm"
                >
                  Reserve This Vehicle
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {bookingVehicle && <BookingModal vehicle={bookingVehicle} onClose={() => setBookingVehicle(null)} />}
    </div>
  );
}
