'use client';

import React, { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { ShieldCheck, Lock, Mail, ArrowRight, Store, User, Sparkles } from 'lucide-react';

function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { login } = useAuth();
  const { t } = useLanguage();
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get('redirect') || '/';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const res = await login(email, password);
    if (!res.success) {
      setError(res.error || 'Authentication error');
      setLoading(false);
    } else {
      router.push(redirect);
      router.refresh();
    }
  };

  const fillDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('Password123!');
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12 space-y-6 text-stone-900">
      <div className="text-center space-y-2">
        <div className="w-14 h-14 rounded-3xl bg-[#E05638] text-white font-black text-2xl flex items-center justify-center mx-auto shadow-md">
          B
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-stone-900 tracking-tight">
          {t.authSignInTitle}
        </h1>
        <p className="text-xs text-stone-600">
          {t.authSignInSubtitle}
        </p>
      </div>

      {/* Demo Credentials Quick Buttons */}
      <div className="bg-white border border-[#E8E3D9] rounded-3xl p-4 space-y-2.5 shadow-xs">
        <div className="flex items-center gap-1.5 text-xs font-black text-[#1E3A2F]">
          <Sparkles className="w-4 h-4 text-[#E05638]" />
          <span>{t.authDemoQuickTitle}</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => fillDemo('customer@barakaup.uz')}
            className="p-2.5 bg-[#FBF9F5] rounded-2xl border border-stone-200 hover:border-[#1E3A2F] text-[11px] font-bold text-stone-700 text-center transition-all"
          >
            <User className="w-3.5 h-3.5 mx-auto text-[#1E3A2F] mb-1" />
            {t.authCustomerDemo}
          </button>
          <button
            type="button"
            onClick={() => fillDemo('seller@safia.uz')}
            className="p-2.5 bg-[#FBF9F5] rounded-2xl border border-stone-200 hover:border-[#1E3A2F] text-[11px] font-bold text-stone-700 text-center transition-all"
          >
            <Store className="w-3.5 h-3.5 mx-auto text-[#E05638] mb-1" />
            {t.authSellerDemo}
          </button>
          <button
            type="button"
            onClick={() => fillDemo('admin@barakaup.uz')}
            className="p-2.5 bg-[#FBF9F5] rounded-2xl border border-stone-200 hover:border-[#1E3A2F] text-[11px] font-bold text-stone-700 text-center transition-all"
          >
            <ShieldCheck className="w-3.5 h-3.5 mx-auto text-purple-700 mb-1" />
            {t.authAdminDemo}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs">
          {error}
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="foodloop-card card-warm rounded-3xl p-6 border border-[#E8E3D9] shadow-xs space-y-4 bg-white text-stone-900">
        <div>
          <label className="block text-xs font-bold text-stone-700 mb-1">{t.authEmail}</label>
          <div className="relative">
            <Mail className="w-4 h-4 text-[#1E3A2F] absolute left-3.5 top-3" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="siz@barakaup.uz"
              className="w-full pl-10 pr-3 py-2.5 text-xs rounded-2xl bg-[#FBF9F5] text-stone-900 border border-stone-200 focus:outline-hidden focus:border-[#1E3A2F]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-stone-700 mb-1">{t.authPassword}</label>
          <div className="relative">
            <Lock className="w-4 h-4 text-[#1E3A2F] absolute left-3.5 top-3" />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full pl-10 pr-3 py-2.5 text-xs rounded-2xl bg-[#FBF9F5] text-stone-900 border border-stone-200 focus:outline-hidden focus:border-[#1E3A2F]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn-accent w-full py-3 rounded-2xl text-xs font-black shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {loading ? <span>{t.authSigningIn}</span> : <span>{t.authSignInBtn}</span>}
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>

      <p className="text-center text-xs text-stone-500">
        {t.authNoAccount}{' '}
        <a href="/register" className="font-bold text-[#E05638] hover:underline">
          {t.authSignUpBtn}
        </a>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="text-center py-20 text-xs text-stone-500">Loading...</div>}>
      <LoginForm />
    </Suspense>
  );
}
