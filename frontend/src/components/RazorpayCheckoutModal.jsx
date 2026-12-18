import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  X,
  ShieldCheck,
  CreditCard,
  AlertTriangle,
  CheckCircle2,
  Download,
  IndianRupee,
  Lock,
} from 'lucide-react';
import { getRazorpayGatewayConfig, launchRazorpayCheckout } from '../services/razorpay';

export default function RazorpayCheckoutModal({ booking, onClose, onPaid }) {
  const [gateway, setGateway] = useState({ loading: true, configured: false });
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [receiptResult, setReceiptResult] = useState(null);

  useEffect(() => {
    if (!booking) return;
    setError('');
    setReceiptResult(null);
    setGateway({ loading: true, configured: false });
    getRazorpayGatewayConfig()
      .then((rzp) => setGateway({ loading: false, configured: Boolean(rzp?.configured) }))
      .catch(() => setGateway({ loading: false, configured: false }));
  }, [booking]);

  if (!booking) return null;

  const handlePayWithRazorpay = async () => {
    setError('');
    setProcessing(true);
    try {
      await launchRazorpayCheckout({
        bookingId: booking._id || booking.bookingId,
        onVerified: (verifyData) => {
          setProcessing(false);
          setReceiptResult(verifyData);
          onPaid?.(verifyData);
        },
        onError: (msg) => {
          setProcessing(false);
          setError(msg);
        },
        onDismiss: () => {
          setProcessing(false);
        },
      });
    } catch (err) {
      setProcessing(false);
      setError(err.response?.data?.message || err.message || 'Could not start Razorpay checkout.');
    }
  };

  return (
    <AnimatePresence>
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
          className="w-full max-w-md glass-panel rounded-3xl overflow-hidden shadow-2xl text-xs"
        >
          <div className="dash-rainbow-strip" />
          <div className="p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#2575FC] via-[#1D63FF] to-[#06B6D4] flex items-center justify-center shadow-lg text-white">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display text-lg font-bold">Razorpay Secure Checkout</h3>
                  <p className="text-[11px] text-slate-500 dark:text-blue-200">UPI · Cards · Netbanking · Wallets</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20"
                aria-label="Close payment modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {receiptResult ? (
              <div className="p-5 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-400/30 space-y-3">
                <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-bold text-sm">
                  <CheckCircle2 className="w-5 h-5" />
                  Payment Verified &amp; Confirmed!
                </div>
                <p className="text-slate-700 dark:text-blue-100">
                  Booking <strong>{receiptResult.booking?.bookingId || booking.bookingId}</strong> is now{' '}
                  <strong className="uppercase">{receiptResult.booking?.bookingStatus || 'confirmed'}</strong>.
                </p>
                <div className="p-3 rounded-xl bg-white/80 dark:bg-white/10 space-y-1 text-[11px]">
                  <p>Transaction ID: <strong>{receiptResult.payment?.transactionId}</strong></p>
                  {receiptResult.payment?.razorpayPaymentId && (
                    <p>Razorpay Payment ID: <strong>{receiptResult.payment.razorpayPaymentId}</strong></p>
                  )}
                  <p>Amount Paid: <strong>₹{receiptResult.payment?.amount ?? booking.totalPrice}</strong></p>
                </div>
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => window.open(`/api/bookings/${booking._id}/receipt`, '_blank')}
                    className="flex-1 py-2.5 rounded-xl btn-royal flex items-center justify-center gap-1.5 font-semibold"
                  >
                    <Download className="w-3.5 h-3.5" /> Receipt PDF
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-white/20 font-medium"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="p-4 rounded-2xl dash-row space-y-1.5">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-[#1D63FF] dark:text-sky-300">{booking.bookingId}</span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-300/90 text-slate-950 font-bold text-[10px]">
                      {booking.days ? `${booking.days} Day(s)` : 'Rental'}
                    </span>
                  </div>
                  <p className="font-semibold text-sm">{booking.vehicleId?.vehicleName || booking.vehicleName || 'Car Rental'}</p>
                  {booking.pickupDate && booking.returnDate && (
                    <p className="text-slate-600 dark:text-blue-200">
                      {new Date(booking.pickupDate).toLocaleDateString()} → {new Date(booking.returnDate).toLocaleDateString()}
                    </p>
                  )}
                  <div className="pt-2 mt-2 border-t border-indigo-200/50 dark:border-white/10 flex items-center justify-between">
                    <span className="font-medium text-slate-600 dark:text-blue-200">Payable Amount (INR)</span>
                    <span className="text-xl font-display font-extrabold text-emerald-600 dark:text-emerald-300 flex items-center">
                      <IndianRupee className="w-4 h-4" />
                      {booking.totalPrice}
                    </span>
                  </div>
                </div>

                {!gateway.loading && !gateway.configured && (
                  <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-400/30 text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
                    <div>
                      <p className="font-bold">Razorpay API Keys Not Configured</p>
                      <p className="mt-0.5 text-[11px]">
                        Add <code className="font-mono">RAZORPAY_KEY_ID</code> and{' '}
                        <code className="font-mono">RAZORPAY_KEY_SECRET</code> in <code className="font-mono">backend/.env</code> to launch live/test Razorpay Checkout.
                      </p>
                    </div>
                  </div>
                )}

                {error && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-400/30 text-rose-700 dark:text-rose-200">
                    {error}
                  </div>
                )}

                <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold">
                  {['UPI / QR', 'Credit & Debit Cards', 'Netbanking', 'Wallets'].map((method) => (
                    <span
                      key={method}
                      className="px-2.5 py-1 rounded-full bg-blue-500/10 text-[#1D63FF] dark:text-sky-300 border border-blue-300/40"
                    >
                      {method}
                    </span>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={processing || gateway.loading}
                  onClick={handlePayWithRazorpay}
                  className="w-full py-3 rounded-full btn-royal text-sm flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <Lock className="w-4 h-4" />
                  {processing ? 'Processing Razorpay...' : `Pay ₹${booking.totalPrice} via Razorpay`}
                </button>

                <p className="text-center text-[10px] text-slate-500 dark:text-blue-200 flex items-center justify-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                  256-bit Encrypted · HMAC Signature Verified on Server
                </p>
              </>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
