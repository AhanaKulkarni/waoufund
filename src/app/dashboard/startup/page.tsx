'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Loader2,
  LogOut,
  X,
  Send,
  MessageSquare,
  Bot,
  ArrowLeft,
  UserPlus,
  GripHorizontal,
} from 'lucide-react';
import { isValidWebsiteUrl, isAllowedLogoFile } from '@/lib/validation';
import FrsMeter from '@/components/FrsMeter';
import AddTeamDetailsModal from '@/components/AddTeamDetailsModal';
import PitchDeckWorkspace from '@/components/PitchDeckWorkspace';
import {
  ConceptNoteView,
  WebsiteEvaluationView,
  FinancialForecastView,
  TentativeValuationView,
  DueDiligenceView,
  MockInterviewView,
  WaouEmailOutlookView,
} from '@/components/WorkflowBlocks';
import {
  CONCEPT_NOTE_SECTIONS,
  WEBSITE_EVAL_SECTIONS,
  FINANCIAL_FORECAST_SECTIONS,
  TENTATIVE_VALUATION_SECTIONS,
  SEGMENT_MAX_SCORES,
} from '@/lib/iteration4Data';
import type {
  PitchDeckLibraryState,
  ScoredSegmentState,
  TeamInviteRecord,
  WebsiteEvalState,
  DueDiligenceUploadRecord,
  DueDiligenceEvalResult,
  MockInterviewState,
  MockInterviewAnswerRecord,
  OutreachEmailRecord,
} from '@/lib/store';

interface StartupUser {
  id: string;
  role: string;
  fullName: string;
  email: string;
  linkedinProfile?: string;
  mobileNumber?: string;
  personalAvatarUrl?: string;
  companyName?: string;
  companyLogoUrl?: string;
  companyDetails?: string;
  websiteUrl?: string;
}

type SegmentId =
  | 'pitch_deck'
  | 'concept_note'
  | 'website_eval'
  | 'financial_forecast'
  | 'tentative_valuation'
  | 'due_diligence'
  | 'mock_interview'
  | 'waou_email';

interface FrsBreakdown {
  pitchDeck: number;
  conceptNote: number;
  websiteEval: number;
  financialForecast: number;
  tentativeValuation: number;
  dueDiligence: number;
  mockInterview: number;
  totalFrs: number;
}

const MAX_AVATAR_BYTES = 5 * 1024 * 1024; // 5 MB

function emptySegment(specs: Array<{ id: string }>): ScoredSegmentState {
  const sections: ScoredSegmentState['sections'] = {};
  for (const s of specs) {
    sections[s.id] = { content: '', score: 0, feedback: 'Not yet evaluated.' };
  }
  return { sections, totalScore: 0 };
}

export default function StartupDashboardPage() {
  const router = useRouter();
  const rightColRef = useRef<HTMLDivElement>(null);

  const [user, setUser] = useState<StartupUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeSegment, setActiveSegment] = useState<SegmentId>('pitch_deck');
  const [segmentHistory, setSegmentHistory] = useState<SegmentId[]>([]);

  // Workspace states
  const [pitchDeckLibrary, setPitchDeckLibrary] = useState<PitchDeckLibraryState>({
    primaryDecks: [],
    versions: [],
    selectedDeckId: null,
  });
  const [conceptNoteEval, setConceptNoteEval] = useState<ScoredSegmentState>(() =>
    emptySegment(CONCEPT_NOTE_SECTIONS)
  );
  const [websiteEval, setWebsiteEval] = useState<WebsiteEvalState>(() => ({
    hasWebsite: null,
    websiteUrl: '',
    websitePrompt: '',
    generatedWebsiteSummary: '',
    sections: emptySegment(WEBSITE_EVAL_SECTIONS).sections,
    totalScore: 0,
  }));
  const [financialForecast, setFinancialForecast] = useState<ScoredSegmentState>(() =>
    emptySegment(FINANCIAL_FORECAST_SECTIONS)
  );
  const [tentativeValuation, setTentativeValuation] = useState<ScoredSegmentState>(() =>
    emptySegment(TENTATIVE_VALUATION_SECTIONS)
  );
  const [dueDiligenceUploads, setDueDiligenceUploads] = useState<
    Record<string, DueDiligenceUploadRecord>
  >({});
  const [dueDiligenceEval, setDueDiligenceEval] = useState<DueDiligenceEvalResult | null>(null);
  const [mockInterview, setMockInterview] = useState<MockInterviewState>({
    hasGiven: null,
    feedback: '',
    answers: {},
    totalScore: 0,
  });
  const [outreach, setOutreach] = useState<OutreachEmailRecord[]>([]);
  const [teamInvites, setTeamInvites] = useState<TeamInviteRecord[]>([]);
  const [teamModalOpen, setTeamModalOpen] = useState(false);

  const [savingWorkspace, setSavingWorkspace] = useState(false);
  const [evaluatingDd, setEvaluatingDd] = useState(false);

  // Profile modals
  const [profileModal, setProfileModal] = useState<'personal' | 'company' | null>(null);
  const [editFullName, setEditFullName] = useState('');
  const [editLinkedin, setEditLinkedin] = useState('');
  const [editMobile, setEditMobile] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPersonalAvatarUrl, setEditPersonalAvatarUrl] = useState('');
  const [editCompanyName, setEditCompanyName] = useState('');
  const [editCompanyDetails, setEditCompanyDetails] = useState('');
  const [editHasWebsite, setEditHasWebsite] = useState<boolean | null>(null);
  const [editWebsiteUrl, setEditWebsiteUrl] = useState('');
  const [editHasLogo, setEditHasLogo] = useState<boolean | null>(null);
  const [editCompanyLogoUrl, setEditCompanyLogoUrl] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Right-side panels: Internal Team Chat & AI Assistant (resizable + closable chat)
  const [chatOpen, setChatOpen] = useState(true);
  const [chatHeightPct, setChatHeightPct] = useState(50);
  const [resizingPanels, setResizingPanels] = useState(false);

  const [groupMessages, setGroupMessages] = useState<
    Array<{ id: string; senderName: string; senderRole: string; text: string; createdAt: string }>
  >([]);
  const [groupInput, setGroupInput] = useState('');
  const [sendingGroup, setSendingGroup] = useState(false);

  const [assistantMessages, setAssistantMessages] = useState<
    Array<{ id: string; senderName: string; senderRole: string; text: string; createdAt: string }>
  >([]);
  const [assistantInput, setAssistantInput] = useState('');
  const [sendingAssistant, setSendingAssistant] = useState(false);

  useEffect(() => {
    async function loadWorkspace() {
      try {
        const meRes = await fetch('/api/auth/me');
        if (!meRes.ok) {
          router.push('/auth/startup/login');
          return;
        }
        const meData = await meRes.json();
        if (!meData.user || meData.user.role !== 'startup') {
          router.push('/auth/startup/login');
          return;
        }
        setUser(meData.user);
        setEditFullName(meData.user.fullName || '');
        setEditLinkedin(meData.user.linkedinProfile || '');
        setEditMobile(meData.user.mobileNumber || '');
        setEditEmail(meData.user.email || '');
        setEditPersonalAvatarUrl(meData.user.personalAvatarUrl || '');
        setEditCompanyName(meData.user.companyName || '');
        setEditCompanyDetails(meData.user.companyDetails || '');
        setEditHasWebsite(
          typeof meData.user.hasWebsite === 'boolean'
            ? meData.user.hasWebsite
            : meData.user.websiteUrl
            ? true
            : null
        );
        setEditWebsiteUrl(meData.user.websiteUrl || '');
        setEditHasLogo(meData.user.companyLogoUrl ? true : null);
        setEditCompanyLogoUrl(meData.user.companyLogoUrl || '');

        const [wsRes, ddRes, groupRes, assistantRes] = await Promise.all([
          fetch('/api/workspace'),
          fetch('/api/due-diligence'),
          fetch('/api/chat/group'),
          fetch('/api/chat/assistant'),
        ]);

        if (wsRes.ok) {
          const ws = await wsRes.json();
          if (ws.pitchDeckLibrary) setPitchDeckLibrary(ws.pitchDeckLibrary);
          if (ws.conceptNoteEval) setConceptNoteEval(ws.conceptNoteEval);
          if (ws.websiteEval) setWebsiteEval(ws.websiteEval);
          if (ws.financialForecast) setFinancialForecast(ws.financialForecast);
          if (ws.tentativeValuation) setTentativeValuation(ws.tentativeValuation);
          if (ws.mockInterview) setMockInterview(ws.mockInterview);
          if (Array.isArray(ws.outreach)) setOutreach(ws.outreach);
          if (Array.isArray(ws.teamInvites)) setTeamInvites(ws.teamInvites);
        }

        if (ddRes.ok) {
          const dd = await ddRes.json();
          if (dd.uploads) setDueDiligenceUploads(dd.uploads);
          if (dd.evaluation) setDueDiligenceEval(dd.evaluation);
        }

        if (groupRes.ok) {
          const g = await groupRes.json();
          setGroupMessages(g.messages || []);
        }

        if (assistantRes.ok) {
          const a = await assistantRes.json();
          setAssistantMessages(a.messages || []);
        }
      } catch {
        router.push('/auth/startup/login');
      } finally {
        setLoading(false);
      }
    }
    loadWorkspace();
  }, [router]);

  // Drag-resize handler for right-side divider
  useEffect(() => {
    if (!resizingPanels) return;
    const onMouseMove = (e: MouseEvent) => {
      if (!rightColRef.current) return;
      const rect = rightColRef.current.getBoundingClientRect();
      const relY = e.clientY - rect.top;
      const pct = Math.max(22, Math.min(78, (relY / rect.height) * 100));
      setChatHeightPct(Math.round(pct));
    };
    const onMouseUp = () => setResizingPanels(false);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [resizingPanels]);

  const selectedDeck =
    pitchDeckLibrary.primaryDecks.find((d) => d.id === pitchDeckLibrary.selectedDeckId) ||
    pitchDeckLibrary.versions.find((d) => d.id === pitchDeckLibrary.selectedDeckId) ||
    pitchDeckLibrary.primaryDecks[0] ||
    null;

  // Live FRS / 900 calculated strictly from the 7 scored segments (WaoU Email Outlook excluded)
  const frsBreakdown: FrsBreakdown = {
    pitchDeck: Math.min(SEGMENT_MAX_SCORES.pitchDeck, selectedDeck?.totalScore || 0),
    conceptNote: Math.min(SEGMENT_MAX_SCORES.conceptNote, conceptNoteEval.totalScore || 0),
    websiteEval: Math.min(SEGMENT_MAX_SCORES.websiteEval, websiteEval.totalScore || 0),
    financialForecast: Math.min(
      SEGMENT_MAX_SCORES.financialForecast,
      financialForecast.totalScore || 0
    ),
    tentativeValuation: Math.min(
      SEGMENT_MAX_SCORES.tentativeValuation,
      tentativeValuation.totalScore || 0
    ),
    dueDiligence: Math.min(SEGMENT_MAX_SCORES.dueDiligence, dueDiligenceEval?.totalScore || 0),
    mockInterview: Math.min(SEGMENT_MAX_SCORES.mockInterview, mockInterview.totalScore || 0),
    totalFrs: 0,
  };
  frsBreakdown.totalFrs =
    frsBreakdown.pitchDeck +
    frsBreakdown.conceptNote +
    frsBreakdown.websiteEval +
    frsBreakdown.financialForecast +
    frsBreakdown.tentativeValuation +
    frsBreakdown.dueDiligence +
    frsBreakdown.mockInterview;

  const selectSegment = (id: SegmentId) => {
    if (id === activeSegment) return;
    setSegmentHistory((prev) => [...prev, activeSegment]);
    setActiveSegment(id);
  };

  const handleCommonBack = () => {
    if (segmentHistory.length > 0) {
      const prev = segmentHistory[segmentHistory.length - 1];
      setSegmentHistory((h) => h.slice(0, -1));
      setActiveSegment(prev);
      return;
    }
    router.back();
  };

  const computeInitials = (label?: string, fallback = 'U') => {
    const clean = (label || '').trim();
    if (!clean) return fallback;
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  };

  const getCompanyLabelForInitials = () => {
    if (user?.companyName && user.companyName.trim()) return user.companyName;
    if (user?.websiteUrl && user.websiteUrl.trim()) {
      return user.websiteUrl.replace(/^https?:\/\/(www\.)?/i, '').split('/')[0];
    }
    return '';
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/');
    router.refresh();
  };

  const patchWorkspace = async (payload: Record<string, unknown>) => {
    setSavingWorkspace(true);
    try {
      const res = await fetch('/api/workspace', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save workspace.');
      }
      if (data.conceptNoteEval) setConceptNoteEval(data.conceptNoteEval);
      if (data.websiteEval) setWebsiteEval(data.websiteEval);
      if (data.financialForecast) setFinancialForecast(data.financialForecast);
      if (data.tentativeValuation) setTentativeValuation(data.tentativeValuation);
      if (data.mockInterview) setMockInterview(data.mockInterview);
      if (Array.isArray(data.outreach)) setOutreach(data.outreach);
    } finally {
      setSavingWorkspace(false);
    }
  };

  const handleSaveDdItem = async (payload: {
    itemId: string;
    fileName?: string;
    fileSize?: number;
    detailsText?: string;
    headerValid?: boolean;
  }) => {
    const res = await fetch('/api/due-diligence', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const data = await res.json();
      setDueDiligenceUploads(data.uploads || {});
    }
  };

  const handleEvaluateDd = async () => {
    setEvaluatingDd(true);
    try {
      const res = await fetch('/api/due-diligence', { method: 'PUT' });
      if (res.ok) {
        const data = await res.json();
        setDueDiligenceEval(data.evaluation || null);
      }
    } finally {
      setEvaluatingDd(false);
    }
  };

  const handleSavePersonalProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    if (!editFullName.trim() || !editLinkedin.trim() || !editMobile.trim() || !editEmail.trim()) {
      setProfileError('All required Personal Profile fields must be filled.');
      return;
    }

    setSavingProfile(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'personal',
          fullName: editFullName,
          linkedinProfile: editLinkedin,
          mobileNumber: editMobile,
          email: editEmail,
          personalAvatarUrl: editPersonalAvatarUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setProfileError(data.error || 'Failed to save Personal Profile.');
        return;
      }
      if (data.user) {
        setUser(data.user);
        setProfileModal(null);
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveCompanyProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);

    if (!editCompanyName.trim()) {
      setProfileError('Company Name is required.');
      return;
    }
    if (!editCompanyDetails.trim()) {
      setProfileError('Business One-Liner is required.');
      return;
    }
    if (editHasWebsite === null) {
      setProfileError('Please answer whether you have a website.');
      return;
    }
    if (editHasWebsite === true && !isValidWebsiteUrl(editWebsiteUrl)) {
      setProfileError('Please enter a valid Website URL (e.g. https://example.com or www.example.com).');
      return;
    }
    if (editHasLogo === null) {
      setProfileError('Please answer whether you have a company logo.');
      return;
    }
    if (editHasLogo === true && !editCompanyLogoUrl) {
      setProfileError('Please upload a PNG, JPG, or JPEG company logo.');
      return;
    }

    setSavingProfile(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'company',
          companyName: editCompanyName.trim(),
          companyDetails: editCompanyDetails.trim(),
          hasWebsite: editHasWebsite,
          websiteUrl: editHasWebsite ? editWebsiteUrl.trim() : '',
          hasLogo: editHasLogo,
          companyLogoUrl: editHasLogo ? editCompanyLogoUrl : '',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setProfileError(data.error || 'Failed to save Company Profile.');
        return;
      }
      if (data.user) {
        setUser(data.user);
        setProfileModal(null);
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSendGroupMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupInput.trim()) return;
    setSendingGroup(true);
    try {
      const res = await fetch('/api/chat/group', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: groupInput }),
      });
      const data = await res.json();
      if (res.ok && data.messages) {
        setGroupMessages(data.messages);
        setGroupInput('');
      }
    } finally {
      setSendingGroup(false);
    }
  };

  const handleSendAssistantMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assistantInput.trim()) return;
    setSendingAssistant(true);
    try {
      const res = await fetch('/api/chat/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: assistantInput }),
      });
      const data = await res.json();
      if (res.ok && data.messages) {
        setAssistantMessages(data.messages);
        setAssistantInput('');
      }
    } finally {
      setSendingAssistant(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFBFF] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[#5368EA]" />
      </div>
    );
  }

  const navSegments: Array<{
    id: SegmentId;
    label: string;
    scoreText: string;
  }> = [
    {
      id: 'pitch_deck',
      label: 'Pitch Deck Evaluation',
      scoreText: `${frsBreakdown.pitchDeck} / 250`,
    },
    {
      id: 'concept_note',
      label: 'Concept Note Evaluation',
      scoreText: `${frsBreakdown.conceptNote} / 75`,
    },
    {
      id: 'website_eval',
      label: 'Website Evaluation',
      scoreText: `${frsBreakdown.websiteEval} / 50`,
    },
    {
      id: 'financial_forecast',
      label: 'Financial Forecast',
      scoreText: `${frsBreakdown.financialForecast} / 250`,
    },
    {
      id: 'tentative_valuation',
      label: 'Tentative Valuation',
      scoreText: `${frsBreakdown.tentativeValuation} / 50`,
    },
    {
      id: 'due_diligence',
      label: 'Due Diligence',
      scoreText: `${frsBreakdown.dueDiligence} / 200`,
    },
    {
      id: 'mock_interview',
      label: 'Mock Interview',
      scoreText: `${frsBreakdown.mockInterview} / 25`,
    },
    {
      id: 'waou_email',
      label: 'WaoU Email Outlook',
      scoreText: 'Email to Investor',
    },
  ];

  return (
    <div className="min-h-screen lg:h-screen bg-[#FAFBFF] text-[#171A2E] flex flex-col lg:overflow-hidden">
      {/* TOP NAVBAR */}
      <header className="relative bg-white border-b border-[#E9EAF2] px-4 sm:px-6 h-16 flex items-center justify-between flex-shrink-0 z-30">
        {/* TOP-LEFT: WaoU Fund Brand Logo + Fundraising on Fingertips */}
        <div className="flex items-center gap-2.5 flex-shrink-0 relative z-10">
          <Link href="/" className="flex items-center gap-2.5">
            <Image
              src="/waou-logo.png"
              alt="WaoU Fund — Fundraising on Fingertips"
              width={145}
              height={46}
              className="h-9 w-auto object-contain"
              priority
            />
            <span className="hidden md:inline-block text-xs font-semibold text-[#5368EA] border-l border-[#E9EAF2] pl-2.5 whitespace-nowrap">
              Fundraising on Fingertips
            </span>
          </Link>
        </div>

        {/* EXACT TOP-CENTRE: [METER] FRS: XX / 900 */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="pointer-events-auto inline-flex items-center gap-2.5 px-4 py-1 rounded-full bg-[#FAFBFF] border border-[#E9EAF2] shadow-xs">
            <FrsMeter score={frsBreakdown.totalFrs} maxScore={900} size="sm" />
            <span className="text-xs sm:text-sm font-bold text-[#171A2E] tracking-tight whitespace-nowrap">
              FRS: <span className="text-[#5368EA] ml-1">{frsBreakdown.totalFrs} / 900</span>
            </span>
          </div>
        </div>

        {/* TOP-RIGHT: TEAM INVITE, PERSONAL PROFILE, COMPANY PROFILE & LOGOUT */}
        <div className="flex items-center gap-2 flex-shrink-0 relative z-10">
          <button
            type="button"
            onClick={() => setTeamModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-[#5368EA]/30 bg-[#DDEBFF]/40 hover:bg-[#DDEBFF]/70 text-xs font-semibold text-[#5368EA] transition-colors"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Team</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setProfileError(null);
              setProfileModal('personal');
            }}
            className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-full border border-[#E9EAF2] bg-[#FAFBFF] hover:bg-white transition-colors"
          >
            {user?.personalAvatarUrl ? (
              <Image
                src={user.personalAvatarUrl}
                alt={user.fullName || 'Personal Profile'}
                width={28}
                height={28}
                className="w-7 h-7 rounded-full object-cover border border-[#E9EAF2]"
              />
            ) : (
              <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#5368EA] to-[#8069EA] text-white flex items-center justify-center text-[11px] font-semibold">
                {computeInitials(user?.fullName, 'P')}
              </span>
            )}
            <span className="hidden xl:inline text-xs font-medium text-[#171A2E]">
              Personal Profile
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setProfileError(null);
              setProfileModal('company');
            }}
            className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-full border border-[#E9EAF2] bg-[#FAFBFF] hover:bg-white transition-colors"
          >
            {user?.companyLogoUrl ? (
              <Image
                src={user.companyLogoUrl}
                alt={user.companyName || 'Company Logo'}
                width={28}
                height={28}
                className="w-7 h-7 rounded-full object-cover border border-[#E9EAF2]"
              />
            ) : (
              <span className="w-7 h-7 rounded-full bg-[#171A2E] text-white flex items-center justify-center text-[11px] font-semibold">
                {computeInitials(getCompanyLabelForInitials(), 'CO')}
              </span>
            )}
            <span className="hidden xl:inline text-xs font-medium text-[#171A2E]">
              Company Profile
            </span>
          </button>

          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#68738A] hover:text-[#171A2E] px-3 py-1.5 rounded-full border border-[#E9EAF2] hover:bg-[#FAFBFF] transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </header>

      {/* THREE-COLUMN LAYOUT WITH INDEPENDENT SCROLLING */}
      <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-4 flex-1 min-h-0 flex flex-col lg:flex-row gap-4">
        {/* LEFT COLUMN: EXACTLY 8 SEGMENTS (INDEPENDENT SCROLL) */}
        <aside className="w-full lg:w-72 flex-shrink-0 lg:h-full lg:overflow-y-auto pr-0.5">
          <div className="bg-white rounded-2xl border border-[#E9EAF2] p-3 space-y-1.5">
            {navSegments.map((seg) => {
              const isActive = activeSegment === seg.id;
              return (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => selectSegment(seg.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-left transition-colors ${
                    isActive
                      ? 'border-[#5368EA] bg-[#DDEBFF]/35 text-[#171A2E]'
                      : 'border-[#E9EAF2] bg-[#FAFBFF] hover:bg-white text-[#171A2E]'
                  }`}
                >
                  <span
                    className={`text-xs font-semibold ${
                      isActive ? 'text-[#5368EA]' : 'text-[#171A2E]'
                    }`}
                  >
                    {seg.label}
                  </span>
                  <span
                    className={`text-[11px] font-bold whitespace-nowrap ${
                      seg.id === 'waou_email'
                        ? 'text-[#5368EA] bg-white px-2 py-0.5 rounded-full border border-[#E9EAF2]'
                        : 'text-[#5368EA]'
                    }`}
                  >
                    {seg.scoreText}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* CENTRE COLUMN: INDEPENDENTLY SCROLLABLE WORKING AREA + COMMON BOTTOM-LEFT BACK */}
        <main className="flex-1 min-w-0 lg:h-full lg:overflow-y-auto pr-0.5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            {activeSegment === 'pitch_deck' && (
              <PitchDeckWorkspace
                library={pitchDeckLibrary}
                onLibraryChange={setPitchDeckLibrary}
              />
            )}

            {activeSegment === 'concept_note' && (
              <ConceptNoteView
                conceptNoteEval={conceptNoteEval}
                onSave={(sections) => patchWorkspace({ conceptNoteSections: sections })}
                saving={savingWorkspace}
              />
            )}

            {activeSegment === 'website_eval' && (
              <WebsiteEvaluationView
                websiteEval={websiteEval}
                onSave={(payload) => patchWorkspace({ websiteEval: payload })}
                saving={savingWorkspace}
              />
            )}

            {activeSegment === 'financial_forecast' && (
              <FinancialForecastView
                financialForecast={financialForecast}
                onSave={(sections) => patchWorkspace({ financialForecastSections: sections })}
                saving={savingWorkspace}
              />
            )}

            {activeSegment === 'tentative_valuation' && (
              <TentativeValuationView
                tentativeValuation={tentativeValuation}
                onSave={(sections) => patchWorkspace({ tentativeValuationSections: sections })}
                saving={savingWorkspace}
              />
            )}

            {activeSegment === 'due_diligence' && (
              <DueDiligenceView
                uploads={dueDiligenceUploads}
                evaluation={dueDiligenceEval}
                onSaveItem={handleSaveDdItem}
                onEvaluate={handleEvaluateDd}
                evaluating={evaluatingDd}
              />
            )}

            {activeSegment === 'mock_interview' && (
              <MockInterviewView
                mockInterview={mockInterview}
                onSave={(payload) =>
                  patchWorkspace({
                    mockInterview: payload as {
                      hasGiven?: boolean | null;
                      feedback?: string;
                      answers?: Record<string, MockInterviewAnswerRecord>;
                      evaluateAnswers?: boolean;
                    },
                  })
                }
                saving={savingWorkspace}
              />
            )}

            {activeSegment === 'waou_email' && (
              <WaouEmailOutlookView
                outreach={outreach}
                onSubmitOutreach={(entry) => patchWorkspace({ outreachEntry: entry })}
                saving={savingWorkspace}
                contextSummary={{
                  companyName: user?.companyName || '',
                  oneLiner: user?.companyDetails || '',
                  selectedDeckLabel: selectedDeck?.label || 'No Deck Selected',
                  pitchScore: frsBreakdown.pitchDeck,
                  conceptScore: frsBreakdown.conceptNote,
                  financialScore: frsBreakdown.financialForecast,
                  valuationScore: frsBreakdown.tentativeValuation,
                  dueDiligenceScore: frsBreakdown.dueDiligence,
                  fundAsk: selectedDeck?.sections?.fund_ask?.acceptedText || '',
                }}
              />
            )}
          </div>

          {/* COMMON BOTTOM-LEFT BACK CONTROL */}
          <div className="pt-2 pb-4 flex items-center justify-start">
            <button
              type="button"
              onClick={handleCommonBack}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569] hover:text-[#171A2E] px-3.5 py-2 rounded-xl border border-[#E9EAF2] bg-white hover:bg-[#FAFBFF] shadow-xs transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back
            </button>
          </div>
        </main>

        {/* RIGHT COLUMN: ANCHORED INTERNAL TEAM CHAT (CLOSABLE) + RESIZABLE DIVIDER + EXISTING AI ASSISTANT */}
        <aside
          ref={rightColRef}
          className="w-full lg:w-80 flex-shrink-0 lg:h-full flex flex-col gap-2"
        >
          {!chatOpen && (
            <button
              type="button"
              onClick={() => setChatOpen(true)}
              className="w-full rounded-xl border border-[#E9EAF2] bg-white px-3.5 py-2 text-xs font-semibold text-[#171A2E] hover:border-[#5368EA]/40 flex items-center justify-between flex-shrink-0"
            >
              <span className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#22C55E]" />
                Reopen Internal Team Chat
              </span>
              <span className="text-[11px] text-[#5368EA]">Open</span>
            </button>
          )}

          {chatOpen && (
            <div
              style={{ height: `${chatHeightPct}%` }}
              className="bg-white rounded-2xl border border-[#E9EAF2] flex flex-col overflow-hidden min-h-[140px]"
            >
              <div className="px-4 py-2.5 border-b border-[#E9EAF2] bg-[#FAFBFF] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-[#22C55E]" />
                  <h3 className="text-xs font-semibold text-[#171A2E]">Internal Team Chat</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setChatOpen(false)}
                  aria-label="Close Internal Team Chat"
                  className="p-1 text-[#68738A] hover:text-[#171A2E] rounded"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-[#FAFBFF]/50">
                {groupMessages.length === 0 ? (
                  <p className="text-[11px] text-[#68738A] text-center py-4">
                    Internal team messages appear here.
                  </p>
                ) : (
                  groupMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className="bg-emerald-50 border border-emerald-100 rounded-xl px-3 py-2 text-xs"
                    >
                      <div className="font-semibold text-emerald-900 text-[11px]">
                        {msg.senderName}
                      </div>
                      <div className="text-[#171A2E] mt-0.5">{msg.text}</div>
                    </div>
                  ))
                )}
              </div>

              <form
                onSubmit={handleSendGroupMessage}
                className="p-2 border-t border-[#E9EAF2] flex items-center gap-2 bg-white"
              >
                <input
                  type="text"
                  value={groupInput}
                  onChange={(e) => setGroupInput(e.target.value)}
                  placeholder="Message team..."
                  className="flex-1 px-3 py-1.5 rounded-full border border-[#E9EAF2] bg-[#FAFBFF] text-xs focus:outline-none focus:border-[#5368EA]"
                />
                <button
                  type="submit"
                  disabled={sendingGroup}
                  className="p-2 rounded-full bg-[#22C55E] text-white hover:bg-[#16A34A] disabled:opacity-60"
                  aria-label="Send team message"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          )}

          {/* DRAGGABLE DIVIDER WHEN BOTH PANELS ARE OPEN */}
          {chatOpen && (
            <div
              onMouseDown={() => setResizingPanels(true)}
              role="separator"
              aria-orientation="horizontal"
              title="Drag to resize Internal Team Chat and AI Assistant"
              className="hidden lg:flex items-center justify-center h-2.5 cursor-row-resize text-[#94A3B8] hover:text-[#5368EA] select-none flex-shrink-0"
            >
              <GripHorizontal className="w-4 h-4" />
            </div>
          )}

          {/* EXISTING AI ASSISTANT (EXPANDS WHEN CHAT IS CLOSED) */}
          <div
            style={chatOpen ? { height: `${100 - chatHeightPct}%` } : undefined}
            className={`bg-white rounded-2xl border border-[#E9EAF2] flex flex-col overflow-hidden min-h-[160px] ${
              !chatOpen ? 'flex-1' : ''
            }`}
          >
            <div className="px-4 py-2.5 border-b border-[#E9EAF2] bg-[#FAFBFF] flex items-center gap-2">
              <Bot className="w-4 h-4 text-[#5368EA]" />
              <h3 className="text-xs font-semibold text-[#171A2E]">AI Assistant</h3>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-[#FAFBFF]/50">
              {assistantMessages.length === 0 ? (
                <p className="text-[11px] text-[#68738A] text-center py-4">
                  Ask the AI Assistant about your pitch deck or FRS.
                </p>
              ) : (
                assistantMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-xl px-3 py-2 text-xs ${
                      msg.senderRole === 'user'
                        ? 'bg-[#DDEBFF]/60 text-[#171A2E] ml-4'
                        : 'bg-white border border-[#E9EAF2] text-[#171A2E] mr-4'
                    }`}
                  >
                    <div className="font-semibold text-[11px] text-[#5368EA]">
                      {msg.senderName}
                    </div>
                    <div className="mt-0.5 leading-relaxed">{msg.text}</div>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={handleSendAssistantMessage}
              className="p-2 border-t border-[#E9EAF2] flex items-center gap-2 bg-white"
            >
              <input
                type="text"
                value={assistantInput}
                onChange={(e) => setAssistantInput(e.target.value)}
                placeholder="Ask AI Assistant..."
                className="flex-1 px-3 py-1.5 rounded-full border border-[#E9EAF2] bg-[#FAFBFF] text-xs focus:outline-none focus:border-[#5368EA]"
              />
              <button
                type="submit"
                disabled={sendingAssistant}
                className="p-2 rounded-full bg-[#5368EA] text-white hover:bg-[#4358d6] disabled:opacity-60"
                aria-label="Ask AI Assistant"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </aside>
      </div>

      {/* PERSONAL PROFILE MODAL (MAX 5 MB PICTURE) */}
      {profileModal === 'personal' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#171A2E]/30 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-[#E9EAF2] w-full max-w-md p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#171A2E]">Personal Profile</h3>
              <button
                type="button"
                onClick={() => setProfileModal(null)}
                className="p-1 text-[#68738A] hover:text-[#171A2E]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {profileError && (
              <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{profileError}</span>
              </div>
            )}
            <form onSubmit={handleSavePersonalProfile} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#171A2E] mb-1">
                  Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editFullName}
                  onChange={(e) => setEditFullName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E9EAF2] bg-[#FAFBFF] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#171A2E] mb-1">
                  LinkedIn Profile <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editLinkedin}
                  onChange={(e) => setEditLinkedin(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E9EAF2] bg-[#FAFBFF] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#171A2E] mb-1">
                  Mobile Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editMobile}
                  onChange={(e) => setEditMobile(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E9EAF2] bg-[#FAFBFF] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#171A2E] mb-1">
                  Email Address <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E9EAF2] bg-[#FAFBFF] text-sm"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-[#171A2E]">
                    Personal Profile Picture
                  </label>
                  <span className="text-[11px] font-medium text-[#68738A]">Max file size: 5 MB</span>
                </div>
                {editPersonalAvatarUrl && (
                  <div className="mb-2 flex items-center gap-2.5">
                    <Image
                      src={editPersonalAvatarUrl}
                      alt="Personal Profile Picture"
                      width={36}
                      height={36}
                      className="w-9 h-9 rounded-full object-cover border border-[#E9EAF2]"
                    />
                    <span className="text-[11px] text-[#68738A]">Saved profile picture</span>
                  </div>
                )}
                <input
                  type="file"
                  accept=".png,.jpg,.jpeg,image/png,image/jpeg"
                  onChange={(e) => {
                    setProfileError(null);
                    const file = e.target.files?.[0];
                    if (!file) return;
                    if (!isAllowedLogoFile(file)) {
                      e.target.value = '';
                      setProfileError('Unsupported image format. Please upload PNG, JPG, or JPEG.');
                      return;
                    }
                    if (file.size > MAX_AVATAR_BYTES) {
                      e.target.value = '';
                      setProfileError('Personal profile picture must be 5 MB or smaller.');
                      return;
                    }
                    const reader = new FileReader();
                    reader.onload = () => {
                      if (typeof reader.result === 'string') {
                        setEditPersonalAvatarUrl(reader.result);
                      }
                    };
                    reader.readAsDataURL(file);
                  }}
                  className="w-full text-xs text-[#68738A]"
                />
              </div>
              <button
                type="submit"
                disabled={savingProfile}
                className="w-full btn-waou-gradient py-2.5 text-xs"
              >
                {savingProfile ? 'Saving...' : 'Save Personal Profile'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* COMPANY PROFILE MODAL (BUSINESS ONE-LINER) */}
      {profileModal === 'company' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#171A2E]/30 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-[#E9EAF2] w-full max-w-md p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#171A2E]">Company Profile</h3>
              <button
                type="button"
                onClick={() => setProfileModal(null)}
                className="p-1 text-[#68738A] hover:text-[#171A2E]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {profileError && (
              <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{profileError}</span>
              </div>
            )}
            <form onSubmit={handleSaveCompanyProfile} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#171A2E] mb-1">
                  Company Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editCompanyName}
                  onChange={(e) => setEditCompanyName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E9EAF2] bg-[#FAFBFF] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#171A2E] mb-1">
                  Business One-Liner <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={editCompanyDetails}
                  onChange={(e) => setEditCompanyDetails(e.target.value)}
                  placeholder="Briefly describe about your company under 150 words."
                  className="w-full px-3 py-2 rounded-xl border border-[#E9EAF2] bg-[#FAFBFF] text-sm text-[#171A2E] placeholder:text-[#94A3B8]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#171A2E] mb-1">
                  Do you have a website? <span className="text-red-500">*</span>
                </label>
                <div className="flex gap-2 mb-2">
                  <button
                    type="button"
                    onClick={() => setEditHasWebsite(true)}
                    className={`flex-1 py-1.5 rounded-lg border text-xs font-semibold ${
                      editHasWebsite === true
                        ? 'border-[#5368EA] bg-[#DDEBFF]/50 text-[#5368EA]'
                        : 'border-[#E9EAF2] bg-[#FAFBFF] text-[#68738A]'
                    }`}
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditHasWebsite(false);
                      setEditWebsiteUrl('');
                    }}
                    className={`flex-1 py-1.5 rounded-lg border text-xs font-semibold ${
                      editHasWebsite === false
                        ? 'border-[#5368EA] bg-[#DDEBFF]/50 text-[#5368EA]'
                        : 'border-[#E9EAF2] bg-[#FAFBFF] text-[#68738A]'
                    }`}
                  >
                    No
                  </button>
                </div>
                {editHasWebsite === true && (
                  <div>
                    <label className="block text-xs font-medium text-[#171A2E] mb-1">
                      Website URL <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={editWebsiteUrl}
                      onChange={(e) => setEditWebsiteUrl(e.target.value)}
                      placeholder="https://example.com or www.example.com"
                      className="w-full px-3 py-2 rounded-xl border border-[#E9EAF2] bg-[#FAFBFF] text-sm"
                    />
                  </div>
                )}
              </div>
              <div>
                <label className="block text-xs font-medium text-[#171A2E] mb-1">
                  Do you have a company logo? <span className="text-red-500">*</span>
                </label>
                <div className="flex gap-2 mb-2">
                  <button
                    type="button"
                    onClick={() => setEditHasLogo(true)}
                    className={`flex-1 py-1.5 rounded-lg border text-xs font-semibold ${
                      editHasLogo === true
                        ? 'border-[#5368EA] bg-[#DDEBFF]/50 text-[#5368EA]'
                        : 'border-[#E9EAF2] bg-[#FAFBFF] text-[#68738A]'
                    }`}
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditHasLogo(false);
                      setEditCompanyLogoUrl('');
                    }}
                    className={`flex-1 py-1.5 rounded-lg border text-xs font-semibold ${
                      editHasLogo === false
                        ? 'border-[#5368EA] bg-[#DDEBFF]/50 text-[#5368EA]'
                        : 'border-[#E9EAF2] bg-[#FAFBFF] text-[#68738A]'
                    }`}
                  >
                    No
                  </button>
                </div>
                {editHasLogo === true && (
                  <>
                    <label className="block text-xs font-medium text-[#171A2E] mb-1">
                      Upload Company Logo (PNG, JPG, JPEG) <span className="text-red-500">*</span>
                    </label>
                    {editCompanyLogoUrl && (
                      <div className="mb-2 flex items-center gap-2.5">
                        <Image
                          src={editCompanyLogoUrl}
                          alt="Saved Company Logo"
                          width={36}
                          height={36}
                          className="w-9 h-9 rounded-lg object-cover border border-[#E9EAF2]"
                        />
                        <span className="text-[11px] text-[#68738A]">Saved company logo</span>
                      </div>
                    )}
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,image/png,image/jpeg"
                      onChange={(e) => {
                        setProfileError(null);
                        const file = e.target.files?.[0];
                        if (!file) return;
                        if (!isAllowedLogoFile(file)) {
                          e.target.value = '';
                          setProfileError('Unsupported logo format. Please upload PNG, JPG, or JPEG.');
                          return;
                        }
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result === 'string') {
                            setEditCompanyLogoUrl(reader.result);
                          }
                        };
                        reader.readAsDataURL(file);
                      }}
                      className="w-full text-xs text-[#68738A]"
                    />
                  </>
                )}
              </div>
              <button
                type="submit"
                disabled={savingProfile}
                className="w-full btn-waou-gradient py-2.5 text-xs"
              >
                {savingProfile ? 'Saving...' : 'Save Company Profile'}
              </button>
            </form>
          </div>
        </div>
      )}

      <AddTeamDetailsModal
        open={teamModalOpen}
        onClose={() => setTeamModalOpen(false)}
        existingInvites={teamInvites}
        onInvitesUpdated={(invites) => setTeamInvites(invites)}
      />
    </div>
  );
}
