'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  Upload,
  CheckCircle2,
  AlertCircle,
  Loader2,
  LogOut,
  Sparkles,
  Users,
  Search,
  Layers,
  Plus,
  Trash2,
  Mail,
  Wand2,
  X,
  Send,
  MessageSquare,
  Bot,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  UserPlus,
} from 'lucide-react';
import { isValidWebsiteUrl, isAllowedLogoFile, isAllowedDeckFile } from '@/lib/validation';
import FrsMeter from '@/components/FrsMeter';
import AddTeamDetailsModal from '@/components/AddTeamDetailsModal';
import {
  GuidedPitchDeckReview,
  ConceptNoteView,
  WebsiteEvaluationView,
  FinancialValuationView,
  DueDiligenceView,
  MockInterviewView,
  WaouEmailOutlookView,
} from '@/components/WorkflowBlocks';
import {
  PITCH_DECK_SECTIONS,
  CONCEPT_NOTE_SECTIONS,
  FINANCIAL_VALUATION_SECTIONS,
} from '@/lib/iteration4Data';
import type {
  TeamInviteRecord,
  WebsiteEvalState,
  DueDiligenceUploadRecord,
  DueDiligenceEvalResult,
  MockInterviewState,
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
  stage?: string;
}

interface FrsArea {
  id: string;
  name: string;
  score: number;
  maxScore: number;
  status: 'complete' | 'issue';
  missingInfo: string;
  suggestedImprovement: string;
  generatedContent: string;
  approvedContent?: string;
}

interface FrsState {
  fileName?: string;
  extractedCompanyName?: string;
  overallScore: number;
  errorCount: number;
  areas: FrsArea[];
  updatedAt: string;
}

interface TeamAdvisorMember {
  id: string;
  name: string;
  linkedinProfile: string;
  role: string;
  email: string;
  invited: boolean;
  inviteStatus?: string;
}

interface CompetitorItem {
  name: string;
  url: string;
  offeringSummary: string;
  positioning: string;
}

interface StrategyState {
  gtmStrategy: string;
  revenueModel: string;
  stageSlides: string;
  teamAdvisors: TeamAdvisorMember[];
  hasLogo: boolean | null;
  closingLogoUrl?: string;
  competitors: CompetitorItem[];
  improvedSolutionSlide?: string;
  changeUspMoat: boolean | null;
  uspMoatContent?: string;
  generatedSlides: {
    competitorAnalysis?: string;
    tamSamSom?: string;
    businessModelUnitEconomics?: string;
  };
}

export default function StartupDashboardPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [user, setUser] = useState<StartupUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState<'frs' | 'strategy' | 'competitors'>('frs');

  // Iteration 4: 7-block left sidebar + workspace state
  type WorkflowBlockId =
    | 'pitch_deck'
    | 'concept_note'
    | 'website_eval'
    | 'financial_valuation'
    | 'due_diligence'
    | 'mock_interview'
    | 'waou_email';

  const [activeBlock, setActiveBlock] = useState<WorkflowBlockId>('pitch_deck');
  const [expandedBlock, setExpandedBlock] = useState<WorkflowBlockId | null>('pitch_deck');
  const [teamModalOpen, setTeamModalOpen] = useState(false);
  const [teamInvites, setTeamInvites] = useState<TeamInviteRecord[]>([]);
  const [pitchDeckSections, setPitchDeckSections] = useState<Record<string, string>>({});
  const [guidedReviewStep, setGuidedReviewStep] = useState<number | null>(null);
  const [conceptNote, setConceptNote] = useState<Record<string, string>>({});
  const [websiteEval, setWebsiteEval] = useState<WebsiteEvalState>({
    hasWebsite: null,
    websiteUrl: '',
    websiteCreationNotes: '',
  });
  const [financialValuation, setFinancialValuation] = useState<Record<string, string>>({});
  const [dueDiligenceUploads, setDueDiligenceUploads] = useState<
    Record<string, DueDiligenceUploadRecord>
  >({});
  const [dueDiligenceEval, setDueDiligenceEval] = useState<DueDiligenceEvalResult | null>(null);
  const [mockInterview, setMockInterview] = useState<MockInterviewState>({
    hasGiven: null,
    feedback: '',
    practiceNotes: '',
  });
  const [outreach, setOutreach] = useState<OutreachEmailRecord[]>([]);
  const [savingWorkspace, setSavingWorkspace] = useState(false);
  const [evaluatingDd, setEvaluatingDd] = useState(false);

  // Top-right profile modals state
  const [profileModal, setProfileModal] = useState<'personal' | 'company' | null>(null);
  const [editFullName, setEditFullName] = useState('');
  const [editLinkedin, setEditLinkedin] = useState('');
  const [editMobile, setEditMobile] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPersonalAvatarUrl, setEditPersonalAvatarUrl] = useState('');
  const [editCompanyName, setEditCompanyName] = useState('');
  const [editCompanyDetails, setEditCompanyDetails] = useState('');
  const [editWebsiteUrl, setEditWebsiteUrl] = useState('');
  const [editCompanyLogoUrl, setEditCompanyLogoUrl] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Right Panel: Internal Group Chat & AI Assistant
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

  // Pitch Deck Upload & FRS
  const [frs, setFrs] = useState<FrsState | null>(null);
  const [uploadingDeck, setUploadingDeck] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);
  const [editableFix, setEditableFix] = useState('');
  const [applyingFix, setApplyingFix] = useState(false);

  // Strategy Workflow (5-step sequence ONLY: GTM, Revenue Model, Stage Slides, Team & Advisors, Closing Slide)
  const [strategy, setStrategy] = useState<StrategyState>({
    gtmStrategy: '',
    revenueModel: '',
    stageSlides: '',
    teamAdvisors: [],
    hasLogo: null,
    competitors: [],
    changeUspMoat: null,
    generatedSlides: {},
  });
  const [strategyStep, setStrategyStep] = useState<number>(1);
  const [stage, setStage] = useState('Seed');
  const [savingStrategy, setSavingStrategy] = useState(false);
  const [strategySavedMsg, setStrategySavedMsg] = useState<string | null>(null);

  // Team & Advisors invite form
  const [memberName, setMemberName] = useState('');
  const [memberLinkedin, setMemberLinkedin] = useState('');
  const [memberRole, setMemberRole] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [sendInvite, setSendInvite] = useState(true);
  const [inviting, setInviting] = useState(false);
  const [inviteMsg, setInviteMsg] = useState<string | null>(null);

  // Closing Slide Logo generation
  const [generatingLogo, setGeneratingLogo] = useState(false);

  // Competitor Analysis (3 to 15 competitors)
  const [competitorInputs, setCompetitorInputs] = useState<Array<{ name: string; url: string }>>([
    { name: '', url: '' },
    { name: '', url: '' },
    { name: '', url: '' },
  ]);
  const [analyzingCompetitors, setAnalyzingCompetitors] = useState(false);
  const [competitorError, setCompetitorError] = useState<string | null>(null);
  const [proposedUsp, setProposedUsp] = useState('');
  const [uspSavedMsg, setUspSavedMsg] = useState<string | null>(null);
  const [showTractionHidden, setShowTractionHidden] = useState(false); // Hidden by default

  useEffect(() => {
    async function loadWorkspace() {
      try {
        const meRes = await fetch('/api/auth/me');
        if (!meRes.ok) {
          router.push('/auth/startup/login');
          return;
        }
        const meData = await meRes.json();
        if (!meData.user) {
          router.push('/auth/startup/login');
          return;
        }
        if (meData.user.role !== 'startup') {
          router.push(meData.user.role === 'investor' ? '/dashboard/investor' : '/dashboard/enabler');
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
        setEditWebsiteUrl(meData.user.websiteUrl || '');
        setEditCompanyLogoUrl(meData.user.companyLogoUrl || '');
        if (meData.user.stage) setStage(meData.user.stage);

        const params = new URLSearchParams(window.location.search);
        const tabParam = params.get('tab');
        if (tabParam === 'strategy' || tabParam === 'frs' || tabParam === 'competitors') {
          setActiveSection(tabParam);
        }

        const [frsRes, stratRes, groupRes, assistantRes, workspaceRes, ddRes] = await Promise.all([
          fetch('/api/deck/evaluate'),
          fetch('/api/strategy'),
          fetch('/api/chat/group'),
          fetch('/api/chat/assistant'),
          fetch('/api/workspace'),
          fetch('/api/due-diligence'),
        ]);

        if (workspaceRes.ok) {
          const wsData = await workspaceRes.json();
          if (wsData.pitchDeckSections) setPitchDeckSections(wsData.pitchDeckSections);
          if (wsData.conceptNote) setConceptNote(wsData.conceptNote);
          if (wsData.websiteEval) setWebsiteEval(wsData.websiteEval);
          if (wsData.financialValuation) setFinancialValuation(wsData.financialValuation);
          if (wsData.mockInterview) setMockInterview(wsData.mockInterview);
          if (Array.isArray(wsData.outreach)) setOutreach(wsData.outreach);
          if (Array.isArray(wsData.teamInvites)) setTeamInvites(wsData.teamInvites);
        }

        if (ddRes.ok) {
          const ddData = await ddRes.json();
          if (ddData.uploads) setDueDiligenceUploads(ddData.uploads);
          if (ddData.evaluation) setDueDiligenceEval(ddData.evaluation);
        }

        if (groupRes.ok) {
          const gData = await groupRes.json();
          setGroupMessages(gData.messages || []);
        }
        if (assistantRes.ok) {
          const aData = await assistantRes.json();
          setAssistantMessages(aData.messages || []);
        }

        if (frsRes.ok) {
          const frsData = await frsRes.json();
          const savedLocal = localStorage.getItem(`waou_frs_${meData.user.id}`);
          const resolvedFrs: FrsState | null =
            frsData.frs || (savedLocal ? (JSON.parse(savedLocal) as FrsState) : null);
          if (resolvedFrs) {
            setFrs(resolvedFrs);
            const firstIssue = resolvedFrs.areas.find((a) => a.status === 'issue');
            if (firstIssue) {
              setSelectedIssueId(firstIssue.id);
              setEditableFix(firstIssue.generatedContent);
            }
          }
        }

        if (stratRes.ok) {
          const stratData = await stratRes.json();
          if (stratData.strategy) {
            setStrategy(stratData.strategy);
            if (stratData.strategy.uspMoatContent) {
              setProposedUsp(stratData.strategy.uspMoatContent);
            }
          }
        }
      } catch {
        router.push('/auth/startup/login');
      } finally {
        setLoading(false);
      }
    }
    loadWorkspace();
  }, [router]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/');
    router.refresh();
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

  const handleSavePersonalProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);

    if (!editFullName.trim()) {
      setProfileError('Name is required.');
      return;
    }
    if (!editLinkedin.trim()) {
      setProfileError('LinkedIn Profile is required.');
      return;
    }
    if (!editMobile.trim()) {
      setProfileError('Mobile Number is required.');
      return;
    }
    if (!editEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editEmail.trim())) {
      setProfileError('Please enter a valid Email Address.');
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

    if (editWebsiteUrl.trim() && !isValidWebsiteUrl(editWebsiteUrl)) {
      setProfileError('Please enter a valid Website URL (e.g. https://example.com or www.example.com).');
      return;
    }

    setSavingProfile(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: editCompanyName,
          companyDetails: editCompanyDetails,
          hasWebsite: Boolean(editWebsiteUrl.trim()),
          websiteUrl: editWebsiteUrl,
          companyLogoUrl: editCompanyLogoUrl,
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

  // Automatic file upload handler — validates PDF/PPT and extracts text client-side
  const uploadDeckFile = async (file: File) => {
    setUploadError(null);
    if (!isAllowedDeckFile(file)) {
      setUploadError('Unsupported file format. Please upload a PDF or PPT pitch deck.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    setUploadingDeck(true);
    try {
      const arrayBuffer = await file.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      let raw = '';
      // Decode up to first 4MB of bytes safely for text extraction
      const limit = Math.min(bytes.length, 4 * 1024 * 1024);
      for (let i = 0; i < limit; i++) {
        raw += String.fromCharCode(bytes[i]);
      }

      const parenStrings: string[] = [];
      const parenRegex = /\(([^()\\]{2,140})\)/g;
      let match: RegExpExecArray | null;
      while ((match = parenRegex.exec(raw)) !== null && parenStrings.length < 1800) {
        const cleaned = match[1].replace(/[^\x20-\x7E]/g, ' ').trim();
        if (cleaned.length >= 2 && /[a-zA-Z0-9]{2,}/.test(cleaned)) {
          parenStrings.push(cleaned);
        }
      }

      let extractedText = parenStrings.join(' ');
      if (extractedText.length < 80) {
        const asciiRuns = raw.match(/[A-Za-z0-9 ,.%$₹:;\-/]{5,}/g) || [];
        extractedText = asciiRuns.slice(0, 900).join(' ');
      }

      const res = await fetch('/api/deck/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: file.name,
          extractedText: extractedText.slice(0, 18000),
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error(`Upload failed with server status ${res.status}. Please try again.`);
      }

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed.');

      setFrs(data.frs);
      if (user?.id && data.frs) {
        localStorage.setItem(`waou_frs_${user.id}`, JSON.stringify(data.frs));
      }
      if (data.extractedProfile) {
        setUser((prev) =>
          prev
            ? {
                ...prev,
                companyName: data.extractedProfile.companyName,
                companyLogoUrl: data.extractedProfile.companyLogoUrl,
              }
            : prev
        );
      }
      const firstIssue = (data.frs.areas as FrsArea[]).find((a) => a.status === 'issue');
      if (firstIssue) {
        setSelectedIssueId(firstIssue.id);
        setEditableFix(firstIssue.generatedContent);
      } else {
        setSelectedIssueId(null);
      }
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : 'Unable to evaluate pitch deck.');
    } finally {
      setUploadingDeck(false);
    }
  };

  const handleSelectIssue = (area: FrsArea) => {
    setSelectedIssueId(area.id);
    setEditableFix(area.approvedContent || area.generatedContent);
  };

  const handleApproveFix = async () => {
    if (!selectedIssueId) return;
    setApplyingFix(true);
    try {
      const res = await fetch('/api/deck/evaluate', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          areaId: selectedIssueId,
          approvedContent: editableFix,
          fallbackFrs: frs,
        }),
      });
      const data = await res.json();
      if (res.ok && data.frs) {
        setFrs(data.frs);
        if (user?.id) {
          localStorage.setItem(`waou_frs_${user.id}`, JSON.stringify(data.frs));
        }
        // Automatically advance to the next remaining issue (one by one)
        const nextIssue = (data.frs.areas as FrsArea[]).find((a) => a.status === 'issue');
        if (nextIssue) {
          setSelectedIssueId(nextIssue.id);
          setEditableFix(nextIssue.generatedContent);
        } else {
          setSelectedIssueId(null);
        }
      }
    } finally {
      setApplyingFix(false);
    }
  };

  const handleSaveStrategyStep = async () => {
    setSavingStrategy(true);
    setStrategySavedMsg(null);
    try {
      const res = await fetch('/api/strategy', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gtmStrategy: strategy.gtmStrategy,
          revenueModel: strategy.revenueModel,
          stageSlides: strategy.stageSlides,
          stage,
          hasLogo: strategy.hasLogo,
        }),
      });
      const data = await res.json();
      if (res.ok && data.strategy) {
        setStrategy(data.strategy);
        setStrategySavedMsg('Saved.');
      }
    } finally {
      setSavingStrategy(false);
    }
  };

  const handleInviteMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviting(true);
    setInviteMsg(null);
    try {
      const res = await fetch('/api/team/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: memberName,
          linkedinProfile: memberLinkedin,
          role: memberRole,
          email: memberEmail,
          sendInvite,
        }),
      });
      const data = await res.json();
      if (res.ok && data.strategy) {
        setStrategy(data.strategy);
        setInviteMsg(data.member?.inviteStatus || 'Team member added.');
        setMemberName('');
        setMemberLinkedin('');
        setMemberRole('');
        setMemberEmail('');
      }
    } finally {
      setInviting(false);
    }
  };

  const handleLogoChoice = async (hasExistingLogo: boolean) => {
    setStrategy((prev) => ({ ...prev, hasLogo: hasExistingLogo }));
    await fetch('/api/strategy', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hasLogo: hasExistingLogo }),
    });
  };

  const handleGenerateAiLogo = async () => {
    setGeneratingLogo(true);
    try {
      const res = await fetch('/api/logo/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ companyName: user?.companyName || 'WaoU Venture' }),
      });
      const data = await res.json();
      if (res.ok && data.logoUrl) {
        setUser((prev) => (prev ? { ...prev, companyLogoUrl: data.logoUrl } : prev));
        if (data.strategy) setStrategy(data.strategy);
      }
    } finally {
      setGeneratingLogo(false);
    }
  };

  const handleAnalyzeCompetitors = async (e: React.FormEvent) => {
    e.preventDefault();
    setCompetitorError(null);
    setAnalyzingCompetitors(true);
    try {
      const res = await fetch('/api/competitors/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ competitors: competitorInputs }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Analysis failed.');
      if (data.strategy) setStrategy(data.strategy);
      if (data.proposedUspMoat) setProposedUsp(data.proposedUspMoat);
    } catch (err: unknown) {
      setCompetitorError(err instanceof Error ? err.message : 'Unable to analyze competitors.');
    } finally {
      setAnalyzingCompetitors(false);
    }
  };

  const handleUspMoatDecision = async (shouldChange: boolean) => {
    setUspSavedMsg(null);
    const res = await fetch('/api/competitors/analyze', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        changeUspMoat: shouldChange,
        uspMoatContent: proposedUsp,
      }),
    });
    const data = await res.json();
    if (res.ok && data.strategy) {
      setStrategy(data.strategy);
      setUspSavedMsg(
        shouldChange
          ? 'Updated USP & Moat applied to your solution profile.'
          : 'Existing USP & Moat retained.'
      );
    }
  };

  const handleSavePitchSection = async (sectionId: string, value: string) => {
    setSavingWorkspace(true);
    try {
      const updated = { ...pitchDeckSections, [sectionId]: value };
      setPitchDeckSections(updated);
      await fetch('/api/workspace', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pitchDeckSections: { [sectionId]: value } }),
      });
    } finally {
      setSavingWorkspace(false);
    }
  };

  const handleSaveConceptNote = async (updated: Record<string, string>) => {
    setSavingWorkspace(true);
    try {
      const res = await fetch('/api/workspace', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conceptNote: updated }),
      });
      if (res.ok) {
        const data = await res.json();
        setConceptNote(data.conceptNote || updated);
      }
    } finally {
      setSavingWorkspace(false);
    }
  };

  const handleSaveWebsiteEval = async (updated: WebsiteEvalState) => {
    setSavingWorkspace(true);
    try {
      const res = await fetch('/api/workspace', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ websiteEval: updated }),
      });
      if (res.ok) {
        const data = await res.json();
        setWebsiteEval(data.websiteEval || updated);
      }
    } finally {
      setSavingWorkspace(false);
    }
  };

  const handleSaveFinancialValuation = async (updated: Record<string, string>) => {
    setSavingWorkspace(true);
    try {
      const res = await fetch('/api/workspace', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ financialValuation: updated }),
      });
      if (res.ok) {
        const data = await res.json();
        setFinancialValuation(data.financialValuation || updated);
      }
    } finally {
      setSavingWorkspace(false);
    }
  };

  const handleUploadDdItem = async (itemId: string, fileName: string) => {
    const res = await fetch('/api/due-diligence', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ itemId, fileName }),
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

  const handleSaveMockInterview = async (updated: MockInterviewState) => {
    setSavingWorkspace(true);
    try {
      const res = await fetch('/api/workspace', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mockInterview: updated }),
      });
      if (res.ok) {
        const data = await res.json();
        setMockInterview(data.mockInterview || updated);
      }
    } finally {
      setSavingWorkspace(false);
    }
  };

  const handleSubmitOutreach = async (entry: {
    investorName: string;
    investorFirm: string;
    investorEmail: string;
    subject: string;
    body: string;
  }) => {
    setSavingWorkspace(true);
    try {
      const res = await fetch('/api/workspace', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ outreachEntry: entry }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit outreach.');
      }
      setOutreach(data.outreach || []);
    } finally {
      setSavingWorkspace(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFBFF] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[#5368EA]" />
      </div>
    );
  }

  const activeIssue = frs?.areas.find((a) => a.id === selectedIssueId) || null;

  return (
    <div className="min-h-screen bg-[#FAFBFF] text-[#171A2E] flex flex-col">
      {/* Header */}
      <header className="relative bg-white border-b border-[#E9EAF2] px-4 sm:px-8 h-16 flex items-center justify-between sticky top-0 z-30">
        {/* TOP-LEFT: WaoU Fund Brand Logo (NEVER replaced by uploaded company logo) */}
        <div className="flex items-center flex-shrink-0 relative z-10">
          <Link href="/" className="flex items-center">
            <Image
              src="/waou-logo.png"
              alt="WaoU Fund"
              width={145}
              height={46}
              className="h-9 sm:h-10 w-auto object-contain"
              priority
            />
          </Link>
        </div>

        {/* EXACT HORIZONTAL CENTRE OF ENTIRE VIEWPORT INSIDE NAVBAR: [METER GRAPHIC] PES XX / 100 */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          {frs && (
            <div className="pointer-events-auto inline-flex items-center gap-2.5 px-4 py-1 rounded-full bg-[#FAFBFF] border border-[#E9EAF2] shadow-xs">
              <FrsMeter score={frs.overallScore} size="sm" />
              <span className="text-sm sm:text-base font-bold text-[#171A2E] tracking-tight whitespace-nowrap">
                PES <span className="text-[#5368EA] ml-1">{frs.overallScore} / 100</span>
              </span>
            </div>
          )}
        </div>

        {/* TOP-RIGHT PROFILE CONTROLS: ADD TEAM DETAILS, PERSONAL PROFILE & COMPANY PROFILE */}
        <div className="flex items-center gap-2 sm:gap-2.5 flex-shrink-0 relative z-10">
          <button
            type="button"
            onClick={() => setTeamModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#5368EA]/30 bg-[#DDEBFF]/40 hover:bg-[#DDEBFF]/70 text-xs font-semibold text-[#5368EA] transition-colors"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Add Team Details</span>
          </button>
          {/* Personal Profile */}
          <button
            type="button"
            onClick={() => {
              setProfileError(null);
              setProfileModal('personal');
            }}
            className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-full border border-[#E9EAF2] bg-[#FAFBFF] hover:bg-white hover:border-[#5368EA]/40 transition-colors"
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
              <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#5368EA] to-[#8069EA] text-white flex items-center justify-center text-[11px] font-semibold tracking-wide">
                {computeInitials(user?.fullName, 'P')}
              </span>
            )}
            <span className="hidden xl:inline text-xs font-medium text-[#171A2E]">
              Personal Profile
            </span>
          </button>

          {/* Company Profile */}
          <button
            type="button"
            onClick={() => {
              setProfileError(null);
              setProfileModal('company');
            }}
            className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-full border border-[#E9EAF2] bg-[#FAFBFF] hover:bg-white hover:border-[#5368EA]/40 transition-colors"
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
              <span className="w-7 h-7 rounded-full bg-[#171A2E] text-white flex items-center justify-center text-[11px] font-semibold tracking-wide">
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

      {/* THREE-PANEL WORKSPACE LAYOUT */}
      <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 flex flex-col lg:flex-row gap-6">
        {/* LEFT PANEL — EXACTLY 7 WORKFLOW BLOCKS */}
        <aside className="w-full lg:w-72 flex-shrink-0">
          <div className="bg-white rounded-2xl border border-[#E9EAF2] p-3.5 space-y-2">
            {(
              [
                {
                  id: 'pitch_deck' as const,
                  title: 'Pitch Deck Evaluation',
                  subItems: PITCH_DECK_SECTIONS.map((s) => s.label),
                },
                {
                  id: 'concept_note' as const,
                  title: 'Concept Note',
                  subItems: CONCEPT_NOTE_SECTIONS.map((s) => s.label),
                },
                {
                  id: 'website_eval' as const,
                  title: 'Website Evaluation',
                  subItems: ['Do You Have a Website?', 'Website Creation'],
                },
                {
                  id: 'financial_valuation' as const,
                  title: 'Financial Forecast and Tentative Valuation',
                  subItems: FINANCIAL_VALUATION_SECTIONS.map((s) => s.label),
                },
                {
                  id: 'due_diligence' as const,
                  title: 'Due Diligence',
                  subItems: [],
                },
                {
                  id: 'mock_interview' as const,
                  title: 'Mock Interview',
                  subItems: [],
                },
                {
                  id: 'waou_email' as const,
                  title: 'WaoU Email Outlook',
                  subItems: [],
                },
              ] as const
            ).map((block) => {
              const isActive = activeBlock === block.id;
              const isExpanded = expandedBlock === block.id;
              return (
                <div
                  key={block.id}
                  className={`rounded-xl border transition-colors ${
                    isActive
                      ? 'border-[#5368EA]/50 bg-[#DDEBFF]/25'
                      : 'border-[#E9EAF2] bg-[#FAFBFF]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveBlock(block.id);
                      if (block.id === 'pitch_deck') {
                        setActiveSection('frs');
                      }
                      setExpandedBlock((prev) =>
                        prev === block.id && block.subItems.length > 0 ? null : block.id
                      );
                    }}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2.5 text-left"
                  >
                    <span
                      className={`text-xs font-semibold ${
                        isActive ? 'text-[#5368EA]' : 'text-[#171A2E]'
                      }`}
                    >
                      {block.title}
                    </span>
                    {block.subItems.length > 0 &&
                      (isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5 text-[#68738A] flex-shrink-0" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-[#68738A] flex-shrink-0" />
                      ))}
                  </button>

                  {isExpanded && block.subItems.length > 0 && (
                    <div className="px-3 pb-2.5 space-y-1 border-t border-[#E9EAF2]/80 pt-2 max-h-56 overflow-y-auto">
                      {block.subItems.map((sub, idx) => (
                        <button
                          key={sub}
                          type="button"
                          onClick={() => {
                            setActiveBlock(block.id);
                            if (block.id === 'pitch_deck') {
                              setActiveSection('frs');
                              setGuidedReviewStep(idx);
                            }
                          }}
                          className="w-full text-left text-[11px] text-[#475569] hover:text-[#5368EA] py-0.5 truncate block"
                        >
                          {idx + 1}. {sub}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </aside>

        {/* CENTRE PANEL — MAIN WORKSPACE */}
        <main className="flex-1 min-w-0 space-y-6">
          {activeBlock === 'concept_note' && (
            <ConceptNoteView
              conceptNote={conceptNote}
              onSave={handleSaveConceptNote}
              saving={savingWorkspace}
              onBack={() => setActiveBlock('pitch_deck')}
            />
          )}

          {activeBlock === 'website_eval' && (
            <WebsiteEvaluationView
              websiteEval={websiteEval}
              onSave={handleSaveWebsiteEval}
              saving={savingWorkspace}
              onBack={() => setActiveBlock('pitch_deck')}
            />
          )}

          {activeBlock === 'financial_valuation' && (
            <FinancialValuationView
              financialValuation={financialValuation}
              onSave={handleSaveFinancialValuation}
              saving={savingWorkspace}
              onBack={() => setActiveBlock('pitch_deck')}
            />
          )}

          {activeBlock === 'due_diligence' && (
            <DueDiligenceView
              uploads={dueDiligenceUploads}
              evaluation={dueDiligenceEval}
              onUploadItem={handleUploadDdItem}
              onEvaluate={handleEvaluateDd}
              evaluating={evaluatingDd}
              onBack={() => setActiveBlock('pitch_deck')}
            />
          )}

          {activeBlock === 'mock_interview' && (
            <MockInterviewView
              mockInterview={mockInterview}
              onSave={handleSaveMockInterview}
              saving={savingWorkspace}
              onBack={() => setActiveBlock('pitch_deck')}
            />
          )}

          {activeBlock === 'waou_email' && (
            <WaouEmailOutlookView
              outreach={outreach}
              onSubmitOutreach={handleSubmitOutreach}
              saving={savingWorkspace}
              onBack={() => setActiveBlock('pitch_deck')}
            />
          )}

          {/* BLOCK 1: PITCH DECK EVALUATION & GUIDED REVIEW */}
          {activeBlock === 'pitch_deck' && activeSection === 'frs' && (
            <div className="space-y-6">
              {/* Pitch Deck Upload */}
              <div className="bg-white rounded-2xl border border-[#E9EAF2] p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                  <h1 className="text-xl font-semibold text-[#171A2E]">
                    Upload Your Pitch Deck
                  </h1>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => router.push('/onboarding/company-profile')}
                      className="btn-waou-outline px-3.5 py-2 text-xs font-semibold"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={() => setTeamModalOpen(true)}
                      className="btn-waou-outline px-3.5 py-2 text-xs font-semibold flex items-center gap-1.5"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      Add Team Details
                    </button>
                  </div>
                </div>

                {uploadError && (
                  <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{uploadError}</span>
                  </div>
                )}

                <label className="block border-2 border-dashed border-[#E9EAF2] hover:border-[#5368EA]/50 rounded-2xl p-6 bg-[#FAFBFF] text-center cursor-pointer transition-colors">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.ppt,.pptx,application/pdf,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) uploadDeckFile(f);
                    }}
                  />
                  {uploadingDeck ? (
                    <div className="flex flex-col items-center gap-2 py-2">
                      <Loader2 className="w-6 h-6 animate-spin text-[#5368EA]" />
                      <span className="text-xs font-medium text-[#5368EA]">
                        Evaluating Pitch Deck...
                      </span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-2 py-2">
                      <Upload className="w-5 h-5 text-[#5368EA]" />
                      <span className="text-sm font-medium text-[#171A2E]">
                        {frs?.fileName
                          ? `Current deck: ${frs.fileName} (Click to replace)`
                          : 'Click to select Pitch Deck (PDF or PPT)'}
                      </span>
                      <span className="text-xs text-[#68738A]">PDF or PPT up to 20 MB</span>
                    </div>
                  )}
                </label>
              </div>

              {/* PES Display */}
              {frs && (
                <div className="bg-white rounded-2xl border border-[#E9EAF2] p-6 sm:p-8 space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E9EAF2]">
                    <div>
                      <h2 className="text-lg font-semibold text-[#171A2E]">
                        Pitch Evaluation Score (PES)
                      </h2>
                      <p className="text-xs text-[#68738A] mt-1">
                        {frs.errorCount} error(s) / areas of improvement detected. Click any issue
                        below to review and apply improvements one by one.
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="px-4 py-2 rounded-2xl bg-[#FAFBFF] border border-[#E9EAF2] text-center">
                        <div className="text-2xl font-bold text-[#5368EA]">
                          {frs.overallScore}
                          <span className="text-xs font-normal text-[#68738A]">/100</span>
                        </div>
                        <div className="text-[0.65rem] text-[#68738A]">PES Score</div>
                      </div>
                      <div className="px-4 py-2 rounded-2xl bg-[#FAFBFF] border border-[#E9EAF2] text-center">
                        <div className="text-2xl font-bold text-amber-600">{frs.errorCount}</div>
                        <div className="text-[0.65rem] text-[#68738A]">Errors Detected</div>
                      </div>
                    </div>
                  </div>

                  {/* Clickable 7 Evaluation Areas */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {frs.areas.map((area) => {
                      const isSelected = selectedIssueId === area.id;
                      const isIssue = area.status === 'issue';
                      return (
                        <button
                          key={area.id}
                          type="button"
                          onClick={() => handleSelectIssue(area)}
                          className={`p-3.5 rounded-xl border text-left transition-all flex items-center justify-between ${
                            isSelected
                              ? 'border-[#5368EA] bg-[#DDEBFF]/30'
                              : 'border-[#E9EAF2] bg-[#FAFBFF] hover:bg-white'
                          }`}
                        >
                          <div>
                            <div className="text-xs font-semibold text-[#171A2E]">{area.name}</div>
                            <div className="text-[0.68rem] text-[#68738A] mt-0.5">
                              {isIssue ? 'Click to fix issue' : 'Complete'}
                            </div>
                          </div>
                          <span
                            className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                              isIssue
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            }`}
                          >
                            {area.score}/{area.maxScore}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* ONE-BY-ONE Improvement Panel */}
                  {activeIssue && (
                    <div className="p-5 rounded-2xl border border-[#5368EA]/30 bg-[#FAFBFF] space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-[#171A2E]">
                          {activeIssue.name}
                        </h3>
                        <span className="text-xs font-medium text-[#5368EA]">
                          {activeIssue.score}/{activeIssue.maxScore} pts
                        </span>
                      </div>

                      <div className="text-xs text-[#68738A] space-y-1.5">
                        <p>
                          <strong className="text-[#171A2E]">Missing Information:</strong>{' '}
                          {activeIssue.missingInfo}
                        </p>
                        <p>
                          <strong className="text-[#171A2E]">Suggested Improvement:</strong>{' '}
                          {activeIssue.suggestedImprovement}
                        </p>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-[#171A2E] mb-1.5">
                          AI-Generated Content (Review &amp; Edit Before Approval)
                        </label>
                        <textarea
                          rows={3}
                          value={editableFix}
                          onChange={(e) => setEditableFix(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#E9EAF2] bg-white text-xs text-[#171A2E] focus:outline-none focus:border-[#5368EA]"
                        />
                      </div>

                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={handleApproveFix}
                          disabled={applyingFix}
                          className="btn-waou-gradient px-5 py-2 text-xs inline-flex items-center gap-1.5"
                        >
                          {applyingFix ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          )}
                          <span>Approve &amp; Recalculate Score</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* 11 Pitch Deck Section Cards + Guided Page-by-Page Review */}
              {guidedReviewStep !== null ? (
                <GuidedPitchDeckReview
                  sections={pitchDeckSections}
                  activeStep={guidedReviewStep}
                  onStepChange={setGuidedReviewStep}
                  onSaveSection={handleSavePitchSection}
                  onBackToOverview={() => setGuidedReviewStep(null)}
                  saving={savingWorkspace}
                />
              ) : (
                <div className="bg-white rounded-2xl border border-[#E9EAF2] p-6 sm:p-8 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-semibold text-[#171A2E]">
                        Pitch Deck Sections (11-Step Review)
                      </h2>
                      <p className="text-xs text-[#68738A] mt-0.5">
                        Review each section card or click Continue for guided page-by-page review.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setGuidedReviewStep(0)}
                      className="btn-waou-gradient px-5 py-2.5 text-xs font-semibold flex items-center gap-1.5"
                    >
                      <span>Continue</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {PITCH_DECK_SECTIONS.map((sec, idx) => {
                      const hasContent = Boolean(pitchDeckSections[sec.id]?.trim());
                      return (
                        <button
                          key={sec.id}
                          type="button"
                          onClick={() => setGuidedReviewStep(idx)}
                          className="rounded-xl border border-[#E9EAF2] bg-[#FAFBFF] hover:bg-white hover:border-[#5368EA]/50 p-3.5 text-left transition-all"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold text-[#5368EA]">
                              Slide {idx + 1}
                            </span>
                            <span
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                                hasContent
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {hasContent ? 'Saved' : 'Pending'}
                            </span>
                          </div>
                          <div className="text-xs font-semibold text-[#171A2E] mt-1">
                            {sec.label}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SECTION 2: PITCH DECK CREATION & STRATEGY WORKFLOW (5 STEPS ONLY — NO FINANCIAL FORECAST/RUNWAY) */}
          {activeBlock === 'pitch_deck' && activeSection === 'strategy' && (
            <div className="bg-white rounded-2xl border border-[#E9EAF2] p-6 sm:p-8 space-y-6">
              <div>
                <h1 className="text-xl font-semibold text-[#171A2E]">
                  Pitch Deck Creation &amp; Strategy Workflow
                </h1>
                <p className="text-xs text-[#68738A] mt-1">
                  Complete the 5-step sequence: GTM Strategy, Revenue Model, Stage Slides, Team
                  &amp; Advisors, and Final / Closing Slide.
                </p>
              </div>

              {/* 5-Step Selector */}
              <div className="flex flex-wrap gap-2">
                {[
                  { num: 1, label: '1. GTM Strategy' },
                  { num: 2, label: '2. Revenue Model' },
                  { num: 3, label: '3. Stage Slides' },
                  { num: 4, label: '4. Team & Advisors' },
                  { num: 5, label: '5. Final / Closing Slide' },
                ].map((s) => (
                  <button
                    key={s.num}
                    type="button"
                    onClick={() => {
                      setStrategyStep(s.num);
                      setStrategySavedMsg(null);
                    }}
                    className={`px-3.5 py-2 rounded-full text-xs font-medium transition-colors ${
                      strategyStep === s.num
                        ? 'bg-[#5368EA] text-white'
                        : 'bg-[#FAFBFF] border border-[#E9EAF2] text-[#68738A] hover:text-[#171A2E]'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              {/* Step 1: GTM Strategy */}
              {strategyStep === 1 && (
                <div className="space-y-4">
                  <label className="block text-xs font-medium text-[#171A2E]">
                    Go-To-Market (GTM) Strategy
                  </label>
                  <textarea
                    rows={5}
                    value={strategy.gtmStrategy}
                    onChange={(e) =>
                      setStrategy((prev) => ({ ...prev, gtmStrategy: e.target.value }))
                    }
                    placeholder="Outline your primary acquisition channels, target customer segments, and initial distribution rollout..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E9EAF2] bg-[#FAFBFF] text-sm text-[#171A2E] focus:outline-none focus:border-[#5368EA]"
                  />
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleSaveStrategyStep}
                      disabled={savingStrategy}
                      className="btn-waou-gradient px-5 py-2.5 text-xs"
                    >
                      {savingStrategy ? 'Saving...' : 'Save GTM Strategy'}
                    </button>
                    {strategySavedMsg && (
                      <span className="text-xs text-emerald-600 font-medium">{strategySavedMsg}</span>
                    )}
                  </div>
                </div>
              )}

              {/* Step 2: Revenue Model */}
              {strategyStep === 2 && (
                <div className="space-y-4">
                  <label className="block text-xs font-medium text-[#171A2E]">
                    Revenue Model
                  </label>
                  <textarea
                    rows={5}
                    value={strategy.revenueModel}
                    onChange={(e) =>
                      setStrategy((prev) => ({ ...prev, revenueModel: e.target.value }))
                    }
                    placeholder="Describe your pricing tiers, transaction fees, or subscription structure..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E9EAF2] bg-[#FAFBFF] text-sm text-[#171A2E] focus:outline-none focus:border-[#5368EA]"
                  />
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleSaveStrategyStep}
                      disabled={savingStrategy}
                      className="btn-waou-gradient px-5 py-2.5 text-xs"
                    >
                      {savingStrategy ? 'Saving...' : 'Save Revenue Model'}
                    </button>
                    {strategySavedMsg && (
                      <span className="text-xs text-emerald-600 font-medium">{strategySavedMsg}</span>
                    )}
                  </div>
                </div>
              )}

              {/* Step 3: Additional slides based on startup's stage */}
              {strategyStep === 3 && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-[#171A2E] mb-1.5">
                      Startup Stage
                    </label>
                    <select
                      value={stage}
                      onChange={(e) => setStage(e.target.value)}
                      className="w-full sm:w-64 px-3.5 py-2 rounded-xl border border-[#E9EAF2] bg-[#FAFBFF] text-sm"
                    >
                      <option value="Idea / Solopreneur">Idea / Solopreneur</option>
                      <option value="Pre-Seed">Pre-Seed</option>
                      <option value="Seed">Seed</option>
                      <option value="Series A">Series A</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#171A2E] mb-1.5">
                      Stage-Specific Additional Slides
                    </label>
                    <textarea
                      rows={5}
                      value={strategy.stageSlides}
                      onChange={(e) =>
                        setStrategy((prev) => ({ ...prev, stageSlides: e.target.value }))
                      }
                      placeholder={`Add ${stage}-appropriate slides (e.g., Product Roadmap, Regulatory Readiness, Key Partnerships)...`}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E9EAF2] bg-[#FAFBFF] text-sm text-[#171A2E] focus:outline-none focus:border-[#5368EA]"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleSaveStrategyStep}
                      disabled={savingStrategy}
                      className="btn-waou-gradient px-5 py-2.5 text-xs"
                    >
                      {savingStrategy ? 'Saving...' : 'Save Stage Slides'}
                    </button>
                    {strategySavedMsg && (
                      <span className="text-xs text-emerald-600 font-medium">{strategySavedMsg}</span>
                    )}
                  </div>
                </div>
              )}

              {/* Step 4: Team & Advisors + Automated Email Collaboration Invite */}
              {strategyStep === 4 && (
                <div className="space-y-6">
                  <form onSubmit={handleInviteMember} className="space-y-3 p-4 rounded-2xl bg-[#FAFBFF] border border-[#E9EAF2]">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#171A2E]">
                      <Users className="w-4 h-4 text-[#5368EA]" />
                      <span>Add Team Member or Advisor</span>
                    </div>

                    {inviteMsg && (
                      <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
                        {inviteMsg}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        required
                        value={memberName}
                        onChange={(e) => setMemberName(e.target.value)}
                        placeholder="Name"
                        className="px-3 py-2 rounded-xl border border-[#E9EAF2] bg-white text-xs"
                      />
                      <input
                        type="url"
                        value={memberLinkedin}
                        onChange={(e) => setMemberLinkedin(e.target.value)}
                        placeholder="LinkedIn Profile URL"
                        className="px-3 py-2 rounded-xl border border-[#E9EAF2] bg-white text-xs"
                      />
                      <input
                        type="text"
                        required
                        value={memberRole}
                        onChange={(e) => setMemberRole(e.target.value)}
                        placeholder="Role (e.g. Co-Founder, Advisor)"
                        className="px-3 py-2 rounded-xl border border-[#E9EAF2] bg-white text-xs"
                      />
                      <input
                        type="email"
                        required
                        value={memberEmail}
                        onChange={(e) => setMemberEmail(e.target.value)}
                        placeholder="Email ID"
                        className="px-3 py-2 rounded-xl border border-[#E9EAF2] bg-white text-xs"
                      />
                    </div>

                    <label className="flex items-center gap-2 text-xs text-[#68738A] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sendInvite}
                        onChange={(e) => setSendInvite(e.target.checked)}
                        className="accent-[#5368EA]"
                      />
                      <span>Send automated collaboration invitation email</span>
                    </label>

                    <button
                      type="submit"
                      disabled={inviting}
                      className="btn-waou-gradient px-5 py-2 text-xs inline-flex items-center gap-1.5"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>{inviting ? 'Sending...' : 'Add & Invite'}</span>
                    </button>
                  </form>

                  {strategy.teamAdvisors.length > 0 && (
                    <div className="divide-y divide-[#E9EAF2] border border-[#E9EAF2] rounded-2xl overflow-hidden">
                      {strategy.teamAdvisors.map((m) => (
                        <div key={m.id} className="p-3.5 flex items-center justify-between text-xs">
                          <div>
                            <div className="font-semibold text-[#171A2E]">
                              {m.name} — <span className="text-[#5368EA]">{m.role}</span>
                            </div>
                            <div className="text-[#68738A] mt-0.5">{m.email}</div>
                          </div>
                          <span className="text-[0.68rem] px-2.5 py-0.5 rounded-full bg-[#DDEBFF]/60 text-[#5368EA]">
                            {m.invited ? 'Invited' : 'Added'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Step 5: Final / Closing Slide */}
              {strategyStep === 5 && (
                <div className="space-y-5 p-5 rounded-2xl bg-[#FAFBFF] border border-[#E9EAF2]">
                  <div>
                    <div className="text-xs font-semibold text-[#171A2E] mb-2">
                      Does your company have a logo?
                    </div>
                    <div className="flex gap-3 max-w-xs">
                      <button
                        type="button"
                        onClick={() => handleLogoChoice(true)}
                        className={`flex-1 py-2 rounded-xl border text-xs font-medium ${
                          strategy.hasLogo === true
                            ? 'border-[#5368EA] bg-[#DDEBFF]/50 text-[#5368EA]'
                            : 'border-[#E9EAF2] bg-white text-[#68738A]'
                        }`}
                      >
                        Yes
                      </button>
                      <button
                        type="button"
                        onClick={() => handleLogoChoice(false)}
                        className={`flex-1 py-2 rounded-xl border text-xs font-medium ${
                          strategy.hasLogo === false
                            ? 'border-[#5368EA] bg-[#DDEBFF]/50 text-[#5368EA]'
                            : 'border-[#E9EAF2] bg-white text-[#68738A]'
                        }`}
                      >
                        No
                      </button>
                    </div>
                  </div>

                  {strategy.hasLogo === false && (
                    <div>
                      <button
                        type="button"
                        onClick={handleGenerateAiLogo}
                        disabled={generatingLogo}
                        className="btn-waou-gradient px-5 py-2.5 text-xs inline-flex items-center gap-2"
                      >
                        <Wand2 className="w-3.5 h-3.5" />
                        <span>{generatingLogo ? 'Generating Logo...' : 'Generate AI Logo'}</span>
                      </button>
                    </div>
                  )}

                  {(user?.companyLogoUrl || strategy.closingLogoUrl) && (
                    <div className="p-6 rounded-2xl bg-white border border-[#E9EAF2] text-center space-y-3">
                      <Image
                        src={strategy.closingLogoUrl || user?.companyLogoUrl || '/logo.png'}
                        alt="Company Logo"
                        width={64}
                        height={64}
                        className="mx-auto rounded-2xl border border-[#E9EAF2]"
                      />
                      <div className="text-base font-semibold text-[#171A2E]">
                        {user?.companyName || 'Your Venture'}
                      </div>
                      <div className="text-xs text-[#68738A]">
                        Thank You • Contact: {user?.email}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* SECTION 3: COMPETITOR ANALYSIS & AI SOLUTION IMPROVEMENT */}
          {activeBlock === 'pitch_deck' && activeSection === 'competitors' && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-[#E9EAF2] p-6 sm:p-8 space-y-5">
                <div>
                  <h1 className="text-xl font-semibold text-[#171A2E]">
                    Competitor Analysis &amp; AI Solution Improvement
                  </h1>
                  <p className="text-xs text-[#68738A] mt-1">
                    Identify 3 to 15 nearby or relevant competitors with their website URLs. WaoU AI
                    researches their offerings, suggests an improved Solution Slide, and generates
                    your Competitor Analysis, TAM / SAM / SOM, and Business Model &amp; Unit
                    Economics slides.
                  </p>
                </div>

                {competitorError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{competitorError}</span>
                  </div>
                )}

                <form onSubmit={handleAnalyzeCompetitors} className="space-y-3">
                  {competitorInputs.map((comp, idx) => (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                      <input
                        type="text"
                        required
                        value={comp.name}
                        onChange={(e) => {
                          const next = [...competitorInputs];
                          next[idx].name = e.target.value;
                          setCompetitorInputs(next);
                        }}
                        placeholder={`Competitor ${idx + 1} Name`}
                        className="sm:col-span-5 px-3 py-2 rounded-xl border border-[#E9EAF2] bg-[#FAFBFF] text-xs"
                      />
                      <input
                        type="text"
                        required
                        value={comp.url}
                        onChange={(e) => {
                          const next = [...competitorInputs];
                          next[idx].url = e.target.value;
                          setCompetitorInputs(next);
                        }}
                        placeholder="https://competitor.com"
                        className="sm:col-span-6 px-3 py-2 rounded-xl border border-[#E9EAF2] bg-[#FAFBFF] text-xs"
                      />
                      {competitorInputs.length > 3 && (
                        <button
                          type="button"
                          onClick={() =>
                            setCompetitorInputs(competitorInputs.filter((_, i) => i !== idx))
                          }
                          className="sm:col-span-1 p-2 text-[#68738A] hover:text-red-600"
                          aria-label="Remove competitor"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    {competitorInputs.length < 15 && (
                      <button
                        type="button"
                        onClick={() =>
                          setCompetitorInputs([...competitorInputs, { name: '', url: '' }])
                        }
                        className="btn-waou-outline px-4 py-2 text-xs inline-flex items-center gap-1.5"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Competitor ({competitorInputs.length}/15)</span>
                      </button>
                    )}

                    <button
                      type="submit"
                      disabled={analyzingCompetitors}
                      className="btn-waou-gradient px-6 py-2.5 text-xs inline-flex items-center gap-2"
                    >
                      {analyzingCompetitors ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Researching Competitors...</span>
                        </>
                      ) : (
                        <span>Research &amp; Generate Slides</span>
                      )}
                    </button>
                  </div>
                </form>
              </div>

              {/* Generated Solution Slide & USP/Moat Approval */}
              {strategy.improvedSolutionSlide && (
                <div className="bg-white rounded-2xl border border-[#E9EAF2] p-6 sm:p-8 space-y-5">
                  <div>
                    <h2 className="text-base font-semibold text-[#171A2E]">
                      Improved Solution Slide
                    </h2>
                    <pre className="mt-2 p-4 rounded-xl bg-[#FAFBFF] border border-[#E9EAF2] text-xs text-[#171A2E] whitespace-pre-wrap font-sans leading-relaxed">
                      {strategy.improvedSolutionSlide}
                    </pre>
                  </div>

                  {/* Ask whether founder wants to change USP and Moat (Yes / No) */}
                  <div className="p-4 rounded-xl bg-[#FAFBFF] border border-[#E9EAF2] space-y-3">
                    <div className="text-xs font-semibold text-[#171A2E]">
                      Do you want to change your USP and Moat based on this competitor analysis?
                    </div>
                    <textarea
                      rows={2}
                      value={proposedUsp}
                      onChange={(e) => setProposedUsp(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#E9EAF2] bg-white text-xs text-[#171A2E]"
                    />
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleUspMoatDecision(true)}
                        className="btn-waou-gradient px-4 py-2 text-xs"
                      >
                        Yes — Approve &amp; Apply
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUspMoatDecision(false)}
                        className="btn-waou-outline px-4 py-2 text-xs"
                      >
                        No — Keep Current
                      </button>
                    </div>
                    {uspSavedMsg && (
                      <p className="text-xs text-emerald-600 font-medium">{uspSavedMsg}</p>
                    )}
                  </div>

                  {/* Generated Slides: Competitor Analysis, TAM/SAM/SOM, Business Model & Unit Economics */}
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5368EA] mb-1.5">
                        Slide: Competitor Analysis
                      </h3>
                      <pre className="p-4 rounded-xl bg-[#FAFBFF] border border-[#E9EAF2] text-xs text-[#171A2E] whitespace-pre-wrap font-sans leading-relaxed">
                        {strategy.generatedSlides.competitorAnalysis}
                      </pre>
                    </div>

                    <div>
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5368EA] mb-1.5">
                        Slide: TAM / SAM / SOM
                      </h3>
                      <pre className="p-4 rounded-xl bg-[#FAFBFF] border border-[#E9EAF2] text-xs text-[#171A2E] whitespace-pre-wrap font-sans leading-relaxed">
                        {strategy.generatedSlides.tamSamSom}
                      </pre>
                    </div>

                    <div>
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5368EA] mb-1.5">
                        Slide: Business Model &amp; Unit Economics
                      </h3>
                      <pre className="p-4 rounded-xl bg-[#FAFBFF] border border-[#E9EAF2] text-xs text-[#171A2E] whitespace-pre-wrap font-sans leading-relaxed">
                        {strategy.generatedSlides.businessModelUnitEconomics}
                      </pre>
                    </div>

                    {/* Traction / Retention remains HIDDEN by default */}
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => setShowTractionHidden((prev) => !prev)}
                        className="text-xs text-[#68738A] hover:text-[#171A2E] underline"
                      >
                        {showTractionHidden
                          ? 'Hide Traction / Retention'
                          : 'Traction / Retention (Hidden by default)'}
                      </button>
                      {showTractionHidden && (
                        <div className="mt-2 p-4 rounded-xl bg-[#FAFBFF] border border-[#E9EAF2] text-xs text-[#68738A]">
                          Traction / Retention slide is hidden by default until explicitly enabled
                          by the founder.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </main>

        {/* RIGHT PANEL: INTERNAL TEAM CHAT (UPPER) + AI ASSISTANT (BELOW) */}
        <aside className="w-full lg:w-80 flex-shrink-0 space-y-5 lg:sticky lg:top-20 lg:self-start">
          {/* UPPER-RIGHT: INTERNAL GROUP CHAT (WHATSAPP-STYLE) */}
          <div className="bg-white rounded-2xl border border-[#E9EAF2] flex flex-col h-96 overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E9EAF2] bg-[#FAFBFF] flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#22C55E]" />
              <h3 className="text-xs font-semibold text-[#171A2E]">Internal Team Chat</h3>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-[#FAFBFF]/50">
              {groupMessages.length === 0 ? (
                <p className="text-[11px] text-[#68738A] text-center py-6">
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
              className="p-2.5 border-t border-[#E9EAF2] flex items-center gap-2 bg-white"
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

          {/* DIRECTLY BELOW: EXISTING AI ASSISTANT */}
          <div className="bg-white rounded-2xl border border-[#E9EAF2] flex flex-col h-72 overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E9EAF2] bg-[#FAFBFF] flex items-center gap-2">
              <Bot className="w-4 h-4 text-[#5368EA]" />
              <h3 className="text-xs font-semibold text-[#171A2E]">AI Assistant</h3>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-[#FAFBFF]/50">
              {assistantMessages.length === 0 ? (
                <p className="text-[11px] text-[#68738A] text-center py-6">
                  Ask the AI Assistant about your pitch deck or PES.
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
              className="p-2.5 border-t border-[#E9EAF2] flex items-center gap-2 bg-white"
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

      {/* PERSONAL PROFILE MODAL */}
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
                  type="url"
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
                  type="tel"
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
                <label className="block text-xs font-medium text-[#171A2E] mb-1">
                  Personal Profile Picture
                </label>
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

      {/* COMPANY PROFILE MODAL */}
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
                  Company Name
                </label>
                <input
                  type="text"
                  value={editCompanyName}
                  onChange={(e) => setEditCompanyName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E9EAF2] bg-[#FAFBFF] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#171A2E] mb-1">
                  Company Details (One Liner)
                </label>
                <input
                  type="text"
                  value={editCompanyDetails}
                  onChange={(e) => setEditCompanyDetails(e.target.value)}
                  placeholder="Briefly describe your company in one line."
                  className="w-full px-3 py-2 rounded-xl border border-[#E9EAF2] bg-[#FAFBFF] text-sm placeholder:text-[#68738A]/70"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#171A2E] mb-1">
                  Website URL
                </label>
                <input
                  type="text"
                  value={editWebsiteUrl}
                  onChange={(e) => setEditWebsiteUrl(e.target.value)}
                  placeholder="https://example.com or www.example.com"
                  className="w-full px-3 py-2 rounded-xl border border-[#E9EAF2] bg-[#FAFBFF] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#171A2E] mb-1">
                  Upload Company Logo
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
