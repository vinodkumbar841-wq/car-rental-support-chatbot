import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CarFront, Mail, MapPin, Phone, Send } from 'lucide-react';
import api from '../services/api';

export default function Footer({ settings, onOpenChat }) {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subStatus, setSubStatus] = useState({ type: '', text: '' });
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubmitting(true);
    setSubStatus({ type: '', text: '' });
    try {
      const { data } = await api.post('/public/newsletter', { email: newsletterEmail });
      setSubStatus({ type: 'success', text: data.message });
      setNewsletterEmail('');
    } catch (err) {
      setSubStatus({ type: 'error', text: err.response?.data?.message || 'Subscription failed.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="relative bg-gradient-to-b from-[#060E24] via-[#050B1D] to-[#030714] text-blue-100 pt-16 pb-8 border-t border-white/10 overflow-hidden">
      <div className="dash-rainbow-strip h-[2px] absolute top-0 inset-x-0" />
      <div className="absolute -top-24 left-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 right-1/4 w-96 h-96 bg-violet-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 pb-12 border-b border-white/10">
          <div className="lg:col-span-1 space-y-3.5">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#38BDF8] via-[#1D63FF] to-[#8B5CF6] flex items-center justify-center shadow-lg">
                <CarFront className="w-5 h-5 text-white" />
              </div>
              <div>
                <span className="font-display font-bold text-lg text-white block leading-none">
                  {settings?.companyName || 'Car Rental'}
                </span>
                <span className="text-[10px] text-sky-300/80 uppercase tracking-[0.14em] font-semibold">
                  Gemini AI Concierge
                </span>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-blue-200/75">
              {settings?.companyDescription ||
                'Intelligent car rental platform powered by real-time 24/7 Gemini AI customer support.'}
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-3">Quick Links</h4>
            <ul className="space-y-2 text-xs text-blue-200/80">
              <li><a href="/#hero" className="hover:text-white">Home</a></li>
              <li><a href="/#about" className="hover:text-white">About Us</a></li>
              <li><a href="/#cars" className="hover:text-white">Available Cars</a></li>
              <li><a href="/#how-it-works" className="hover:text-white">How It Works</a></li>
              <li><a href="/#contact" className="hover:text-white">Contact Us</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-3">Customer Support</h4>
            <ul className="space-y-2 text-xs text-blue-200/80">
              <li><button type="button" onClick={onOpenChat} className="hover:text-white">AI Chatbot</button></li>
              <li><a href="/#ai-features" className="hover:text-white">Help Center</a></li>
              <li><a href="/#faqs" className="hover:text-white">FAQs</a></li>
              <li><Link to="/dashboard/customer" className="hover:text-white">Track Booking</Link></li>
              <li><Link to="/dashboard/customer" className="hover:text-white">Support Tickets</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-3">Dealer</h4>
            <ul className="space-y-2 text-xs text-blue-200/80">
              <li><a href="/#become-dealer" className="hover:text-white">Partner Network</a></li>
              <li><Link to="/login" className="hover:text-white">Dealer Login</Link></li>
              <li><a href="/#contact" className="hover:text-white">Dealer Partnership Inquiry</a></li>
              <li><Link to="/dashboard/dealer" className="hover:text-white">Dealer Support</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-white">Contact Information</h4>
            <ul className="space-y-2 text-xs text-blue-200/80">
              <li className="flex items-start gap-2">
                <Mail className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
                <span>{settings?.supportEmail || 'Configure in Admin > Settings'}</span>
              </li>
              <li className="flex items-start gap-2">
                <Phone className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
                <span>{settings?.supportPhone || 'Configure in Admin > Settings'}</span>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
                <span>{settings?.officeAddress || 'Configure in Admin > Settings'}</span>
              </li>
            </ul>

            <form onSubmit={handleSubscribe} className="space-y-1.5 pt-1">
              <label className="block text-xs font-medium text-white">Newsletter</label>
              <div className="flex gap-1.5">
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Your email"
                  className="w-full px-3 py-1.5 rounded-lg bg-white/10 border border-white/20 text-xs text-white placeholder:text-blue-200/60 focus:outline-none"
                />
                <button type="submit" disabled={submitting} className="px-2.5 py-1.5 rounded-lg btn-royal" aria-label="Subscribe">
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
              {subStatus.text && (
                <p className={`text-[11px] ${subStatus.type === 'error' ? 'text-rose-300' : 'text-emerald-300'}`}>
                  {subStatus.text}
                </p>
              )}
            </form>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-blue-200/70">
          <p>© {new Date().getFullYear()} {settings?.companyName || 'Car Rental'}. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <Link to="/legal/privacy" className="hover:text-white">Privacy Policy</Link>
            <Link to="/legal/terms" className="hover:text-white">Terms & Conditions</Link>
            <Link to="/legal/refund" className="hover:text-white">Refund Policy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
