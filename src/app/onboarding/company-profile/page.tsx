'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Upload, AlertCircle, Loader2, ArrowRight } from 'lucide-react';
import AuthCardShell from '@/components/AuthCardShell';
import { isValidWebsiteUrl, isAllowedLogoFile } from '@/lib/validation';

export default function CompanyProfileOnboardingPage() {
  const router = useRouter();
  const [checkingAuth, setCheckingAuth] = useState(true);

  const [hasWebsite, setHasWebsite] = useState<boolean | null>(null);
  const [websiteUrl, setWebsiteUrl] = useState('');

  const [hasLogo, setHasLogo] = useState<boolean | null>(null);
  const [companyLogoUrl, setCompanyLogoUrl] = useState('');
  const [logoFileName, setLogoFileName] = useState('');

  const [hasPitchDeck, setHasPitchDeck] = useState<boolean | null>(null);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function verifyUser() {
      try {
        const res = await fetch('/api/auth/me');
        if (!res.ok) {
          router.push('/auth/startup/login');
          return;
        }
        const data = await res.json();
        if (!data.user || data.user.role !== 'startup') {
          router.push('/auth/startup/login');
          return;
        }
        if (typeof data.user.hasWebsite === 'boolean') {
          setHasWebsite(data.user.hasWebsite);
        }
        if (data.user.companyWebsite) {
          setWebsiteUrl(data.user.companyWebsite);
        }
        if (typeof data.user.hasLogo === 'boolean') {
          setHasLogo(data.user.hasLogo);
        }
        if (data.user.companyLogoUrl) {
          setCompanyLogoUrl(data.user.companyLogoUrl);
        }
      } catch {
        router.push('/auth/startup/login');
      } finally {
        setCheckingAuth(false);
      }
    }
    verifyUser();
  }, [router]);

  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!isAllowedLogoFile(file)) {
      e.target.value = '';
      setCompanyLogoUrl('');
      setLogoFileName('');
      setError('Unsupported logo format. Please upload a PNG, JPG, or JPEG image.');
      return;
    }

    setLogoFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCompanyLogoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleContinue = async (destination: 'upload' | 'create') => {
    setError(null);

    if (hasWebsite === null) {
      setError('Please answer whether you have a website.');
      return;
    }

    if (hasWebsite === true && !isValidWebsiteUrl(websiteUrl)) {
      setError('Please enter a valid Website URL (e.g. https://example.com or www.example.com).');
      return;
    }

    if (hasLogo === null) {
      setError('Please answer whether you have a company logo.');
      return;
    }

    if (hasLogo === true && !companyLogoUrl) {
      setError('Please upload a PNG, JPG, or JPEG company logo.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hasWebsite: hasWebsite === true,
          websiteUrl: hasWebsite === true ? websiteUrl.trim() : '',
          hasLogo: hasLogo === true,
          companyLogoUrl: hasLogo === true ? companyLogoUrl : '',
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to save Company Profile.');
      }

      if (destination === 'upload') {
        router.push('/dashboard/startup?tab=frs');
      } else {
        router.push('/dashboard/startup?tab=strategy');
      }
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to save.');
      setSaving(false);
    }
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#FAFBFF] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[#5368EA]" />
      </div>
    );
  }

  return (
    <AuthCardShell heading="Company Profile" subheading="" maxWidthClass="max-w-lg">
      <div className="space-y-6">
        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* A. Does your company have a website? */}
        <div className="space-y-2.5">
          <label className="block text-sm font-medium text-[#171A2E]">
            Does your company have a website? <span className="text-red-500">*</span>
          </label>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setHasWebsite(true)}
              className={`flex-1 py-2.5 rounded-xl border text-xs font-medium transition-colors ${
                hasWebsite === true
                  ? 'border-[#5368EA] bg-[#DDEBFF]/50 text-[#5368EA]'
                  : 'border-[#E9EAF2] bg-[#FAFBFF] text-[#68738A]'
              }`}
            >
              Yes
            </button>
            <button
              type="button"
              onClick={() => {
                setHasWebsite(false);
                setWebsiteUrl('');
              }}
              className={`flex-1 py-2.5 rounded-xl border text-xs font-medium transition-colors ${
                hasWebsite === false
                  ? 'border-[#5368EA] bg-[#DDEBFF]/50 text-[#5368EA]'
                  : 'border-[#E9EAF2] bg-[#FAFBFF] text-[#68738A]'
              }`}
            >
              No
            </button>
          </div>

          {hasWebsite === true && (
            <div className="pt-1">
              <label className="block text-xs font-medium text-[#171A2E] mb-1">
                Website URL <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://example.com or www.example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E9EAF2] bg-[#FAFBFF] text-sm text-[#171A2E] focus:outline-none focus:border-[#5368EA]"
              />
            </div>
          )}
        </div>

        {/* B. Does your company have a logo? */}
        <div className="space-y-2.5 pt-2 border-t border-[#E9EAF2]">
          <label className="block text-sm font-medium text-[#171A2E]">
            Does your company have a logo? <span className="text-red-500">*</span>
          </label>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setHasLogo(true)}
              className={`flex-1 py-2.5 rounded-xl border text-xs font-medium transition-colors ${
                hasLogo === true
                  ? 'border-[#5368EA] bg-[#DDEBFF]/50 text-[#5368EA]'
                  : 'border-[#E9EAF2] bg-[#FAFBFF] text-[#68738A]'
              }`}
            >
              Yes
            </button>
            <button
              type="button"
              onClick={() => {
                setHasLogo(false);
                setCompanyLogoUrl('');
                setLogoFileName('');
              }}
              className={`flex-1 py-2.5 rounded-xl border text-xs font-medium transition-colors ${
                hasLogo === false
                  ? 'border-[#5368EA] bg-[#DDEBFF]/50 text-[#5368EA]'
                  : 'border-[#E9EAF2] bg-[#FAFBFF] text-[#68738A]'
              }`}
            >
              No
            </button>
          </div>

          {hasLogo === true && (
            <label className="block border border-dashed border-[#E9EAF2] hover:border-[#5368EA]/50 rounded-xl p-4 bg-[#FAFBFF] text-center cursor-pointer transition-colors">
              <input
                type="file"
                accept=".png,.jpg,.jpeg,image/png,image/jpeg"
                onChange={handleLogoFileChange}
                className="hidden"
              />
              <div className="flex items-center justify-center gap-2 text-xs font-medium text-[#171A2E]">
                <Upload className="w-4 h-4 text-[#5368EA]" />
                <span>{logoFileName || 'Upload Company Logo (PNG, JPG, JPEG)'}</span>
              </div>
            </label>
          )}
        </div>

        {/* C. Do you have a company pitch deck? */}
        <div className="space-y-3 pt-2 border-t border-[#E9EAF2]">
          <label className="block text-sm font-medium text-[#171A2E]">
            Do you have a company pitch deck?
          </label>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setHasPitchDeck(true)}
              className={`flex-1 py-2.5 rounded-xl border text-xs font-medium transition-colors ${
                hasPitchDeck === true
                  ? 'border-[#5368EA] bg-[#DDEBFF]/50 text-[#5368EA]'
                  : 'border-[#E9EAF2] bg-[#FAFBFF] text-[#68738A]'
              }`}
            >
              Yes
            </button>
            <button
              type="button"
              onClick={() => setHasPitchDeck(false)}
              className={`flex-1 py-2.5 rounded-xl border text-xs font-medium transition-colors ${
                hasPitchDeck === false
                  ? 'border-[#5368EA] bg-[#DDEBFF]/50 text-[#5368EA]'
                  : 'border-[#E9EAF2] bg-[#FAFBFF] text-[#68738A]'
              }`}
            >
              No
            </button>
          </div>

          {hasPitchDeck === true && (
            <button
              type="button"
              disabled={saving}
              onClick={() => handleContinue('upload')}
              className="w-full btn-waou-gradient py-3 px-6 text-sm flex items-center justify-center gap-2 disabled:opacity-60 mt-2"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>Continue — Upload Your Deck</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          )}

          {hasPitchDeck === false && (
            <button
              type="button"
              disabled={saving}
              onClick={() => handleContinue('create')}
              className="w-full btn-waou-gradient py-3 px-6 text-sm flex items-center justify-center gap-2 disabled:opacity-60 mt-2"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>Continue — Create Your Deck</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          )}

          <div className="pt-2">
            <button
              type="button"
              onClick={() => router.back()}
              className="btn-waou-outline py-2.5 px-4 text-xs font-semibold"
            >
              Back
            </button>
          </div>
        </div>
      </div>
    </AuthCardShell>
  );
}
