import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  User,
  UserPlus,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  Upload,
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  CarFront,
  ShieldCheck,
  Headphones,
  Gift,
  LogIn,
  Sun,
  Moon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { getDashboardPathByRole } from '../routes/ProtectedRoute';
import HeroCarCanvas from '../components/three/HeroCarCanvas';
import AuthTransitionOverlay from '../components/AuthTransitionOverlay';
import api from '../services/api';
import { validateEmailForRegistration } from '../utils/emailValidator';

export default function RegisterPage() {
  const { register, user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [profileImage, setProfileImage] = useState(null);
  const [acceptTerms, setAcceptTerms] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [redirectAnim, setRedirectAnim] = useState({ open: false, subtitle: '' });
  const [emailTouched, setEmailTouched] = useState(false);
  const [providers, setProviders] = useState({ google: { configured: false } });
  const redirectTimerRef = useRef(null);

  const emailCheck = validateEmailForRegistration(email);
  const showEmailError = emailTouched && email.trim().length > 0 && !emailCheck.valid;

  useEffect(() => {
    if (user && !redirectAnim.open) navigate(getDashboardPathByRole(user.role), { replace: true });
  }, [user, navigate, redirectAnim.open]);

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
    setEmailTouched(true);

    if (!fullName.trim() || fullName.trim().length < 2) {
      setError('Full name must be at least 2 characters long.');
      return;
    }

    const emailValidation = validateEmailForRegistration(email);
    if (!emailValidation.valid) {
      setError(emailValidation.message);
      return;
    }

    if (!phone.trim()) {
      setError('Mobile number is required.');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!acceptTerms) {
      setError('You must accept the Terms & Conditions.');
      return;
    }

    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('fullName', fullName.trim());
      fd.append('email', emailValidation.normalizedEmail);
      fd.append('phone', phone.trim());
      fd.append('password', password);
      fd.append('confirmPassword', confirmPassword);
      fd.append('role', 'customer');
      fd.append('acceptTerms', String(acceptTerms));
      if (profileImage) fd.append('profileImage', profileImage);

      const data = await register(fd, { autoLogin: false });
      const subtitle = data.emailVerificationRequired
        ? 'Please verify your email. Redirecting to the Login page...'
        : 'Redirecting to the Login page...';
      setSuccess(data.message || 'Registered successfully! Redirecting to login page...');
      setRedirectAnim({ open: true, subtitle });

      redirectTimerRef.current = setTimeout(() => {
        navigate('/login', {
          replace: true,
          state: {
            registeredEmail: emailValidation.normalizedEmail,
            justRegistered: true,
          },
        });
      }, 2200);
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen hero-dusk-bg text-white flex flex-col justify-between relative overflow-hidden">
      {/* Animated Colourful Aurora Glows */}
      <div className="absolute -top-24 -left-24 w-96 h-96 bg-cyan-400/20 rounded-full blur-3xl animate-aurora-1 pointer-events-none" />
      <div className="absolute top-1/3 left-1/3 w-96 h-96 bg-amber-400/20 rounded-full blur-3xl animate-aurora-2 pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-violet-500/20 rounded-full blur-3xl animate-aurora-1 pointer-events-none" />

      {/* Top Header matching reference screenshot */}
      <header className="relative z-10 bg-[#081C47]/80 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#2575FC] to-[#0E46C7] flex items-center justify-center shadow-md">
              <CarFront className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-display font-bold text-lg leading-none block">Car Rental</span>
              <span className="text-[11px] text-blue-200/80 block mt-0.5">Drive Your Dreams</span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-blue-100">
            <Link to="/" className="hover:text-white transition">Home</Link>
            <a href="/#cars" className="hover:text-white transition">Cars</a>
            <Link to="/login" className="hover:text-white transition">My Bookings</Link>
            <a href="/#about" className="hover:text-white transition">About</a>
            <a href="/#contact" className="hover:text-white transition">Contact</a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button type="button" onClick={toggleTheme} className="p-2 rounded-full bg-white/10 hover:bg-white/20" aria-label="Toggle theme">
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4" />}
            </button>
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white/10 border border-white/25 hover:bg-white/20 text-xs font-medium transition"
            >
              <LogIn className="w-3.5 h-3.5" /> Login
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center flex-1">
        {/* Left Showcase Column */}
        <div className="lg:col-span-7 flex flex-col justify-between space-y-5">
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            className="space-y-3"
          >
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold leading-tight tracking-tight">
              Join Our Car Rental
              <span className="block mt-1">
                Family{' '}
                <span className="relative inline-block italic text-[#4AA3FF]">
                  Today!
                  <span className="absolute left-0 -bottom-1 w-full h-1.5 bg-gradient-to-r from-[#4AA3FF] to-cyan-300 rounded-full" />
                </span>
              </span>
            </h1>
            <p className="text-sm sm:text-base text-blue-100/90 max-w-md leading-relaxed">
              Create your account and enjoy a seamless car rental experience with our{' '}
              <strong className="text-white">AI Customer Support Chatbot!</strong>
            </p>
          </motion.div>

          {/* Feature List + 3D Coupe */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
            <motion.ul
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="sm:col-span-5 space-y-3.5 text-sm font-medium"
            >
              {[
                { icon: CarFront, text: 'Easy Bookings', grad: 'from-sky-400 to-blue-600' },
                { icon: ShieldCheck, text: 'Secure & Reliable', grad: 'from-emerald-400 to-teal-600' },
                { icon: Headphones, text: '24/7 Support', grad: 'from-violet-400 to-indigo-600' },
                { icon: Gift, text: 'Exclusive Offers', grad: 'from-amber-400 to-orange-500' },
              ].map((item) => (
                <li key={item.text} className="flex items-center gap-3">
                  <span className={`w-8 h-8 rounded-full bg-gradient-to-br ${item.grad} flex items-center justify-center shadow-lg shrink-0`}>
                    <item.icon className="w-4 h-4 text-white" />
                  </span>
                  <span>{item.text}</span>
                </li>
              ))}
            </motion.ul>

            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7 }}
              className="sm:col-span-7"
            >
              <HeroCarCanvas className="h-[240px] sm:h-[290px] w-full" />
            </motion.div>
          </div>

          {/* Bottom-Left Tagline matching screenshot */}
          <div className="pt-1">
            <p className="font-display italic text-2xl sm:text-3xl font-bold text-white leading-tight">
              Drive More...
              <span className="block pl-8">
                Worry{' '}
                <span className="relative inline-block text-[#4AA3FF]">
                  Less...
                  <span className="absolute left-0 -bottom-1 w-full h-1 bg-[#4AA3FF] rounded-full" />
                </span>
              </span>
            </p>
          </div>
        </div>

        {/* Right Frosted Translucent Glass Register Card */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="lg:col-span-5 relative pt-8"
        >
          {/* Floating User-Plus Badge */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 z-20">
            <motion.div
              animate={{ y: [0, -4, 0] }}
              transition={{ duration: 3.2, repeat: Infinity }}
              className="w-16 h-16 rounded-full bg-gradient-to-br from-[#3898FF] to-[#0E46C7] shadow-2xl border-2 border-white/80 flex items-center justify-center"
            >
              <UserPlus className="w-7 h-7 text-white" />
            </motion.div>
          </div>

          <div className="glass-login-card rounded-[32px] pt-11 pb-6 px-6 sm:px-7 text-slate-900 dark:text-white">
            <div className="text-center mb-4">
              <h2 className="font-display text-2xl font-extrabold text-[#0B1F4D] dark:text-white">
                Create Customer Account
              </h2>
              <p className="text-xs text-slate-600 dark:text-blue-200 mt-0.5">Get started with Car Rental</p>
            </div>

            {error && (
              <div className="mb-3 p-2.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
            {success && (
              <div className="mb-3 p-2.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{success}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-2.5">
              {/* Full Name */}
              <div className="relative rounded-full bg-white/95 px-4 py-2 flex items-center gap-3 shadow-sm border border-white">
                <User className="w-4 h-4 text-[#0B1F4D] shrink-0" />
                <div className="flex-1">
                  <label className="block text-[10px] font-semibold text-slate-600 leading-none">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full bg-transparent text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none mt-0.5"
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <div
                  className={`relative rounded-full bg-white/95 px-4 py-2 flex items-center gap-3 shadow-sm border ${
                    showEmailError
                      ? 'border-rose-400 ring-2 ring-rose-300/60'
                      : email.trim() && emailCheck.valid
                        ? 'border-emerald-400'
                        : 'border-white'
                  }`}
                >
                  <Mail className="w-4 h-4 text-[#0B1F4D] shrink-0" />
                  <div className="flex-1">
                    <label className="block text-[10px] font-semibold text-slate-600 leading-none">
                      Email Address <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      onBlur={() => setEmailTouched(true)}
                      placeholder="Enter your valid email address"
                      className="w-full bg-transparent text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none mt-0.5"
                    />
                  </div>
                  {email.trim() && emailCheck.valid && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" aria-label="Valid email format" />
                  )}
                  {showEmailError && (
                    <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" aria-label="Invalid email" />
                  )}
                </div>
                {showEmailError && (
                  <p className="text-[11px] text-rose-600 dark:text-rose-300 font-medium px-3 mt-1">
                    {emailCheck.message}
                  </p>
                )}
              </div>

              {/* Mobile */}
              <div className="relative rounded-full bg-white/95 px-4 py-2 flex items-center gap-3 shadow-sm border border-white">
                <Phone className="w-4 h-4 text-[#0B1F4D] shrink-0" />
                <div className="flex-1">
                  <label className="block text-[10px] font-semibold text-slate-600 leading-none">
                    Mobile Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Enter your mobile number"
                    className="w-full bg-transparent text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none mt-0.5"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="relative rounded-full bg-white/95 px-4 py-2 flex items-center gap-3 shadow-sm border border-white">
                <Lock className="w-4 h-4 text-[#0B1F4D] shrink-0" />
                <div className="flex-1">
                  <label className="block text-[10px] font-semibold text-slate-600 leading-none">
                    Password <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a password (min. 8 characters)"
                    className="w-full bg-transparent text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none mt-0.5"
                  />
                </div>
                <button type="button" onClick={() => setShowPassword((s) => !s)} className="text-slate-500 hover:text-[#1D63FF]">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Confirm Password */}
              <div className="relative rounded-full bg-white/95 px-4 py-2 flex items-center gap-3 shadow-sm border border-white">
                <Lock className="w-4 h-4 text-[#0B1F4D] shrink-0" />
                <div className="flex-1">
                  <label className="block text-[10px] font-semibold text-slate-600 leading-none">
                    Confirm Password <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm your password"
                    className="w-full bg-transparent text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none mt-0.5"
                  />
                </div>
                <button type="button" onClick={() => setShowConfirm((s) => !s)} className="text-slate-500 hover:text-[#1D63FF]">
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Optional Profile Image */}
              <label className="flex items-center gap-2.5 px-4 py-2 rounded-full bg-white/75 border border-white cursor-pointer hover:bg-white text-[11px] text-slate-700">
                <Upload className="w-3.5 h-3.5 text-[#1D63FF] shrink-0" />
                <span className="truncate">{profileImage ? profileImage.name : 'Upload Profile Image (optional)'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => setProfileImage(e.target.files?.[0] || null)}
                />
              </label>

              <label className="flex items-center gap-2 text-[11px] text-slate-700 dark:text-blue-100 cursor-pointer px-1 pt-0.5">
                <input
                  type="checkbox"
                  checked={acceptTerms}
                  onChange={(e) => setAcceptTerms(e.target.checked)}
                  className="rounded border-slate-300 text-[#1D63FF]"
                />
                <span>
                  I agree to the{' '}
                  <Link to="/legal/terms" className="text-[#1D63FF] dark:text-sky-300 font-semibold hover:underline">
                    Terms &amp; Conditions
                  </Link>{' '}
                  and{' '}
                  <Link to="/legal/privacy" className="text-[#1D63FF] dark:text-sky-300 font-semibold hover:underline">
                    Privacy Policy
                  </Link>
                </span>
              </label>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-full btn-royal text-sm flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                {loading ? (
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" /> Register Now <ChevronRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {providers.google?.configured && (
              <div className="mt-3">
                <div className="flex items-center gap-3 my-2 text-xs text-slate-600 font-bold">
                  <span className="flex-1 h-px bg-slate-300/60" />
                  <span>OR</span>
                  <span className="flex-1 h-px bg-slate-300/60" />
                </div>
                <div id="google-signin-button" className="flex justify-center" />
              </div>
            )}

            <p className="text-center text-xs text-slate-700 dark:text-blue-100 mt-4">
              Already have an account?{' '}
              <Link to="/login" className="text-[#1D63FF] dark:text-sky-300 font-bold hover:underline">
                Login Here
              </Link>
            </p>
          </div>
        </motion.div>
      </main>

      <AnimatePresence>
        {redirectAnim.open && (
          <AuthTransitionOverlay
            open={redirectAnim.open}
            variant="register"
            badgeText="Customer Account Created"
            title="Registered Successfully!"
            subtitle={redirectAnim.subtitle}
            durationMs={2200}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
