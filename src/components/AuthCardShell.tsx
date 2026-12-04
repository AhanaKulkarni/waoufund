'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

interface AuthCardShellProps {
  heading: string;
  subheading: string;
  maxWidthClass?: string;
  showBack?: boolean;
  children: React.ReactNode;
}

export default function AuthCardShell({
  heading,
  subheading,
  maxWidthClass = 'max-w-md',
  showBack = true,
  children,
}: AuthCardShellProps) {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-[#FAFBFF] flex flex-col justify-between">
      {/* Top-Left Consistent Brand Area */}
      <header className="w-full px-6 sm:px-10 py-4 flex items-center">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <Image
            src="/waou-logo.png"
            alt="WaoU Fund — Fundraising on Fingertips"
            width={160}
            height={50}
            className="h-10 w-auto object-contain"
            priority
          />
          <span className="text-xs font-semibold text-[#5368EA] border-l border-[#E9EAF2] pl-2.5 whitespace-nowrap">
            Fundraising on Fingertips
          </span>
        </Link>
      </header>

      <div className={`w-full ${maxWidthClass} mx-auto my-auto px-4 py-6`}>
        <div className="bg-white rounded-3xl border border-[#E9EAF2] p-7 sm:p-10 shadow-sm">
          <div className="flex flex-col items-center text-center mb-7">
            <h1 className="text-2xl font-semibold text-[#171A2E] tracking-tight">{heading}</h1>
            {subheading && (
              <p className="text-sm text-[#68738A] mt-1.5 leading-relaxed">{subheading}</p>
            )}
          </div>

          {children}

          {showBack && (
            <div className="mt-5 pt-4 border-t border-[#E9EAF2] flex items-center justify-start">
              <button
                type="button"
                onClick={() => router.back()}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569] hover:text-[#171A2E] px-3 py-1.5 rounded-lg border border-[#E9EAF2] bg-[#FAFBFF] hover:bg-white transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Minimal Footer */}
      <footer className="text-center py-6 text-xs text-[#68738A] space-x-4">
        <Link href="/" className="hover:text-[#171A2E] transition-colors">
          Home
        </Link>
        <span>•</span>
        <a href="mailto:info@waoufund.com" className="hover:text-[#171A2E] transition-colors">
          info@waoufund.com
        </a>
        <span>•</span>
        <span>&copy; {new Date().getFullYear()} WaoU Fund</span>
      </footer>
    </div>
  );
}
