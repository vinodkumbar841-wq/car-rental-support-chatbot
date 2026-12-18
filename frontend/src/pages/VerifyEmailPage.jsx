import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import api from '../services/api';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [status, setStatus] = useState({ loading: true, ok: false, message: 'Verifying email...' });

  useEffect(() => {
    if (!token) {
      setStatus({ loading: false, ok: false, message: 'Missing verification token.' });
      return;
    }
    api
      .post('/auth/verify-email', { token })
      .then(({ data }) => setStatus({ loading: false, ok: true, message: data.message }))
      .catch((err) =>
        setStatus({ loading: false, ok: false, message: err.response?.data?.message || 'Verification failed.' })
      );
  }, [token]);

  return (
    <div className="min-h-screen hero-dusk-bg flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white text-slate-900 rounded-3xl p-8 text-center shadow-2xl">
        {status.loading ? (
          <div className="w-10 h-10 mx-auto border-4 border-blue-200 border-t-[#1D63FF] rounded-full animate-spin" />
        ) : status.ok ? (
          <CheckCircle2 className="w-12 h-12 mx-auto text-emerald-500 mb-3" />
        ) : (
          <AlertCircle className="w-12 h-12 mx-auto text-rose-500 mb-3" />
        )}
        <h1 className="font-display text-xl font-bold mt-2">Email Verification</h1>
        <p className="text-sm text-slate-600 mt-2">{status.message}</p>
        <Link to="/login" className="inline-block mt-6 px-6 py-2.5 rounded-xl btn-royal text-sm">
          Proceed to Login
        </Link>
      </div>
    </div>
  );
}
