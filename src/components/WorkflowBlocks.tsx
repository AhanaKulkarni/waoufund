'use client';

import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Upload,
  Loader2,
  ArrowLeft,
  ArrowRight,
  Mail,
} from 'lucide-react';
import {
  PITCH_DECK_SECTIONS,
  CONCEPT_NOTE_SECTIONS,
  FINANCIAL_VALUATION_SECTIONS,
  DUE_DILIGENCE_CATEGORIES,
} from '@/lib/iteration4Data';
import type {
  WebsiteEvalState,
  DueDiligenceUploadRecord,
  DueDiligenceEvalResult,
  MockInterviewState,
  OutreachEmailRecord,
} from '@/lib/store';

export function GuidedPitchDeckReview({
  sections,
  activeStep,
  onStepChange,
  onSaveSection,
  onBackToOverview,
  saving,
}: {
  sections: Record<string, string>;
  activeStep: number;
  onStepChange: (step: number) => void;
  onSaveSection: (sectionId: string, value: string) => Promise<void>;
  onBackToOverview: () => void;
  saving: boolean;
}) {
  const current = PITCH_DECK_SECTIONS[activeStep] || PITCH_DECK_SECTIONS[0];
  const [draft, setDraft] = useState(sections[current.id] || '');

  React.useEffect(() => {
    setDraft(sections[current.id] || '');
  }, [current.id, sections]);

  const handleBack = async () => {
    await onSaveSection(current.id, draft);
    if (activeStep > 0) {
      onStepChange(activeStep - 1);
    } else {
      onBackToOverview();
    }
  };

  const handleContinue = async () => {
    await onSaveSection(current.id, draft);
    if (activeStep < PITCH_DECK_SECTIONS.length - 1) {
      onStepChange(activeStep + 1);
    } else {
      onBackToOverview();
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E9EAF2] p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold text-[#5368EA]">
            Guided Pitch Deck Review — Step {activeStep + 1} of {PITCH_DECK_SECTIONS.length}
          </p>
          <h3 className="text-lg font-bold text-[#171A2E] mt-0.5">{current.label}</h3>
        </div>
        <button
          type="button"
          onClick={onBackToOverview}
          className="text-xs font-semibold text-[#68738A] hover:text-[#171A2E]"
        >
          Overview
        </button>
      </div>

      {current.id === 'solution' && (
        <p className="text-xs text-[#68738A]">
          Include your company One-Liner and core product solution here.
        </p>
      )}

      <textarea
        rows={6}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder={`Enter details for ${current.label}...`}
        className="w-full rounded-xl border border-[#E9EAF2] bg-[#FAFBFF] px-4 py-3 text-sm text-[#171A2E] focus:outline-none focus:border-[#5368EA]"
      />

      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={handleBack}
          disabled={saving}
          className="btn-waou-outline px-4 py-2.5 text-xs font-semibold flex items-center gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back
        </button>

        <button
          type="button"
          onClick={handleContinue}
          disabled={saving}
          className="btn-waou-gradient px-5 py-2.5 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <>
              <span>
                {activeStep === PITCH_DECK_SECTIONS.length - 1 ? 'Finish & Save' : 'Continue'}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}

export function ConceptNoteView({
  conceptNote,
  onSave,
  saving,
  onBack,
}: {
  conceptNote: Record<string, string>;
  onSave: (updated: Record<string, string>) => Promise<void>;
  saving: boolean;
  onBack: () => void;
}) {
  const [draft, setDraft] = useState<Record<string, string>>(conceptNote);
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({
    patent: true,
    usp_different: true,
  });
  const [savedMsg, setSavedMsg] = useState('');

  React.useEffect(() => {
    setDraft(conceptNote);
  }, [conceptNote]);

  const toggle = (id: string) => {
    setOpenIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSaveAll = async () => {
    setSavedMsg('');
    await onSave(draft);
    setSavedMsg('Concept Note saved.');
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E9EAF2] p-6 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#171A2E]">Concept Note</h2>
          <p className="text-xs text-[#68738A]">
            Structured 7-section Concept Note. Pre-filled fields are sourced from your Pitch Deck
            and Company Profile; verify and complete Patent and Traction without unverified claims.
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="btn-waou-outline px-3 py-1.5 text-xs font-semibold"
        >
          Back
        </button>
      </div>

      <div className="space-y-2.5">
        {CONCEPT_NOTE_SECTIONS.map((sec, idx) => {
          const isOpen = Boolean(openIds[sec.id]);
          return (
            <div key={sec.id} className="rounded-xl border border-[#E9EAF2] bg-[#FAFBFF]">
              <button
                type="button"
                onClick={() => toggle(sec.id)}
                className="w-full flex items-center justify-between px-4 py-3 text-left"
              >
                <span className="text-xs font-semibold text-[#171A2E]">
                  {idx + 1}. {sec.label}
                </span>
                {isOpen ? (
                  <ChevronUp className="w-4 h-4 text-[#68738A]" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#68738A]" />
                )}
              </button>
              {isOpen && (
                <div className="px-4 pb-3.5">
                  <textarea
                    rows={3}
                    value={draft[sec.id] || ''}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, [sec.id]: e.target.value }))
                    }
                    placeholder={`Enter ${sec.label}...`}
                    className="w-full rounded-lg border border-[#E9EAF2] bg-white px-3 py-2 text-xs text-[#171A2E] focus:outline-none focus:border-[#5368EA]"
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between pt-2">
        <span className="text-xs text-emerald-700 font-medium">{savedMsg}</span>
        <button
          type="button"
          onClick={handleSaveAll}
          disabled={saving}
          className="btn-waou-gradient px-5 py-2.5 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
          Save Concept Note
        </button>
      </div>
    </div>
  );
}

export function WebsiteEvaluationView({
  websiteEval,
  onSave,
  saving,
  onBack,
}: {
  websiteEval: WebsiteEvalState;
  onSave: (updated: WebsiteEvalState) => Promise<void>;
  saving: boolean;
  onBack: () => void;
}) {
  const [state, setState] = useState<WebsiteEvalState>(websiteEval);
  const [openItem, setOpenItem] = useState<'hasWebsite' | 'creation'>('hasWebsite');
  const [savedMsg, setSavedMsg] = useState('');

  React.useEffect(() => {
    setState(websiteEval);
  }, [websiteEval]);

  const handleSave = async () => {
    setSavedMsg('');
    await onSave(state);
    setSavedMsg('Website Evaluation saved.');
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E9EAF2] p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-[#171A2E]">Website Evaluation</h2>
          <p className="text-xs text-[#68738A]">
            Confirm your website status or capture website creation requirements.
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="btn-waou-outline px-3 py-1.5 text-xs font-semibold"
        >
          Back
        </button>
      </div>

      <div className="space-y-3">
        <div className="rounded-xl border border-[#E9EAF2] bg-[#FAFBFF]">
          <button
            type="button"
            onClick={() => setOpenItem('hasWebsite')}
            className="w-full flex items-center justify-between px-4 py-3 text-left"
          >
            <span className="text-xs font-semibold text-[#171A2E]">1. Do You Have a Website?</span>
            {openItem === 'hasWebsite' ? (
              <ChevronUp className="w-4 h-4 text-[#68738A]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#68738A]" />
            )}
          </button>
          {openItem === 'hasWebsite' && (
            <div className="px-4 pb-4 space-y-3">
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setState((prev) => ({ ...prev, hasWebsite: true }))}
                  className={`flex-1 py-2 rounded-lg border text-xs font-semibold ${
                    state.hasWebsite === true
                      ? 'border-[#5368EA] bg-[#DDEBFF]/50 text-[#5368EA]'
                      : 'border-[#E9EAF2] bg-white text-[#68738A]'
                  }`}
                >
                  Yes
                </button>
                <button
                  type="button"
                  onClick={() => setState((prev) => ({ ...prev, hasWebsite: false }))}
                  className={`flex-1 py-2 rounded-lg border text-xs font-semibold ${
                    state.hasWebsite === false
                      ? 'border-[#5368EA] bg-[#DDEBFF]/50 text-[#5368EA]'
                      : 'border-[#E9EAF2] bg-white text-[#68738A]'
                  }`}
                >
                  No
                </button>
              </div>
              {state.hasWebsite === true && (
                <input
                  type="url"
                  value={state.websiteUrl}
                  onChange={(e) =>
                    setState((prev) => ({ ...prev, websiteUrl: e.target.value }))
                  }
                  placeholder="https://yourcompany.com"
                  className="w-full rounded-lg border border-[#E9EAF2] bg-white px-3 py-2 text-xs text-[#171A2E]"
                />
              )}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#E9EAF2] bg-[#FAFBFF]">
          <button
            type="button"
            onClick={() => setOpenItem('creation')}
            className="w-full flex items-center justify-between px-4 py-3 text-left"
          >
            <span className="text-xs font-semibold text-[#171A2E]">2. Website Creation</span>
            {openItem === 'creation' ? (
              <ChevronUp className="w-4 h-4 text-[#68738A]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#68738A]" />
            )}
          </button>
          {openItem === 'creation' && (
            <div className="px-4 pb-4">
              <textarea
                rows={4}
                value={state.websiteCreationNotes}
                onChange={(e) =>
                  setState((prev) => ({ ...prev, websiteCreationNotes: e.target.value }))
                }
                placeholder="Describe required website pages, domain preferences, or creation brief..."
                className="w-full rounded-lg border border-[#E9EAF2] bg-white px-3 py-2 text-xs text-[#171A2E]"
              />
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between pt-2">
        <span className="text-xs text-emerald-700 font-medium">{savedMsg}</span>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="btn-waou-gradient px-5 py-2.5 text-xs font-semibold disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save Website Evaluation'}
        </button>
      </div>
    </div>
  );
}

export function FinancialValuationView({
  financialValuation,
  onSave,
  saving,
  onBack,
}: {
  financialValuation: Record<string, string>;
  onSave: (updated: Record<string, string>) => Promise<void>;
  saving: boolean;
  onBack: () => void;
}) {
  const [draft, setDraft] = useState<Record<string, string>>(financialValuation);
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({ fin_assumptions: true });
  const [savedMsg, setSavedMsg] = useState('');

  React.useEffect(() => {
    setDraft(financialValuation);
  }, [financialValuation]);

  const handleSave = async () => {
    setSavedMsg('');
    await onSave(draft);
    setSavedMsg('Financial Forecast and Tentative Valuation saved.');
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E9EAF2] p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-[#171A2E]">
            Financial Forecast and Tentative Valuation
          </h2>
          <p className="text-xs text-[#68738A]">
            Complete all 18 sections of your financial forecast and tentative valuation model.
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="btn-waou-outline px-3 py-1.5 text-xs font-semibold"
        >
          Back
        </button>
      </div>

      <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1">
        {FINANCIAL_VALUATION_SECTIONS.map((sec, idx) => {
          const isOpen = Boolean(openIds[sec.id]);
          return (
            <div key={sec.id} className="rounded-xl border border-[#E9EAF2] bg-[#FAFBFF]">
              <button
                type="button"
                onClick={() => setOpenIds((prev) => ({ ...prev, [sec.id]: !prev[sec.id] }))}
                className="w-full flex items-center justify-between px-4 py-2.5 text-left"
              >
                <span className="text-xs font-semibold text-[#171A2E]">
                  {idx + 1}. {sec.label}
                </span>
                {isOpen ? (
                  <ChevronUp className="w-4 h-4 text-[#68738A]" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#68738A]" />
                )}
              </button>
              {isOpen && (
                <div className="px-4 pb-3">
                  <textarea
                    rows={3}
                    value={draft[sec.id] || ''}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, [sec.id]: e.target.value }))
                    }
                    placeholder={`Enter details for ${sec.label}...`}
                    className="w-full rounded-lg border border-[#E9EAF2] bg-white px-3 py-2 text-xs text-[#171A2E]"
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between pt-2">
        <span className="text-xs text-emerald-700 font-medium">{savedMsg}</span>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="btn-waou-gradient px-5 py-2.5 text-xs font-semibold disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save Financial & Valuation'}
        </button>
      </div>
    </div>
  );
}

export function DueDiligenceView({
  uploads,
  evaluation,
  onUploadItem,
  onEvaluate,
  evaluating,
  onBack,
}: {
  uploads: Record<string, DueDiligenceUploadRecord>;
  evaluation: DueDiligenceEvalResult | null;
  onUploadItem: (itemId: string, fileName: string) => Promise<void>;
  onEvaluate: () => Promise<void>;
  evaluating: boolean;
  onBack: () => void;
}) {
  return (
    <div className="bg-white rounded-2xl border border-[#E9EAF2] p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-[#171A2E]">Due Diligence</h2>
          <p className="text-xs text-[#68738A]">
            Upload required compliance, business, financial, IP, and governance documents across all
            5 categories.
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="btn-waou-outline px-3 py-1.5 text-xs font-semibold"
        >
          Back
        </button>
      </div>

      <div className="space-y-5 max-h-[60vh] overflow-y-auto pr-1">
        {DUE_DILIGENCE_CATEGORIES.map((category) => (
          <div key={category.id} className="rounded-xl border border-[#E9EAF2] overflow-hidden">
            <div className="bg-[#F8FAFC] px-4 py-2.5 border-b border-[#E9EAF2]">
              <h3 className="text-xs font-bold text-[#171A2E]">{category.title}</h3>
            </div>
            <div className="divide-y divide-[#E9EAF2]">
              {category.items.map((item) => {
                const uploaded = uploads[item.id];
                return (
                  <div
                    key={item.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-2.5 bg-white"
                  >
                    <span className="text-xs text-[#171A2E] font-medium">{item.name}</span>
                    <div className="flex items-center gap-2.5 flex-shrink-0">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          uploaded
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {uploaded ? `Uploaded (${uploaded.fileName})` : 'Missing'}
                      </span>
                      <label className="cursor-pointer rounded-lg border border-[#E9EAF2] bg-[#FAFBFF] px-2.5 py-1 text-[11px] font-semibold text-[#5368EA] hover:bg-[#DDEBFF]/40 flex items-center gap-1">
                        <Upload className="w-3 h-3" />
                        <span>{uploaded ? 'Replace' : 'Upload'}</span>
                        <input
                          type="file"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) {
                              onUploadItem(item.id, f.name);
                            }
                          }}
                        />
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={onEvaluate}
          disabled={evaluating}
          className="btn-waou-gradient px-6 py-2.5 text-xs font-semibold flex items-center gap-2 disabled:opacity-60"
        >
          {evaluating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
          Evaluate
        </button>
      </div>

      {evaluation && (
        <div className="rounded-xl border border-[#E9EAF2] bg-[#F8FAFC] p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#171A2E]">
              Due Diligence Evaluation ({evaluation.uploadedCount} / {evaluation.totalCount} Uploaded)
            </span>
            <span className="text-[11px] text-[#68738A]">
              {new Date(evaluation.evaluatedAt).toLocaleString()}
            </span>
          </div>
          <p className="text-xs text-[#334155]">{evaluation.feedback}</p>
          {evaluation.missingItems.length > 0 && (
            <p className="text-[11px] text-amber-700">
              Missing ({evaluation.missingItems.length}): {evaluation.missingItems.slice(0, 6).join(', ')}
              {evaluation.missingItems.length > 6 ? '...' : ''}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export function MockInterviewView({
  mockInterview,
  onSave,
  saving,
  onBack,
}: {
  mockInterview: MockInterviewState;
  onSave: (updated: MockInterviewState) => Promise<void>;
  saving: boolean;
  onBack: () => void;
}) {
  const [state, setState] = useState<MockInterviewState>(mockInterview);
  const [practiceOpen, setPracticeOpen] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  React.useEffect(() => {
    setState(mockInterview);
  }, [mockInterview]);

  const handleSave = async () => {
    setSavedMsg('');
    await onSave(state);
    setSavedMsg('Mock Interview status saved.');
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E9EAF2] p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-[#171A2E]">Mock Interview</h2>
          <p className="text-xs text-[#68738A]">Have you given the mock interview?</p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="btn-waou-outline px-3 py-1.5 text-xs font-semibold"
        >
          Back
        </button>
      </div>

      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => {
            setPracticeOpen(false);
            setState((prev) => ({ ...prev, hasGiven: true }));
          }}
          className={`flex-1 py-2.5 rounded-xl border text-xs font-semibold ${
            state.hasGiven === true
              ? 'border-[#5368EA] bg-[#DDEBFF]/50 text-[#5368EA]'
              : 'border-[#E9EAF2] bg-[#FAFBFF] text-[#68738A]'
          }`}
        >
          Yes
        </button>
        <button
          type="button"
          onClick={() => setState((prev) => ({ ...prev, hasGiven: false }))}
          className={`flex-1 py-2.5 rounded-xl border text-xs font-semibold ${
            state.hasGiven === false
              ? 'border-[#5368EA] bg-[#DDEBFF]/50 text-[#5368EA]'
              : 'border-[#E9EAF2] bg-[#FAFBFF] text-[#68738A]'
          }`}
        >
          No
        </button>
      </div>

      {state.hasGiven === true && (
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-[#171A2E]">
            Mock Interview Feedback
          </label>
          <textarea
            rows={4}
            value={state.feedback}
            onChange={(e) => setState((prev) => ({ ...prev, feedback: e.target.value }))}
            placeholder="Share feedback received during your mock interview..."
            className="w-full rounded-xl border border-[#E9EAF2] bg-[#FAFBFF] px-3.5 py-2.5 text-xs text-[#171A2E]"
          />
        </div>
      )}

      {state.hasGiven === false && (
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => setPracticeOpen(true)}
            className="btn-waou-outline px-4 py-2.5 text-xs font-semibold"
          >
            Give Mock Interview
          </button>

          {practiceOpen && (
            <div className="rounded-xl border border-[#E9EAF2] bg-[#FAFBFF] p-4 space-y-2">
              <p className="text-xs font-semibold text-[#171A2E]">
                Mock Interview Preparation Prompts
              </p>
              <p className="text-[11px] text-[#68738A]">
                1. Summarize your problem &amp; solution in 60 seconds. 2. Explain unit economics
                and customer acquisition. 3. Justify your Fund Ask &amp; 18-month milestones.
              </p>
              <textarea
                rows={4}
                value={state.practiceNotes}
                onChange={(e) =>
                  setState((prev) => ({ ...prev, practiceNotes: e.target.value }))
                }
                placeholder="Write your mock interview responses..."
                className="w-full rounded-lg border border-[#E9EAF2] bg-white px-3 py-2 text-xs text-[#171A2E]"
              />
            </div>
          )}
        </div>
      )}

      <div className="flex items-center justify-between pt-2">
        <span className="text-xs text-emerald-700 font-medium">{savedMsg}</span>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="btn-waou-gradient px-5 py-2.5 text-xs font-semibold disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save Mock Interview'}
        </button>
      </div>
    </div>
  );
}

export function WaouEmailOutlookView({
  outreach,
  onSubmitOutreach,
  saving,
  onBack,
}: {
  outreach: OutreachEmailRecord[];
  onSubmitOutreach: (entry: {
    investorName: string;
    investorFirm: string;
    investorEmail: string;
    subject: string;
    body: string;
  }) => Promise<void>;
  saving: boolean;
  onBack: () => void;
}) {
  const [investorName, setInvestorName] = useState('');
  const [investorFirm, setInvestorFirm] = useState('');
  const [investorEmail, setInvestorEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await onSubmitOutreach({ investorName, investorFirm, investorEmail, subject, body });
      setInvestorName('');
      setInvestorFirm('');
      setInvestorEmail('');
      setSubject('');
      setBody('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to queue investor outreach.');
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E9EAF2] p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-[#171A2E]">WaoU Email Outlook</h2>
          <p className="text-xs text-[#68738A]">
            Personalized investor-outreach emails prepared and controlled/sent by the WaoU platform
            team on behalf of your company (not dispatched from your personal mailbox).
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="btn-waou-outline px-3 py-1.5 text-xs font-semibold"
        >
          Back
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3 rounded-xl border border-[#E9EAF2] bg-[#FAFBFF] p-4">
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <input
            type="text"
            required
            value={investorName}
            onChange={(e) => setInvestorName(e.target.value)}
            placeholder="Investor Name *"
            className="rounded-lg border border-[#E9EAF2] bg-white px-3 py-2 text-xs text-[#171A2E]"
          />
          <input
            type="text"
            value={investorFirm}
            onChange={(e) => setInvestorFirm(e.target.value)}
            placeholder="Investor Firm"
            className="rounded-lg border border-[#E9EAF2] bg-white px-3 py-2 text-xs text-[#171A2E]"
          />
          <input
            type="email"
            value={investorEmail}
            onChange={(e) => setInvestorEmail(e.target.value)}
            placeholder="Investor Email"
            className="rounded-lg border border-[#E9EAF2] bg-white px-3 py-2 text-xs text-[#171A2E]"
          />
        </div>
        <input
          type="text"
          required
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Outreach Email Subject *"
          className="w-full rounded-lg border border-[#E9EAF2] bg-white px-3 py-2 text-xs text-[#171A2E]"
        />
        <textarea
          rows={4}
          required
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Personalized investor outreach draft for WaoU Platform Team review & dispatch *"
          className="w-full rounded-lg border border-[#E9EAF2] bg-white px-3 py-2 text-xs text-[#171A2E]"
        />
        <div className="flex items-center justify-between">
          <span className="text-[11px] text-[#68738A] flex items-center gap-1">
            <Mail className="w-3.5 h-3.5 text-[#5368EA]" />
            Controlled by: WaoU Platform Team
          </span>
          <button
            type="submit"
            disabled={saving}
            className="btn-waou-gradient px-5 py-2 text-xs font-semibold disabled:opacity-60"
          >
            {saving ? 'Submitting...' : 'Submit for WaoU Outreach'}
          </button>
        </div>
      </form>

      {outreach.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs font-bold text-[#171A2E]">
            WaoU Outreach Queue ({outreach.length})
          </h3>
          {outreach.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-[#E9EAF2] bg-white p-3.5 space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#171A2E]">
                  {item.investorName}
                  {item.investorFirm ? ` — ${item.investorFirm}` : ''}
                </p>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-100 text-blue-800">
                  {item.status}
                </span>
              </div>
              <p className="text-xs font-medium text-[#334155]">{item.subject}</p>
              <p className="text-[11px] text-[#68738A] line-clamp-2">{item.body}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
