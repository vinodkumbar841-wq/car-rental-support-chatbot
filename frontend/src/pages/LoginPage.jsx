import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Eye,
  EyeOff,
  Lock,
  User,
  LogIn,
  ShieldCheck,
  Headphones,
  CarFront,
  AlertCircle,
  CheckCircle2,
  Sun,
  Moon,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { getDashboardPathByRole } from '../routes/ProtectedRoute';
import HeroCarCanvas from '../components/three/HeroCarCanvas';
import RobotMascot from '../components/RobotMascot';
import AuthTransitionOverlay from '../components/AuthTransitionOverlay';
import api from '../services/api';

export default function LoginPage({ onOpenChat }) {
  const { login, user } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState(location.state?.registeredEmail || '');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(
    location.state?.justRegistered ? 'Registered successfully! Please sign in to access your dashboard.' : ''
  );
  const [accessAnim, setAccessAnim] = useState({ open: false, role: 'customer' });
  const [providers, setProviders] = useState({ google: { configured: false } });
  const skipAutoRedirectRef = useRef(false);
  const redirectTimerRef = useRef(null);

  useEffect(() => {
    if (user && !skipAutoRedirectRef.current) {
      navigate(getDashboardPathByRole(user.role), { replace: true });
    }
  }, [user, navigate]);

  useEffect(() => () => {
    if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current);
  }, []);

  useEffect(() => {
    api.get('/auth/providers').then(({ data }) => {
      if (data?.providers) setProviders(data.providers);
    }).catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }
    setLoading(true);
    skipAutoRedirectRef.current = true;
    try {
      const data = await login({ email: email.trim(), password, rememberMe });
      setSuccess('Access Granted! Redirecting to your dashboard...');
      setAccessAnim({ open: true, role: data.user.role });
      redirectTimerRef.current = setTimeout(() => {
        navigate(getDashboardPathByRole(data.user.role), { replace: true });
      }, 2100);
    } catch (err) {
      skipAutoRedirectRef.current = false;
      setError(err.response?.data?.message || 'Unable to sign in. Check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen hero-dusk-bg text-white flex flex-col justify-between relative overflow-hidden">
      {/* Animated Colourful Aurora Orbs */}
      <div className="absolute -top-28 -left-24 w-96 h-96 bg-sky-400/25 rounded-full blur-3xl animate-aurora-1 pointer-events-none" />
      <div className="absolute top-1/3 left-1/3 w-80 h-80 bg-amber-400/20 rounded-full blur-3xl animate-aurora-2 pointer-events-none" />
      <div className="absolute -bottom-24 right-1/4 w-96 h-96 bg-violet-500/20 rounded-full blur-3xl animate-aurora-1 pointer-events-none" />

      {/* Top Header matching reference screenshot */}
      <header className="relative z-10 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-2 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#2575FC] to-[#0E46C7] flex items-center justify-center shadow-lg">
            <CarFront className="w-5 h-5 text-white" />
          </div>
          <div className="border-l border-white/25 pl-3">
            <span className="font-display font-bold text-lg leading-none block">Car Rental</span>
            <span className="text-[11px] text-blue-100/85 block mt-0.5">Drive Your Dreams</span>
          </div>
        </Link>

        {/* Light / Dark Segmented Pill Toggle */}
        <div className="flex items-center p-1 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-xs">
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full transition font-medium ${
              theme === 'light' ? 'btn-royal text-white' : 'text-blue-100 hover:text-white'
            }`}
          >
            <Sun className="w-3.5 h-3.5" /> Light
          </button>
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full transition font-medium ${
              theme === 'dark' ? 'btn-royal text-white' : 'text-blue-100 hover:text-white'
            }`}
          >
            <Moon className="w-3.5 h-3.5" /> Dark
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Showcase Column */}
        <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            className="space-y-3"
          >
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight">
              Welcome{' '}
              <span className="relative inline-block italic text-[#4AA3FF]">
                Back!
                <span className="absolute left-0 -bottom-1 w-full h-1.5 bg-gradient-to-r from-[#4AA3FF] to-cyan-300 rounded-full" />
              </span>
            </h1>
            <p className="text-sm sm:text-base text-blue-100/90 max-w-lg leading-relaxed">
              Sign in to get instant support, book cars, and chat with our{' '}
              <strong className="text-white">Customer Support Chatbot</strong>
            </p>
          </motion.div>

          {/* Interactive 3D Blue Coupe */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7 }}
          >
            <HeroCarCanvas className="h-[250px] sm:h-[310px] w-full" />
          </motion.div>

          {/* Cute Robot Need Help Bubble matching bottom-left of screenshot */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="flex items-center gap-3 pt-1"
          >
            <motion.div animate={{ y: [0, -5, 0] }} transition={{ duration: 3, repeat: Infinity }}>
              <RobotMascot size={54} />
            </motion.div>
            <button
              type="button"
              onClick={onOpenChat}
              className="flex items-center gap-4 px-5 py-2.5 rounded-full bg-white/90 hover:bg-white text-slate-800 shadow-xl transition group text-left"
            >
              <div>
                <p className="text-xs font-bold text-slate-900">Need help?</p>
                <p className="text-[11px] text-slate-500">Chat with our Customer Support Chatbot!</p>
              </div>
              <span className="w-8 h-8 rounded-full btn-royal flex items-center justify-center group-hover:translate-x-0.5 transition">
                <ArrowRight className="w-4 h-4" />
              </span>
            </button>
          </motion.div>
        </div>

        {/* Right Frosted Translucent Glass Login Card matching screenshot */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="lg:col-span-5 relative pt-8"
        >
          {/* Overlapping Floating Robot Emblem */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 z-20">
            <motion.div
              animate={{ y: [0, -4, 0] }}
              transition={{ duration: 3.2, repeat: Infinity }}
              className="p-1.5 rounded-full bg-gradient-to-br from-[#3898FF] to-[#0E46C7] shadow-2xl border-2 border-white/80"
            >
              <RobotMascot size={62} />
            </motion.div>
          </div>

          <div className="glass-login-card rounded-[32px] pt-12 pb-7 px-6 sm:px-8 text-slate-900 dark:text-white">
            <div className="text-center mb-6">
              <h2 className="font-display text-3xl font-extrabold text-[#0B1F4D] dark:text-white">Login</h2>
              <p className="text-xs text-slate-600 dark:text-blue-200 mt-1">Access your account</p>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
            {success && (
              <div className="mb-4 p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{success}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="relative">
                <User className="w-4 h-4 text-[#0B1F4D] absolute left-4 top-3.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address"
                  className="w-full pl-11 pr-4 py-3 rounded-full bg-white/95 text-slate-900 placeholder:text-slate-500 text-sm shadow-sm border border-white focus:outline-none focus:ring-2 focus:ring-[#1D63FF]"
                />
              </div>

              <div className="relative">
                <Lock className="w-4 h-4 text-[#0B1F4D] absolute left-4 top-3.5" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full pl-11 pr-11 py-3 rounded-full bg-white/95 text-slate-900 placeholder:text-slate-500 text-sm shadow-sm border border-white focus:outline-none focus:ring-2 focus:ring-[#1D63FF]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-4 top-3.5 text-slate-500 hover:text-[#1D63FF]"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              <div className="flex items-center justify-between text-xs px-1">
                <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-blue-100 font-medium">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-slate-300 text-[#1D63FF]"
                  />
                  Remember Me
                </label>
                <Link to="/forgot-password" className="text-[#1D63FF] dark:text-sky-300 font-semibold hover:underline">
                  Forgot Password?
                </Link>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-full btn-royal text-sm flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {loading ? (
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <LogIn className="w-4 h-4" /> Login
                  </>
                )}
              </button>
            </form>

            {providers.google?.configured && (
              <div className="mt-4">
                <div className="flex items-center gap-3 my-3 text-xs text-slate-500">
                  <span className="flex-1 h-px bg-slate-300/60" />
                  <span>or</span>
                  <span className="flex-1 h-px bg-slate-300/60" />
                </div>
                <div id="google-signin-button" className="flex justify-center" />
              </div>
            )}

            <p className="text-center text-xs text-slate-700 dark:text-blue-100 mt-5">
              Don&apos;t have an account?{' '}
              <Link to="/register" className="text-[#1D63FF] dark:text-sky-300 font-bold hover:underline">
                Register Now
              </Link>
            </p>
            <p className="text-center mt-2">
              <Link to="/" className="text-[11px] text-slate-500 dark:text-blue-200/70 hover:underline">
                ← Back to Homepage
              </Link>
            </p>
          </div>
        </motion.div>
      </main>

      {/* Bottom Trust Strip matching screenshot */}
      <footer className="relative z-10 border-t border-white/15 bg-[#061538]/80 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 py-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="flex items-center justify-center gap-3">
            <ShieldCheck className="w-6 h-6 text-sky-300 shrink-0" />
            <div>
              <p className="font-bold text-white">Secure &amp; Safe</p>
              <p className="text-[11px] text-blue-200/80">Your data is protected</p>
            </div>
          </div>
          <div className="flex items-center justify-center gap-3 sm:border-x border-white/15">
            <Headphones className="w-6 h-6 text-emerald-300 shrink-0" />
            <div>
              <p className="font-bold text-white">24/7 Support</p>
              <p className="text-[11px] text-blue-200/80">Always here to help</p>
            </div>
          </div>
          <div className="flex items-center justify-center gap-3">
            <CarFront className="w-6 h-6 text-amber-300 shrink-0" />
            <div>
              <p className="font-bold text-white">Verified Fleet</p>
              <p className="text-[11px] text-blue-200/80">Drive with confidence</p>
            </div>
          </div>
        </div>
      </footer>

      <AnimatePresence>
        {accessAnim.open && (
          <AuthTransitionOverlay
            open={accessAnim.open}
            variant="login"
            badgeText={`${accessAnim.role} Portal`}
            title="Access Granted!"
            subtitle="Redirecting to your Dashboard..."
            durationMs={2100}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
