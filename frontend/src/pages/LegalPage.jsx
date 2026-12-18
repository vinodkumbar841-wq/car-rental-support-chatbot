import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';

export default function LegalPage() {
  const { type } = useParams();
  const [settings, setSettings] = useState(null);

  useEffect(() => {
    api.get('/public/settings').then(({ data }) => setSettings(data.settings)).catch(() => {});
  }, []);

  const titles = {
    privacy: 'Privacy Policy',
    terms: 'Terms and Conditions',
    refund: 'Refund Policy',
  };

  return (
    <div className="min-h-screen hero-dusk-bg py-16 px-4">
      <div className="max-w-3xl mx-auto bg-white text-slate-900 rounded-3xl p-8 space-y-5 shadow-2xl">
        <Link to="/" className="text-xs text-[#1D63FF] font-semibold hover:underline">← Back to Home</Link>
        <h1 className="font-display text-3xl font-bold">{titles[type] || 'Platform Policy'}</h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          {settings?.companyName || 'Car Rental'} enforces strict role-based access control, encrypted password storage,
          and verified knowledge-base policies. All bookings, refunds, and driver verifications are governed by the
          verified policies managed in the platform Knowledge Base.
        </p>
        <p className="text-sm text-slate-500">
          For policy enquiries, contact {settings?.supportEmail || 'our support desk'} or open the AI Customer Support
          Assistant.
        </p>
      </div>
    </div>
  );
}
