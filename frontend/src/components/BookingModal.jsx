import React, { useState } from 'react';
import { X, Calendar, MapPin, CheckCircle2, AlertCircle, CreditCard } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import RazorpayCheckoutModal from './RazorpayCheckoutModal';

export default function BookingModal({ vehicle, onClose, onBooked }) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const today = new Date().toISOString().slice(0, 10);
  const tomorrow = new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10);

  const [pickupLocation, setPickupLocation] = useState(vehicle?.location || '');
  const [dropLocation, setDropLocation] = useState(vehicle?.location || '');
  const [pickupDate, setPickupDate] = useState(today);
  const [returnDate, setReturnDate] = useState(tomorrow);
  const [licenseReference, setLicenseReference] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [createdBooking, setCreatedBooking] = useState(null);
  const [openRazorpay, setOpenRazorpay] = useState(false);

  if (!vehicle) return null;

  const days = Math.max(
    1,
    Math.ceil((new Date(returnDate) - new Date(pickupDate)) / (1000 * 60 * 60 * 24)) || 1
  );
  const estimatedTotal = days * (vehicle.pricePerDay || 0);

  const handleBook = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    if (user.role !== 'customer') {
      setError('Only customer accounts can submit vehicle bookings.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/bookings', {
        vehicleId: vehicle._id || vehicle.id,
        pickupLocation,
        dropLocation,
        pickupDate,
        returnDate,
        licenseReference,
      });
      setCreatedBooking(data.booking);
      onBooked?.(data.booking);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not complete booking.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg bg-white text-slate-900 rounded-3xl p-6 shadow-2xl relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 p-2 rounded-xl hover:bg-slate-100"
          aria-label="Close modal"
        >
          <X className="w-4 h-4" />
        </button>

        <h3 className="font-display text-xl font-bold">{vehicle.vehicleName}</h3>
        <p className="text-xs text-[#1D63FF] font-semibold mb-4">
          {vehicle.brand} {vehicle.model} · ₹{vehicle.pricePerDay}/day · {vehicle.location}
        </p>

        {createdBooking ? (
          <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-3">
            <div className="flex items-center gap-2 text-emerald-700 font-semibold">
              <CheckCircle2 className="w-5 h-5" />
              Booking Submitted: {createdBooking.bookingId}
            </div>
            <p className="text-xs text-slate-600">
              Total: <strong>₹{createdBooking.totalPrice}</strong> for {createdBooking.days} day(s). Status:{' '}
              <span className="uppercase text-[#1D63FF] font-semibold">{createdBooking.bookingStatus}</span>
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              {createdBooking.paymentStatus !== 'paid' && (
                <button
                  type="button"
                  onClick={() => setOpenRazorpay(true)}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-semibold text-xs flex items-center justify-center gap-1.5 shadow"
                >
                  <CreditCard className="w-3.5 h-3.5" /> Pay Now (Razorpay)
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate('/dashboard/customer');
                }}
                className="flex-1 py-2.5 px-3 rounded-xl btn-royal text-xs"
              >
                Manage in Dashboard
              </button>
              <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 text-xs">
                Close
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleBook} className="space-y-3.5">
            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Pickup Location</label>
                <div className="relative">
                  <MapPin className="w-3.5 h-3.5 text-[#1D63FF] absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    value={pickupLocation}
                    onChange={(e) => setPickupLocation(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Drop-off Location</label>
                <div className="relative">
                  <MapPin className="w-3.5 h-3.5 text-[#1D63FF] absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    value={dropLocation}
                    onChange={(e) => setDropLocation(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Pickup Date</label>
                <div className="relative">
                  <Calendar className="w-3.5 h-3.5 text-[#1D63FF] absolute left-3 top-3" />
                  <input
                    type="date"
                    required
                    min={today}
                    value={pickupDate}
                    onChange={(e) => setPickupDate(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Return Date</label>
                <div className="relative">
                  <Calendar className="w-3.5 h-3.5 text-[#1D63FF] absolute left-3 top-3" />
                  <input
                    type="date"
                    required
                    min={pickupDate}
                    value={returnDate}
                    onChange={(e) => setReturnDate(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Driver License Reference (optional)</label>
              <input
                type="text"
                value={licenseReference}
                onChange={(e) => setLicenseReference(e.target.value)}
                placeholder="Last 4 digits or reference"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
              />
            </div>

            <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700">Estimated ({days} day{days > 1 ? 's' : ''})</span>
              <span className="text-base font-bold text-[#1D63FF]">₹{estimatedTotal}</span>
            </div>

            <button type="submit" disabled={loading} className="w-full py-2.5 rounded-xl btn-royal text-sm disabled:opacity-60">
              {user ? (loading ? 'Confirming...' : 'Confirm Booking Request') : 'Sign In to Book'}
            </button>
          </form>
        )}
      </div>
      {openRazorpay && createdBooking && (
        <RazorpayCheckoutModal
          booking={{ ...createdBooking, vehicleName: vehicle.vehicleName }}
          onClose={() => setOpenRazorpay(false)}
          onPaid={(verifyData) => {
            if (verifyData?.booking) setCreatedBooking(verifyData.booking);
          }}
        />
      )}
    </div>
  );
}
