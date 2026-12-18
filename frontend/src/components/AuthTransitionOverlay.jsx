import React from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, ShieldCheck, Sparkles, ArrowRight } from 'lucide-react';

const CONFETTI_ORBS = [
  { color: 'from-cyan-400 to-blue-500', x: -130, y: -90, delay: 0.05, size: 'w-3.5 h-3.5' },
  { color: 'from-pink-400 to-rose-500', x: 140, y: -85, delay: 0.1, size: 'w-3 h-3' },
  { color: 'from-amber-300 to-orange-500', x: -150, y: 40, delay: 0.12, size: 'w-2.5 h-2.5' },
  { color: 'from-emerald-400 to-teal-500', x: 145, y: 55, delay: 0.08, size: 'w-3.5 h-3.5' },
  { color: 'from-violet-400 to-fuchsia-500', x: -75, y: -135, delay: 0.15, size: 'w-3 h-3' },
  { color: 'from-sky-300 to-indigo-500', x: 85, y: -130, delay: 0.18, size: 'w-2.5 h-2.5' },
  { color: 'from-yellow-300 to-pink-500', x: -95, y: 110, delay: 0.14, size: 'w-3 h-3' },
  { color: 'from-teal-300 to-cyan-500', x: 100, y: 115, delay: 0.2, size: 'w-2.5 h-2.5' },
];

export default function AuthTransitionOverlay({
  open,
  variant = 'login',
  title,
  subtitle,
  badgeText,
  durationMs = 2000,
}) {
  if (!open) return null;

  const isRegister = variant === 'register';
  const Icon = isRegister ? CheckCircle2 : ShieldCheck;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#050f2c]/80 backdrop-blur-xl overflow-hidden"
    >
      {/* Colourful Multi-Corner Aurora Glows */}
      <motion.div
        animate={{ scale: [1, 1.15, 1], opacity: [0.45, 0.75, 0.45] }}
        transition={{ duration: 3, repeat: Infinity }}
        className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-gradient-to-br from-blue-500/45 to-cyan-400/40 blur-3xl pointer-events-none"
      />
      <motion.div
        animate={{ scale: [1, 1.2, 1], opacity: [0.45, 0.7, 0.45] }}
        transition={{ duration: 3.4, repeat: Infinity }}
        className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-gradient-to-bl from-pink-500/45 via-fuchsia-500/35 to-amber-400/35 blur-3xl pointer-events-none"
      />
      <motion.div
        animate={{ scale: [1, 1.18, 1], opacity: [0.45, 0.75, 0.45] }}
        transition={{ duration: 3.2, repeat: Infinity }}
        className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-gradient-to-tr from-violet-500/45 to-indigo-400/40 blur-3xl pointer-events-none"
      />
      <motion.div
        animate={{ scale: [1, 1.15, 1], opacity: [0.45, 0.75, 0.45] }}
        transition={{ duration: 2.8, repeat: Infinity }}
        className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-gradient-to-tl from-emerald-400/45 to-cyan-400/40 blur-3xl pointer-events-none"
      />

      {/* Bursting Colourful Confetti Orbs */}
      <div className="relative flex items-center justify-center">
        {CONFETTI_ORBS.map((orb, idx) => (
          <motion.span
            key={idx}
            initial={{ x: 0, y: 0, scale: 0, opacity: 0 }}
            animate={{
              x: [0, orb.x * 0.75, orb.x],
              y: [0, orb.y * 0.75, orb.y + 12],
              scale: [0, 1.25, 0.9],
              opacity: [0, 1, 0.85],
            }}
            transition={{
              duration: 1.4,
              delay: orb.delay,
              repeat: Infinity,
              repeatType: 'reverse',
            }}
            className={`absolute rounded-full bg-gradient-to-br ${orb.color} ${orb.size} shadow-lg pointer-events-none`}
          />
        ))}

        {/* Main Animated Rainbow Glass Card */}
        <motion.div
          initial={{ scale: 0.82, y: 24, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 240, damping: 20 }}
          className="relative w-full max-w-md rounded-3xl overflow-hidden animated-border bg-gradient-to-br from-[#0b1f54]/95 via-[#1a1c5c]/95 to-[#0c2d5e]/95 text-white shadow-2xl border border-white/25"
        >
          <div className="dash-rainbow-strip" />

          <div className="p-8 text-center space-y-5 relative">
            {/* Spinning Rainbow Halo + Icon */}
            <div className="relative mx-auto w-24 h-24 flex items-center justify-center">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-0 rounded-full bg-gradient-to-tr from-cyan-400 via-fuchsia-500 via-amber-400 to-emerald-400 p-[3px] shadow-xl"
              >
                <div className="w-full h-full rounded-full bg-[#0d1f54]" />
              </motion.div>

              <motion.div
                initial={{ scale: 0, rotate: -30 }}
                animate={{ scale: [0, 1.15, 1], rotate: 0 }}
                transition={{ duration: 0.55, ease: 'easeOut' }}
                className={`relative z-10 w-16 h-16 rounded-full flex items-center justify-center shadow-2xl bg-gradient-to-br ${
                  isRegister
                    ? 'from-emerald-400 via-cyan-500 to-blue-600'
                    : 'from-blue-500 via-violet-500 to-pink-500'
                }`}
              >
                <Icon className="w-9 h-9 text-white" />
              </motion.div>
            </div>

            {badgeText && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-gradient-to-r from-cyan-500/25 via-fuchsia-500/25 to-amber-500/25 border border-white/25 text-cyan-200"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>{badgeText}</span>
              </motion.div>
            )}

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="space-y-2"
            >
              <h3 className="font-display text-2xl sm:text-3xl font-extrabold bg-gradient-to-r from-cyan-300 via-pink-300 to-amber-300 bg-clip-text text-transparent">
                {title}
              </h3>
              <p className="text-xs sm:text-sm text-blue-100/90 flex items-center justify-center gap-1.5">
                <span>{subtitle}</span>
                <motion.span
                  animate={{ x: [0, 5, 0] }}
                  transition={{ duration: 0.9, repeat: Infinity }}
                >
                  <ArrowRight className="w-4 h-4 text-emerald-300" />
                </motion.span>
              </p>
            </motion.div>

            {/* Colourful Animated Progress Bar */}
            <div className="space-y-2 pt-1">
              <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden border border-white/15">
                <motion.div
                  initial={{ width: '0%' }}
                  animate={{ width: '100%' }}
                  transition={{ duration: durationMs / 1000, ease: 'easeInOut' }}
                  className="h-full rounded-full bg-gradient-to-r from-blue-500 via-cyan-400 via-emerald-400 via-amber-400 to-pink-500"
                />
              </div>
              <div className="flex items-center justify-center gap-1.5 pt-1">
                {['bg-cyan-400', 'bg-emerald-400', 'bg-amber-400', 'bg-pink-400', 'bg-violet-400'].map((dot, i) => (
                  <motion.span
                    key={dot}
                    animate={{ y: [0, -5, 0], opacity: [0.5, 1, 0.5] }}
                    transition={{ duration: 0.8, delay: i * 0.1, repeat: Infinity }}
                    className={`w-2 h-2 rounded-full ${dot}`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="dash-rainbow-strip" />
        </motion.div>
      </div>
    </motion.div>
  );
}
