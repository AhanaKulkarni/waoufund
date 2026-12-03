'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import AuthCardShell from '@/components/AuthCardShell';

interface InviteDetails {
  id: string;
  name: string;
  email: string;
  linkedinProfile: string;
  accepted: boolean;
  status: 'Sent' | 'Failed';
  invitedAt: string;
  companyName: string;
  inviterName: string;
}

function AcceptInviteContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';
  const [invite, setInvite] = useState<InviteDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [error, setError] = useState('');
  const [accepted, setAccepted] = useState(false);

  useEffect(() => {
    if (!token) {
      setError('Missing invitation token.');
      setLoading(false);
      return;
    }

    fetch(`/api/team/invite?token=${encodeURIComponent(token)}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Invitation not found.');
        }
        setInvite(data.invite);
        setAccepted(Boolean(data.invite?.accepted));
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Failed to load invitation.');
      })
      .finally(() => setLoading(false));
  }, [token]);

  async function handleAccept() {
    setAccepting(true);
    setError('');
    try {
      const res = await fetch('/api/team/invite', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not accept invitation.');
      }
      setAccepted(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not accept invitation.');
    } finally {
      setAccepting(false);
    }
  }

  return (
    <AuthCardShell
      heading="Team Invitation"
      subheading="WaoU Fund Team Collaboration"
      maxWidthClass="max-w-lg"
    >
      {loading ? (
        <p className="text-sm text-[#475569]">Loading invitation details...</p>
      ) : error ? (
        <div className="space-y-4">
          <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {error}
          </div>
          <Link
            href="/"
            className="inline-block rounded-lg border border-[#cbd5e1] px-4 py-2 text-sm font-semibold text-[#334155] hover:bg-[#f8fafc]"
          >
            Return to Homepage
          </Link>
        </div>
      ) : invite ? (
        <div className="space-y-4 text-sm text-[#1e293b]">
          <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4 space-y-1.5">
            <p>
              <span className="font-semibold text-[#0f172a]">Company:</span> {invite.companyName}
            </p>
            <p>
              <span className="font-semibold text-[#0f172a]">Invited By:</span> {invite.inviterName}
            </p>
            <p>
              <span className="font-semibold text-[#0f172a]">Team Member:</span> {invite.name} ({invite.email})
            </p>
          </div>

          {accepted ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-800 font-medium">
              Invitation accepted. You are now linked as a team member for {invite.companyName}.
            </div>
          ) : (
            <button
              type="button"
              onClick={handleAccept}
              disabled={accepting}
              className="w-full rounded-xl bg-[#0b57d0] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0842a0] disabled:opacity-60"
            >
              {accepting ? 'Accepting...' : 'Accept Invitation'}
            </button>
          )}

          <div className="pt-2">
            <Link href="/" className="text-xs font-semibold text-[#0b57d0] hover:underline">
              Back to WaoU Fund
            </Link>
          </div>
        </div>
      ) : null}
    </AuthCardShell>
  );
}

export default function AcceptInvitePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-[#475569]">
          Loading invitation...
        </div>
      }
    >
      <AcceptInviteContent />
    </Suspense>
  );
}
