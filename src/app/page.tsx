'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import Navbar from '@/components/Navbar';
import FrsMeter from '@/components/FrsMeter';

export default function HomePage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState('Startup/MSME');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleWaitlistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!name.trim() || name.trim().length < 2) {
      setError('Please enter your Name.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim() || !emailRegex.test(email.trim())) {
      setError('Please enter a valid Email ID.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          accountType: category,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to join waitlist.');
      }
      setSuccess(data.message || 'Added to the waitlist.');
      setName('');
      setEmail('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col justify-between hero-google-ambient text-[#171A2E]">
      {/* 1. HEADER */}
      <Navbar />

      {/* 2. MAIN HERO + WAITLIST (FITS WITHIN ONE DESKTOP SCREEN) */}
      <main className="max-w-7xl w-full mx-auto px-6 sm:px-10 lg:px-14 flex-1 flex flex-col justify-evenly gap-6 lg:gap-8 relative z-10 py-4 lg:py-2">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* LEFT SIDE */}
          <div className="lg:col-span-7 text-left space-y-5">
            <h1 className="text-4xl sm:text-5xl lg:text-[3.6rem] xl:text-[4.1rem] font-bold text-[#171A2E] tracking-[-0.03em] leading-[1.08]">
              Raise Faster, Meet The Right Investor.
            </h1>

            <p className="text-xl sm:text-2xl font-medium text-[#68738A]">
              Register for Free
            </p>
            <p className="text-sm sm:text-base font-medium text-[#5368EA] -mt-2">
              Register for free to raise funds in 30 days.
            </p>

            {/* EXACTLY THREE BUTTONS IN ONE HORIZONTAL ROW */}
            <div className="flex flex-row flex-wrap items-center gap-3 pt-2">
              <Link
                href="/auth/startup/register"
                className="btn-waou-gradient px-6 py-3.5 text-sm sm:text-base font-medium text-center whitespace-nowrap"
              >
                Startup / MSMEs
              </Link>
              <Link
                href="/auth/investor/register"
                className="btn-waou-outline px-6 py-3.5 text-sm sm:text-base font-medium text-center shadow-xs whitespace-nowrap"
              >
                Investor / Lender
              </Link>
              <Link
                href="/auth/enabler/register"
                className="btn-waou-outline px-6 py-3.5 text-sm sm:text-base font-medium text-center shadow-xs whitespace-nowrap"
              >
                Ecosystem Enablers
              </Link>
            </div>
          </div>

          {/* RIGHT SIDE — FUNDABILITY READINESS SCORE (5 SEGMENTS + DYNAMIC NEEDLE + LABEL) */}
          <div className="lg:col-span-5 flex flex-col items-center lg:items-end justify-center">
            <div className="w-full max-w-[380px] xl:max-w-[410px] bg-white/95 border border-[#E9EAF2] rounded-3xl px-7 py-6 shadow-sm flex flex-col items-center gap-3">
              <FrsMeter score={75} size="lg" />

              <div className="text-sm sm:text-base font-semibold text-[#171A2E] tracking-tight text-center">
                Fundability Readiness Score (FRS)
              </div>
            </div>
          </div>
        </div>

        {/* 4. COMPACT WAITLIST SECTION */}
        <section className="bg-white/95 border border-[#E9EAF2] rounded-2xl px-6 py-4 shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-[#171A2E] whitespace-nowrap">
              Join the waitlist
            </h2>

            <form
              onSubmit={handleWaitlistSubmit}
              className="flex-1 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
            >
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Name"
                aria-label="Name"
                className="sm:col-span-3 px-3.5 py-2 rounded-xl border border-[#E9EAF2] bg-[#FAFBFF] text-xs sm:text-sm text-[#171A2E] focus:outline-none focus:border-[#5368EA]"
              />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email ID"
                aria-label="Email ID"
                className="sm:col-span-4 px-3.5 py-2 rounded-xl border border-[#E9EAF2] bg-[#FAFBFF] text-xs sm:text-sm text-[#171A2E] focus:outline-none focus:border-[#5368EA]"
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                aria-label="User category"
                className="sm:col-span-3 px-3.5 py-2 rounded-xl border border-[#E9EAF2] bg-[#FAFBFF] text-xs sm:text-sm text-[#171A2E] focus:outline-none focus:border-[#5368EA]"
              >
                <option value="Startup/MSME">Startup/MSME</option>
                <option value="Investor/Lender">Investor/Lender</option>
                <option value="Ecosystem Enablers">Ecosystem Enablers</option>
              </select>
              <button
                type="submit"
                disabled={loading}
                className="sm:col-span-2 btn-waou-gradient py-2 px-4 text-xs sm:text-sm flex items-center justify-center disabled:opacity-60"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Join waitlist'}
              </button>
            </form>
          </div>

          {error && (
            <div className="mt-2.5 text-xs text-red-600 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {success && (
            <div className="mt-2.5 text-xs text-emerald-700 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
              <span>{success}</span>
            </div>
          )}
        </section>
      </main>

      {/* 5. COMPACT FOOTER */}
      <footer className="border-t border-[#E9EAF2]/80 bg-white/80 py-3 relative z-10">
        <div className="max-w-7xl mx-auto px-6 sm:px-10 lg:px-14 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#68738A]">
          <span>&copy; {new Date().getFullYear()} WaoU Fund. All rights reserved.</span>
          <a
            href="mailto:info@waoufund.com"
            className="text-[#5368EA] font-medium hover:underline"
          >
            info@waoufund.com
          </a>
        </div>
      </footer>
    </div>
  );
}
