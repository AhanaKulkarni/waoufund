'use client';

import React, { useState } from 'react';
import { X, Plus, Trash2, Send, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import type { TeamInviteRecord } from '@/lib/store';

interface DraftMember {
  name: string;
  email: string;
  linkedinProfile: string;
}

interface AddTeamDetailsModalProps {
  open: boolean;
  onClose: () => void;
  existingInvites: TeamInviteRecord[];
  onInvitesUpdated: (invites: TeamInviteRecord[]) => void;
}

export default function AddTeamDetailsModal({
  open,
  onClose,
  existingInvites,
  onInvitesUpdated,
}: AddTeamDetailsModalProps) {
  const [rows, setRows] = useState<DraftMember[]>([
    { name: '', email: '', linkedinProfile: '' },
  ]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastResults, setLastResults] = useState<TeamInviteRecord[] | null>(null);

  if (!open) return null;

  const updateRow = (idx: number, field: keyof DraftMember, value: string) => {
    setRows((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row))
    );
  };

  const addRow = () => {
    setRows((prev) => [...prev, { name: '', email: '', linkedinProfile: '' }]);
  };

  const removeRow = (idx: number) => {
    if (rows.length === 1) return;
    setRows((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLastResults(null);
    setSending(true);

    try {
      const res = await fetch('/api/team/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ members: rows }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to process team invites.');
      }
      setLastResults(data.results || []);
      if (Array.isArray(data.invites)) {
        onInvitesUpdated(data.invites);
      }
      setRows([{ name: '', email: '', linkedinProfile: '' }]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to send invites.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-xl border border-[#E9EAF2] max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-[#E9EAF2] px-6 py-4">
          <div>
            <h2 className="text-base font-bold text-[#171A2E]">Add Team Details</h2>
            <p className="text-xs text-[#68738A]">
              Add one or more team members and send individual invitation links.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#68738A] hover:bg-[#F3F4F8]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSendInvite} className="p-6 space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-3">
            {rows.map((row, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-[#E9EAF2] bg-[#FAFBFF] p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#171A2E]">
                    Team Member {idx + 1}
                  </span>
                  {rows.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeRow(idx)}
                      className="text-xs text-red-600 hover:text-red-700 flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-[#171A2E] mb-1">
                      Team Member Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={row.name}
                      onChange={(e) => updateRow(idx, 'name', e.target.value)}
                      placeholder="Full name"
                      className="w-full rounded-lg border border-[#E9EAF2] bg-white px-3 py-2 text-xs text-[#171A2E] focus:outline-none focus:border-[#5368EA]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#171A2E] mb-1">
                      Email ID <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      required
                      value={row.email}
                      onChange={(e) => updateRow(idx, 'email', e.target.value)}
                      placeholder="member@company.com"
                      className="w-full rounded-lg border border-[#E9EAF2] bg-white px-3 py-2 text-xs text-[#171A2E] focus:outline-none focus:border-[#5368EA]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#171A2E] mb-1">
                      LinkedIn Profile
                    </label>
                    <input
                      type="url"
                      value={row.linkedinProfile}
                      onChange={(e) => updateRow(idx, 'linkedinProfile', e.target.value)}
                      placeholder="https://linkedin.com/in/..."
                      className="w-full rounded-lg border border-[#E9EAF2] bg-white px-3 py-2 text-xs text-[#171A2E] focus:outline-none focus:border-[#5368EA]"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={addRow}
              className="btn-waou-outline px-3.5 py-2 text-xs font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Another Member
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[#E9EAF2] px-4 py-2 text-xs font-semibold text-[#475569] hover:bg-[#F8FAFC]"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={sending}
                className="btn-waou-gradient px-5 py-2 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-60"
              >
                {sending ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    Send Invite
                  </>
                )}
              </button>
            </div>
          </div>

          {lastResults && lastResults.length > 0 && (
            <div className="rounded-xl border border-[#E9EAF2] bg-[#F8FAFC] p-3.5 space-y-2">
              <p className="text-xs font-semibold text-[#171A2E]">Dispatch Results</p>
              {lastResults.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-2 text-xs border-b last:border-b-0 border-[#E9EAF2] pb-2 last:pb-0"
                >
                  <div>
                    <p className="font-medium text-[#171A2E]">
                      {item.name} ({item.email || 'no email'})
                    </p>
                    <p className="text-[11px] text-[#68738A]">{item.statusDetail}</p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold flex items-center gap-1 ${
                      item.status === 'Sent'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {item.status === 'Sent' ? (
                      <CheckCircle2 className="w-3 h-3" />
                    ) : (
                      <AlertCircle className="w-3 h-3" />
                    )}
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          )}

          {existingInvites.length > 0 && (
            <div className="pt-2 border-t border-[#E9EAF2] space-y-2">
              <p className="text-xs font-semibold text-[#171A2E]">
                Invited Team Members ({existingInvites.length})
              </p>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {existingInvites.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#E9EAF2] bg-white px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-[#171A2E] truncate">{inv.name}</p>
                      <p className="text-[11px] text-[#68738A] truncate">{inv.email}</p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          inv.status === 'Sent'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {inv.status}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          inv.accepted
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {inv.accepted ? 'Accepted' : 'Pending'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
