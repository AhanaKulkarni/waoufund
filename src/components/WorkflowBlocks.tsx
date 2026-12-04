'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Upload,
  Loader2,
  Mail,
  Mic,
  Square,
  Globe,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import {
  CONCEPT_NOTE_SECTIONS,
  WEBSITE_EVAL_SECTIONS,
  FINANCIAL_FORECAST_SECTIONS,
  TENTATIVE_VALUATION_SECTIONS,
  DUE_DILIGENCE_CATEGORIES,
  MOCK_INTERVIEW_QUESTIONS,
  ScoredSectionSpec,
} from '@/lib/iteration4Data';
import type {
  ScoredSegmentState,
  WebsiteEvalState,
  DueDiligenceUploadRecord,
  DueDiligenceEvalResult,
  MockInterviewState,
  MockInterviewAnswerRecord,
  OutreachEmailRecord,
} from '@/lib/store';

function ScoredSectionsBlock({
  title,
  subtitle,
  specs,
  segment,
  maxTotal,
  onSave,
  saving,
  saveLabel,
}: {
  title: string;
  subtitle: string;
  specs: ScoredSectionSpec[];
  segment: ScoredSegmentState;
  maxTotal: number;
  onSave: (sectionsContent: Record<string, string>) => Promise<void>;
  saving: boolean;
  saveLabel: string;
}) {
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({
    [specs[0]?.id || '']: true,
  });
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    const next: Record<string, string> = {};
    for (const s of specs) {
      next[s.id] = segment.sections?.[s.id]?.content || '';
    }
    setDraft(next);
  }, [segment, specs]);

  const handleSave = async () => {
    setSavedMsg('');
    await onSave(draft);
    setSavedMsg(`${title} evaluated and saved.`);
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E9EAF2] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#171A2E]">{title}</h2>
          <p className="text-xs text-[#68738A]">{subtitle}</p>
        </div>
        <div className="px-3.5 py-1.5 rounded-xl bg-[#FAFBFF] border border-[#E9EAF2] text-right">
          <span className="text-[11px] text-[#68738A] block">Segment Score</span>
          <span className="text-base font-bold text-[#5368EA]">
            {segment.totalScore || 0} / {maxTotal}
          </span>
        </div>
      </div>

      <div className="space-y-2">
        {specs.map((spec, idx) => {
          const isOpen = Boolean(openIds[spec.id]);
          const secEntry = segment.sections?.[spec.id];
          return (
            <div key={spec.id} className="rounded-xl border border-[#E9EAF2] bg-[#FAFBFF]">
              <button
                type="button"
                onClick={() =>
                  setOpenIds((prev) => ({ ...prev, [spec.id]: !prev[spec.id] }))
                }
                className="w-full flex items-center justify-between gap-2 px-4 py-2.5 text-left"
              >
                <span className="text-xs font-semibold text-[#171A2E]">
                  {idx + 1}. {spec.label}
                </span>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="text-xs font-bold text-[#5368EA]">
                    {secEntry?.score || 0} / {spec.maxScore}
                  </span>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-[#68738A]" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#68738A]" />
                  )}
                </div>
              </button>
              {isOpen && (
                <div className="px-4 pb-3.5 space-y-2">
                  <textarea
                    rows={3}
                    value={draft[spec.id] || ''}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, [spec.id]: e.target.value }))
                    }
                    placeholder={`Enter details for ${spec.label}...`}
                    className="w-full rounded-lg border border-[#E9EAF2] bg-white px-3 py-2 text-xs text-[#171A2E] focus:outline-none focus:border-[#5368EA]"
                  />
                  {secEntry?.feedback && (
                    <p className="text-[11px] text-[#475569]">{secEntry.feedback}</p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between pt-1">
        <span className="text-xs text-emerald-700 font-medium">{savedMsg}</span>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="btn-waou-gradient px-5 py-2 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
          {saveLabel}
        </button>
      </div>
    </div>
  );
}

export function ConceptNoteView({
  conceptNoteEval,
  onSave,
  saving,
}: {
  conceptNoteEval: ScoredSegmentState;
  onSave: (sections: Record<string, string>) => Promise<void>;
  saving: boolean;
}) {
  return (
    <ScoredSectionsBlock
      title="Concept Note Evaluation"
      subtitle="Complete all 8 scored subsections (75 points total)."
      specs={CONCEPT_NOTE_SECTIONS}
      segment={conceptNoteEval}
      maxTotal={75}
      onSave={onSave}
      saving={saving}
      saveLabel="Save & Evaluate Concept Note"
    />
  );
}

export function WebsiteEvaluationView({
  websiteEval,
  onSave,
  saving,
}: {
  websiteEval: WebsiteEvalState;
  onSave: (payload: {
    hasWebsite: boolean | null;
    websiteUrl: string;
    websitePrompt: string;
    generateWebsite?: boolean;
    sections: Record<string, string>;
  }) => Promise<void>;
  saving: boolean;
}) {
  const [hasWebsite, setHasWebsite] = useState<boolean | null>(websiteEval.hasWebsite);
  const [websiteUrl, setWebsiteUrl] = useState(websiteEval.websiteUrl || '');
  const [websitePrompt, setWebsitePrompt] = useState(websiteEval.websitePrompt || '');
  const [sectionDraft, setSectionDraft] = useState<Record<string, string>>({});
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    setHasWebsite(websiteEval.hasWebsite);
    setWebsiteUrl(websiteEval.websiteUrl || '');
    setWebsitePrompt(websiteEval.websitePrompt || '');
    const next: Record<string, string> = {};
    for (const s of WEBSITE_EVAL_SECTIONS) {
      next[s.id] = websiteEval.sections?.[s.id]?.content || '';
    }
    setSectionDraft(next);
  }, [websiteEval]);

  const handleSaveAll = async (generateWebsite = false) => {
    setSavedMsg('');
    await onSave({
      hasWebsite,
      websiteUrl,
      websitePrompt,
      generateWebsite,
      sections: sectionDraft,
    });
    setSavedMsg(
      generateWebsite
        ? 'Website blueprint generated and Website Evaluation updated.'
        : 'Website Evaluation saved and scored.'
    );
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E9EAF2] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#171A2E]">Website Evaluation</h2>
          <p className="text-xs text-[#68738A]">
            Evaluate your website across 12 criteria (50 points total) or create your own website.
          </p>
        </div>
        <div className="px-3.5 py-1.5 rounded-xl bg-[#FAFBFF] border border-[#E9EAF2] text-right">
          <span className="text-[11px] text-[#68738A] block">Website Score</span>
          <span className="text-base font-bold text-[#5368EA]">
            {websiteEval.totalScore || 0} / 50
          </span>
        </div>
      </div>

      {/* Do you have a website? Yes / No */}
      <div className="rounded-xl border border-[#E9EAF2] bg-[#FAFBFF] p-4 space-y-3">
        <p className="text-xs font-semibold text-[#171A2E]">Do you have a website?</p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => setHasWebsite(true)}
            className={`flex-1 py-2 rounded-lg border text-xs font-semibold ${
              hasWebsite === true
                ? 'border-[#5368EA] bg-[#DDEBFF]/50 text-[#5368EA]'
                : 'border-[#E9EAF2] bg-white text-[#68738A]'
            }`}
          >
            Yes
          </button>
          <button
            type="button"
            onClick={() => setHasWebsite(false)}
            className={`flex-1 py-2 rounded-lg border text-xs font-semibold ${
              hasWebsite === false
                ? 'border-[#5368EA] bg-[#DDEBFF]/50 text-[#5368EA]'
                : 'border-[#E9EAF2] bg-white text-[#68738A]'
            }`}
          >
            No
          </button>
        </div>

        {hasWebsite === true && (
          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            <input
              type="url"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              placeholder="Enter website URL (e.g. https://yourcompany.com)"
              className="flex-1 rounded-lg border border-[#E9EAF2] bg-white px-3 py-2 text-xs text-[#171A2E]"
            />
            <button
              type="button"
              onClick={() => handleSaveAll(false)}
              disabled={saving}
              className="btn-waou-gradient px-4 py-2 text-xs font-semibold"
            >
              Submit URL
            </button>
          </div>
        )}

        {hasWebsite === false && (
          <div className="rounded-xl border border-[#5368EA]/30 bg-white p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#171A2E] flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-[#5368EA]" />
                Create Your Own Website
              </span>
              <span className="text-[11px] font-semibold text-[#5368EA]">
                Create Your Website
              </span>
            </div>
            <textarea
              rows={3}
              value={websitePrompt}
              onChange={(e) => setWebsitePrompt(e.target.value)}
              placeholder="Describe the website you require (pages, target audience, product highlights, contact details)..."
              className="w-full rounded-lg border border-[#E9EAF2] bg-[#FAFBFF] px-3 py-2 text-xs text-[#171A2E]"
            />
            <button
              type="button"
              onClick={() => handleSaveAll(true)}
              disabled={saving || !websitePrompt.trim()}
              className="btn-waou-gradient px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Generate Website
            </button>
            {websiteEval.generatedWebsiteSummary && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                {websiteEval.generatedWebsiteSummary}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 12 Scored Website Subsections (50 points total) */}
      <div className="space-y-2">
        {WEBSITE_EVAL_SECTIONS.map((spec, idx) => {
          const isOpen = Boolean(openIds[spec.id]);
          const secEntry = websiteEval.sections?.[spec.id];
          return (
            <div key={spec.id} className="rounded-xl border border-[#E9EAF2] bg-[#FAFBFF]">
              <button
                type="button"
                onClick={() =>
                  setOpenIds((prev) => ({ ...prev, [spec.id]: !prev[spec.id] }))
                }
                className="w-full flex items-center justify-between gap-2 px-4 py-2 text-left"
              >
                <span className="text-xs font-semibold text-[#171A2E]">
                  {idx + 1}. {spec.label}
                </span>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="text-xs font-bold text-[#5368EA]">
                    {secEntry?.score || 0} / {spec.maxScore}
                  </span>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-[#68738A]" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#68738A]" />
                  )}
                </div>
              </button>
              {isOpen && (
                <div className="px-4 pb-3 space-y-1.5">
                  <textarea
                    rows={2}
                    value={sectionDraft[spec.id] || ''}
                    onChange={(e) =>
                      setSectionDraft((prev) => ({ ...prev, [spec.id]: e.target.value }))
                    }
                    placeholder={`Enter or verify ${spec.label}...`}
                    className="w-full rounded-lg border border-[#E9EAF2] bg-white px-3 py-2 text-xs text-[#171A2E]"
                  />
                  {secEntry?.feedback && (
                    <p className="text-[11px] text-[#475569]">{secEntry.feedback}</p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between pt-1">
        <span className="text-xs text-emerald-700 font-medium">{savedMsg}</span>
        <button
          type="button"
          onClick={() => handleSaveAll(false)}
          disabled={saving}
          className="btn-waou-gradient px-5 py-2 text-xs font-semibold disabled:opacity-60"
        >
          {saving ? 'Evaluating...' : 'Save & Evaluate Website'}
        </button>
      </div>
    </div>
  );
}

export function FinancialForecastView({
  financialForecast,
  onSave,
  saving,
}: {
  financialForecast: ScoredSegmentState;
  onSave: (sections: Record<string, string>) => Promise<void>;
  saving: boolean;
}) {
  return (
    <ScoredSectionsBlock
      title="Financial Forecast"
      subtitle="Complete all 11 Financial Forecast subsections (250 points total)."
      specs={FINANCIAL_FORECAST_SECTIONS}
      segment={financialForecast}
      maxTotal={250}
      onSave={onSave}
      saving={saving}
      saveLabel="Save & Evaluate Financial Forecast"
    />
  );
}

export function TentativeValuationView({
  tentativeValuation,
  onSave,
  saving,
}: {
  tentativeValuation: ScoredSegmentState;
  onSave: (sections: Record<string, string>) => Promise<void>;
  saving: boolean;
}) {
  return (
    <ScoredSectionsBlock
      title="Tentative Valuation"
      subtitle="Complete all 6 Tentative Valuation subsections (50 points total)."
      specs={TENTATIVE_VALUATION_SECTIONS}
      segment={tentativeValuation}
      maxTotal={50}
      onSave={onSave}
      saving={saving}
      saveLabel="Save & Evaluate Tentative Valuation"
    />
  );
}

async function verifyFileSignature(file: File): Promise<boolean> {
  if (file.size < 100) return false;
  const lower = file.name.toLowerCase();
  const headerBuf = await file.slice(0, 8).arrayBuffer();
  const bytes = new Uint8Array(headerBuf);
  if (lower.endsWith('.pdf')) {
    return bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46; // %PDF
  }
  if (lower.endsWith('.png')) {
    return bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  }
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) {
    return bytes[0] === 0xff && bytes[1] === 0xd8;
  }
  if (lower.endsWith('.docx') || lower.endsWith('.xlsx') || lower.endsWith('.pptx')) {
    return bytes[0] === 0x50 && bytes[1] === 0x4b; // PK zip container
  }
  return true;
}

function StatusCircleIndicator({ rec }: { rec?: DueDiligenceUploadRecord }) {
  const isSubmitted = Boolean(rec && (rec.fileName || rec.detailsText));
  if (!isSubmitted) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-800">
        <span
          className="w-3 h-3 rounded-full bg-amber-400 ring-2 ring-amber-200 flex-shrink-0"
          title="Missing document"
        />
        <span>Missing</span>
      </span>
    );
  }
  if (rec?.verificationStatus === 'invalid') {
    return (
      <span
        className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-red-700"
        title={rec.verificationNote || 'Verification failed'}
      >
        <span className="w-3 h-3 rounded-full bg-red-500 ring-2 ring-red-200 flex-shrink-0" />
        <span>Invalid / Failed Check</span>
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-800"
      title={rec?.verificationNote || 'Verified'}
    >
      <span className="w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-emerald-200 flex-shrink-0" />
      <span>{rec?.fileName ? `Verified (${rec.fileName})` : 'Verified'}</span>
    </span>
  );
}

export function DueDiligenceView({
  uploads,
  evaluation,
  onSaveItem,
  onEvaluate,
  evaluating,
}: {
  uploads: Record<string, DueDiligenceUploadRecord>;
  evaluation: DueDiligenceEvalResult | null;
  onSaveItem: (payload: {
    itemId: string;
    fileName?: string;
    fileSize?: number;
    detailsText?: string;
    headerValid?: boolean;
  }) => Promise<void>;
  onEvaluate: () => Promise<void>;
  evaluating: boolean;
}) {
  const [detailsDraft, setDetailsDraft] = useState<Record<string, string>>({});

  useEffect(() => {
    const next: Record<string, string> = {};
    for (const [k, v] of Object.entries(uploads)) {
      if (v.detailsText) next[k] = v.detailsText;
    }
    setDetailsDraft(next);
  }, [uploads]);

  return (
    <div className="bg-white rounded-2xl border border-[#E9EAF2] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#171A2E]">Due Diligence</h2>
          <p className="text-xs text-[#68738A]">
            Upload required documents or enter details across Categories A–K (200 points total).
          </p>
        </div>
        <div className="px-3.5 py-1.5 rounded-xl bg-[#FAFBFF] border border-[#E9EAF2] text-right">
          <span className="text-[11px] text-[#68738A] block">Due Diligence Score</span>
          <span className="text-base font-bold text-[#5368EA]">
            {evaluation?.totalScore || 0} / 200
          </span>
        </div>
      </div>

      <div className="space-y-4">
        {DUE_DILIGENCE_CATEGORIES.map((category) => {
          const catEval = evaluation?.categoryScores?.[category.id];
          return (
            <div key={category.id} className="rounded-xl border border-[#E9EAF2] overflow-hidden">
              <div className="bg-[#F8FAFC] px-4 py-2.5 border-b border-[#E9EAF2] flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-[#171A2E]">{category.title}</h3>
                <span className="text-xs font-bold text-[#5368EA]">
                  {catEval?.score ?? 0} / {category.maxScore}
                </span>
              </div>

              <div className="divide-y divide-[#E9EAF2]">
                {category.items.map((item) => {
                  const rec = uploads[item.id];
                  const isSubmitted = Boolean(rec && (rec.fileName || rec.detailsText));
                  return (
                    <div
                      key={item.id}
                      className="flex flex-col gap-1 px-4 py-2.5 bg-white"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <span className="text-xs text-[#171A2E] font-medium">{item.name}</span>

                        {item.inputType === 'details' ? (
                          <div className="flex items-center gap-2.5 flex-shrink-0">
                            <input
                              type="text"
                              value={detailsDraft[item.id] ?? rec?.detailsText ?? ''}
                              onChange={(e) =>
                                setDetailsDraft((prev) => ({
                                  ...prev,
                                  [item.id]: e.target.value,
                                }))
                              }
                              placeholder="Enter details..."
                              className="rounded-lg border border-[#E9EAF2] bg-[#FAFBFF] px-2.5 py-1 text-xs text-[#171A2E] w-44"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                onSaveItem({
                                  itemId: item.id,
                                  detailsText: detailsDraft[item.id] || '',
                                })
                              }
                              className="rounded-lg border border-[#E9EAF2] bg-[#FAFBFF] px-2.5 py-1 text-[11px] font-semibold text-[#5368EA] hover:bg-[#DDEBFF]/40"
                            >
                              Save
                            </button>
                            <StatusCircleIndicator rec={rec} />
                          </div>
                        ) : (
                          <div className="flex items-center gap-2.5 flex-shrink-0">
                            <StatusCircleIndicator rec={rec} />
                            <label className="cursor-pointer rounded-lg border border-[#E9EAF2] bg-[#FAFBFF] px-2.5 py-1 text-[11px] font-semibold text-[#5368EA] hover:bg-[#DDEBFF]/40 flex items-center gap-1">
                              <Upload className="w-3 h-3" />
                              <span>{isSubmitted ? 'Replace' : 'Upload'}</span>
                              <input
                                type="file"
                                className="hidden"
                                onChange={async (e) => {
                                  const f = e.target.files?.[0];
                                  if (f) {
                                    const headerValid = await verifyFileSignature(f);
                                    await onSaveItem({
                                      itemId: item.id,
                                      fileName: f.name,
                                      fileSize: f.size,
                                      headerValid,
                                    });
                                  }
                                }}
                              />
                            </label>
                          </div>
                        )}
                      </div>
                      {rec?.verificationStatus === 'invalid' && rec.verificationNote && (
                        <p className="text-[11px] text-red-600">{rec.verificationNote}</p>
                      )}
                    </div>
                  );
                })}
              </div>

              {catEval?.feedback && (
                <div className="px-4 py-2 bg-[#FAFBFF] border-t border-[#E9EAF2] text-[11px] text-[#475569]">
                  {catEval.feedback}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={onEvaluate}
          disabled={evaluating}
          className="btn-waou-gradient px-6 py-2.5 text-xs font-semibold inline-flex items-center gap-2 disabled:opacity-60"
        >
          {evaluating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
          Evaluate
        </button>
      </div>

      {evaluation && (
        <div className="rounded-xl border border-[#E9EAF2] bg-[#F8FAFC] p-4 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#171A2E]">
              Due Diligence Evaluation: {evaluation.totalScore} / 200 ({evaluation.uploadedCount} /{' '}
              {evaluation.totalCount} items)
            </span>
            <span className="text-[11px] text-[#68738A]">
              {new Date(evaluation.evaluatedAt).toLocaleString()}
            </span>
          </div>
          <p className="text-xs text-[#334155]">{evaluation.feedback}</p>
        </div>
      )}
    </div>
  );
}

export function MockInterviewView({
  mockInterview,
  onSave,
  saving,
}: {
  mockInterview: MockInterviewState;
  onSave: (payload: {
    hasGiven?: boolean | null;
    feedback?: string;
    answers?: Record<string, MockInterviewAnswerRecord>;
    evaluateAnswers?: boolean;
  }) => Promise<void>;
  saving: boolean;
}) {
  const [hasGiven, setHasGiven] = useState<boolean | null>(mockInterview.hasGiven);
  const [feedback, setFeedback] = useState(mockInterview.feedback || '');
  const [answers, setAnswers] = useState<Record<string, MockInterviewAnswerRecord>>(
    mockInterview.answers || {}
  );
  const [recordingId, setRecordingId] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [recError, setRecError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState('');

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  useEffect(() => {
    setHasGiven(mockInterview.hasGiven);
    setFeedback(mockInterview.feedback || '');
    setAnswers(mockInterview.answers || {});
  }, [mockInterview]);

  const stopRecording = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setRecordingId(null);
  };

  const startRecording = async (questionId: string, limitSeconds: number) => {
    setRecError(null);
    if (recordingId) stopRecording();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          const dataUrl = typeof reader.result === 'string' ? reader.result : '';
          setAnswers((prev) => ({
            ...prev,
            [questionId]: {
              questionId,
              transcript: prev[questionId]?.transcript || '',
              audioDataUrl: dataUrl,
              durationSeconds: limitSeconds - secondsLeft,
            },
          }));
        };
        reader.readAsDataURL(blob);
      };

      // Optional browser speech-to-text transcription
      const win = window as unknown as {
        SpeechRecognition?: new () => {
          continuous: boolean;
          interimResults: boolean;
          lang: string;
          onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
          start: () => void;
          stop: () => void;
        };
        webkitSpeechRecognition?: new () => {
          continuous: boolean;
          interimResults: boolean;
          lang: string;
          onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
          start: () => void;
          stop: () => void;
        };
      };
      const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
      if (SpeechRec) {
        const recognition = new SpeechRec();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';
        recognition.onresult = (event) => {
          let fullText = '';
          for (let i = 0; i < event.results.length; i++) {
            fullText += event.results[i][0].transcript + ' ';
          }
          setAnswers((prev) => ({
            ...prev,
            [questionId]: {
              ...(prev[questionId] || { questionId, durationSeconds: limitSeconds }),
              transcript: fullText.trim(),
            },
          }));
        };
        recognition.start();
        recognitionRef.current = recognition;
      }

      recorder.start();
      setRecordingId(questionId);
      setSecondsLeft(limitSeconds);

      timerRef.current = setInterval(() => {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            stopRecording();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch {
      setRecError(
        'Microphone access unavailable or denied. You can still type or edit your transcript directly below the question.'
      );
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E9EAF2] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#171A2E]">Mock Interview</h2>
          <p className="text-xs text-[#68738A]">Have you given the mock interview?</p>
        </div>
        <div className="px-3.5 py-1.5 rounded-xl bg-[#FAFBFF] border border-[#E9EAF2] text-right">
          <span className="text-[11px] text-[#68738A] block">Mock Interview Score</span>
          <span className="text-base font-bold text-[#5368EA]">
            {mockInterview.totalScore || 0} / 25
          </span>
        </div>
      </div>

      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => {
            setHasGiven(true);
            onSave({ hasGiven: true, feedback });
          }}
          className={`flex-1 py-2.5 rounded-xl border text-xs font-semibold ${
            hasGiven === true
              ? 'border-[#5368EA] bg-[#DDEBFF]/50 text-[#5368EA]'
              : 'border-[#E9EAF2] bg-[#FAFBFF] text-[#68738A]'
          }`}
        >
          Yes
        </button>
        <button
          type="button"
          onClick={() => {
            setHasGiven(false);
            onSave({ hasGiven: false });
          }}
          className={`flex-1 py-2.5 rounded-xl border text-xs font-semibold ${
            hasGiven === false
              ? 'border-[#5368EA] bg-[#DDEBFF]/50 text-[#5368EA]'
              : 'border-[#E9EAF2] bg-[#FAFBFF] text-[#68738A]'
          }`}
        >
          No
        </button>
      </div>

      {hasGiven === true && (
        <div className="space-y-3 rounded-xl border border-[#E9EAF2] bg-[#FAFBFF] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#171A2E]">
              Mock Interview Completed (25 / 25 points allocated)
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <textarea
            rows={4}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Enter and review your mock interview feedback..."
            className="w-full rounded-xl border border-[#E9EAF2] bg-white px-3.5 py-2.5 text-xs text-[#171A2E]"
          />
          <div className="flex items-center justify-between">
            <span className="text-xs text-emerald-700 font-medium">{savedMsg}</span>
            <button
              type="button"
              onClick={async () => {
                setSavedMsg('');
                await onSave({ hasGiven: true, feedback });
                setSavedMsg('Mock interview feedback saved.');
              }}
              disabled={saving}
              className="btn-waou-gradient px-5 py-2 text-xs font-semibold"
            >
              Save Feedback
            </button>
          </div>
        </div>
      )}

      {hasGiven === false && (
        <div className="space-y-3">
          {recError && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
              {recError}
            </div>
          )}

          {MOCK_INTERVIEW_QUESTIONS.map((q, idx) => {
            const ans = answers[q.id];
            const isRecording = recordingId === q.id;
            return (
              <div
                key={q.id}
                className="rounded-xl border border-[#E9EAF2] bg-[#FAFBFF] p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#171A2E]">
                    Q{idx + 1}. {q.prompt} ({q.seconds} seconds)
                  </span>
                  <div className="flex items-center gap-2">
                    {isRecording ? (
                      <button
                        type="button"
                        onClick={stopRecording}
                        className="rounded-lg bg-red-600 text-white px-3 py-1.5 text-[11px] font-semibold inline-flex items-center gap-1"
                      >
                        <Square className="w-3 h-3" />
                        Stop ({secondsLeft}s)
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => startRecording(q.id, q.seconds)}
                        className="btn-waou-outline px-3 py-1.5 text-[11px] font-semibold inline-flex items-center gap-1"
                      >
                        <Mic className="w-3 h-3 text-[#5368EA]" />
                        {ans?.audioDataUrl ? 'Re-record' : 'Record Voice'}
                      </button>
                    )}
                  </div>
                </div>

                {ans?.audioDataUrl && (
                  <audio controls src={ans.audioDataUrl} className="w-full h-8" />
                )}

                <textarea
                  rows={2}
                  value={ans?.transcript || ''}
                  onChange={(e) =>
                    setAnswers((prev) => ({
                      ...prev,
                      [q.id]: {
                        questionId: q.id,
                        transcript: e.target.value,
                        audioDataUrl: prev[q.id]?.audioDataUrl,
                        durationSeconds: prev[q.id]?.durationSeconds || q.seconds,
                      },
                    }))
                  }
                  placeholder="Voice transcript appears here (editable for review)..."
                  className="w-full rounded-lg border border-[#E9EAF2] bg-white px-3 py-2 text-xs text-[#171A2E]"
                />
                {ans?.feedback && (
                  <p className="text-[11px] text-[#475569]">
                    <strong>Evaluation:</strong> {ans.feedback}
                  </p>
                )}
              </div>
            );
          })}

          <div className="flex items-center justify-between pt-1">
            <span className="text-xs text-emerald-700 font-medium">{savedMsg}</span>
            <button
              type="button"
              onClick={async () => {
                setSavedMsg('');
                await onSave({
                  hasGiven: false,
                  answers,
                  evaluateAnswers: true,
                });
                setSavedMsg('Mock interview answers evaluated.');
              }}
              disabled={saving}
              className="btn-waou-gradient px-5 py-2 text-xs font-semibold disabled:opacity-60"
            >
              {saving ? 'Evaluating...' : 'Evaluate Mock Interview'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function WaouEmailOutlookView({
  outreach,
  onSubmitOutreach,
  saving,
  contextSummary,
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
  contextSummary: {
    companyName: string;
    oneLiner: string;
    selectedDeckLabel: string;
    pitchScore: number;
    conceptScore: number;
    financialScore: number;
    valuationScore: number;
    dueDiligenceScore: number;
    fundAsk: string;
  };
}) {
  const [investorName, setInvestorName] = useState('');
  const [investorFirm, setInvestorFirm] = useState('');
  const [investorEmail, setInvestorEmail] = useState('');
  const [subject, setSubject] = useState(
    `${contextSummary.companyName || 'Startup'} — Tailored Investor Introduction`
  );
  const [body, setBody] = useState(
    `Dear [Investor Name],\n\nOn behalf of ${contextSummary.companyName || 'our company'} (${contextSummary.oneLiner || 'Company One-Liner'}), we are sharing our latest fundraising dossier prepared on WaoU Fund:\n- Selected Deck: ${contextSummary.selectedDeckLabel} (${contextSummary.pitchScore}/250)\n- Concept Note: ${contextSummary.conceptScore}/75 | Financial Forecast: ${contextSummary.financialScore}/250 | Tentative Valuation: ${contextSummary.valuationScore}/50\n- Due Diligence Readiness: ${contextSummary.dueDiligenceScore}/200\n- Funding Ask: ${contextSummary.fundAsk || 'As detailed in our Fund Ask section'}\n\nWarm regards,\nWaoU Platform Team`
  );
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await onSubmitOutreach({ investorName, investorFirm, investorEmail, subject, body });
      setInvestorName('');
      setInvestorFirm('');
      setInvestorEmail('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to queue investor outreach.');
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E9EAF2] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#171A2E]">WaoU Email Outlook</h2>
          <p className="text-xs text-[#68738A]">
            Tailored investor emails prepared and sent by WaoU / the authorised platform team on
            behalf of your company (unscored; excluded from FRS).
          </p>
        </div>
        <span className="px-3 py-1 rounded-full bg-[#DDEBFF]/60 text-[#5368EA] text-xs font-semibold">
          Email to Investor
        </span>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-3 rounded-xl border border-[#E9EAF2] bg-[#FAFBFF] p-4"
      >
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
          placeholder="Tailored Email Subject *"
          className="w-full rounded-lg border border-[#E9EAF2] bg-white px-3 py-2 text-xs text-[#171A2E]"
        />
        <textarea
          rows={5}
          required
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="w-full rounded-lg border border-[#E9EAF2] bg-white px-3 py-2 text-xs text-[#171A2E]"
        />
        <div className="flex items-center justify-between">
          <span className="text-[11px] text-[#68738A] flex items-center gap-1">
            <Mail className="w-3.5 h-3.5 text-[#5368EA]" />
            Controlled &amp; Sent by: WaoU / Authorised Platform Team
          </span>
          <button
            type="submit"
            disabled={saving}
            className="btn-waou-gradient px-5 py-2 text-xs font-semibold disabled:opacity-60"
          >
            {saving ? 'Preparing...' : 'Email to Investor'}
          </button>
        </div>
      </form>

      {outreach.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs font-bold text-[#171A2E]">
            WaoU Investor Outreach Log ({outreach.length})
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
