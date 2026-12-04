'use client';

import React, { useState, useEffect } from 'react';
import {
  Upload,
  Plus,
  Trash2,
  Sparkles,
  CheckCircle2,
  Loader2,
  Eye,
  X,
  FileText,
} from 'lucide-react';
import { PITCH_DECK_SECTIONS } from '@/lib/iteration4Data';
import type { PitchDeckLibraryState, PitchDeckRecord, CompetitorEntry } from '@/lib/store';

interface CompetitorResearchResult {
  name: string;
  websiteUrl: string;
  verifiedSource: boolean;
  quickSummary: string;
  detailed: {
    productsServices: string;
    businessPositioning: string;
    valueProposition: string;
    featuresOfferings: string;
    marketPresence: string;
    differentiation: string;
    sourceReference: string;
  };
}

interface CompetitorUpdateItem {
  competitorName: string;
  update: string;
  source: string;
  publishedDate: string;
  verified: boolean;
}

interface PitchDeckWorkspaceProps {
  library: PitchDeckLibraryState;
  onLibraryChange: (library: PitchDeckLibraryState) => void;
}

export default function PitchDeckWorkspace({
  library,
  onLibraryChange,
}: PitchDeckWorkspaceProps) {
  const [selectedSectionId, setSelectedSectionId] = useState<string>(PITCH_DECK_SECTIONS[0].id);
  const [founderText, setFounderText] = useState('');
  const [aiSuggestedText, setAiSuggestedText] = useState('');
  const [uploading, setUploading] = useState(false);
  const [savingSection, setSavingSection] = useState(false);
  const [askingAi, setAskingAi] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [showUpdatedDeckModal, setShowUpdatedDeckModal] = useState(false);

  // Competitor Analysis state inside Competitor Analysis section
  const [competitors, setCompetitors] = useState<CompetitorEntry[]>([]);
  const [savingCompetitors, setSavingCompetitors] = useState(false);
  const [researchMode, setResearchMode] = useState<'quick' | 'detailed' | 'updates' | null>(null);
  const [researchLoading, setResearchLoading] = useState(false);
  const [researchResults, setResearchResults] = useState<CompetitorResearchResult[]>([]);
  const [realtimeUpdates, setRealtimeUpdates] = useState<CompetitorUpdateItem[]>([]);

  const selectedDeck: PitchDeckRecord | null =
    library.primaryDecks.find((d) => d.id === library.selectedDeckId) ||
    library.versions.find((d) => d.id === library.selectedDeckId) ||
    library.primaryDecks[0] ||
    library.versions[0] ||
    null;

  const activeSpec =
    PITCH_DECK_SECTIONS.find((s) => s.id === selectedSectionId) || PITCH_DECK_SECTIONS[0];
  const activeSection = selectedDeck?.sections?.[activeSpec.id];

  useEffect(() => {
    if (activeSection) {
      setFounderText(activeSection.founderText || '');
      setAiSuggestedText(activeSection.aiSuggestedText || '');
    } else {
      setFounderText('');
      setAiSuggestedText('');
    }
    setStatusMsg(null);
  }, [selectedDeck?.id, activeSpec.id, activeSection]);

  useEffect(() => {
    setCompetitors(selectedDeck?.competitors || []);
    setResearchResults([]);
    setRealtimeUpdates([]);
    setResearchMode(null);
  }, [selectedDeck?.id, selectedDeck?.competitors]);

  const handleSaveCompetitors = async (nextList?: CompetitorEntry[]) => {
    if (!selectedDeck) return;
    setError(null);
    setSavingCompetitors(true);
    try {
      const res = await fetch('/api/deck/versions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_competitors',
          deckId: selectedDeck.id,
          competitors: nextList ?? competitors,
        }),
      });
      const data = await parseJsonSafely(res);
      if (!res.ok) {
        throw new Error(data.error || 'Could not save competitor list.');
      }
      if (data.library) onLibraryChange(data.library);
      setStatusMsg('Competitor list saved.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save competitor list.');
    } finally {
      setSavingCompetitors(false);
    }
  };

  const handleCompetitorResearch = async (mode: 'quick' | 'detailed' | 'updates') => {
    setError(null);
    setResearchMode(mode);
    setResearchLoading(true);
    try {
      const res = await fetch('/api/competitors/research', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, competitors }),
      });
      const data = await parseJsonSafely(res);
      if (!res.ok) {
        throw new Error(data.error || 'Competitor research failed.');
      }
      if (mode === 'updates') {
        setRealtimeUpdates(data.updates || []);
      } else {
        setResearchResults(data.results || []);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Competitor research failed.');
    } finally {
      setResearchLoading(false);
    }
  };

  const all12Completed = Boolean(
    selectedDeck &&
      PITCH_DECK_SECTIONS.every((s) => Boolean(selectedDeck.sections?.[s.id]?.acceptedText?.trim()))
  );

  const parseJsonSafely = async (res: Response) => {
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      return res.json();
    }
    const rawText = await res.text().catch(() => '');
    if (res.status === 413 || /request entity too large/i.test(rawText)) {
      throw new Error('The uploaded file payload is too large for the server. Please try again.');
    }
    throw new Error(`Upload request failed (HTTP ${res.status}). Please try again.`);
  };

  const extractClientDeckText = async (file: File): Promise<string> => {
    const slice = file.slice(0, 2_000_000);
    const buffer = await slice.arrayBuffer();
    const raw = new TextDecoder('latin1').decode(buffer);

    const parenStrings: string[] = [];
    const parenRegex = /\(([^()\\]{2,140})\)/g;
    let match: RegExpExecArray | null;
    while ((match = parenRegex.exec(raw)) !== null && parenStrings.length < 1800) {
      const cleaned = match[1].replace(/[^\x20-\x7E]/g, ' ').trim();
      if (cleaned.length >= 2 && /[a-zA-Z0-9]{2,}/.test(cleaned)) {
        parenStrings.push(cleaned);
      }
    }

    let extracted = parenStrings.join(' ');
    if (extracted.length < 80) {
      const asciiRuns = raw.match(/[A-Za-z0-9 ,.%$₹:;\-/]{5,}/g) || [];
      extracted = asciiRuns.slice(0, 900).join(' ');
    }
    if (!extracted.trim()) {
      extracted = `Uploaded file: ${file.name}`;
    }
    return extracted.slice(0, 18000);
  };

  const handleUpload = async (file: File, kind: 'primary' | 'version') => {
    setError(null);
    setStatusMsg(null);

    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.pdf') && !lower.endsWith('.ppt') && !lower.endsWith('.pptx')) {
      setError('Unsupported format. Please upload a PDF, PPT, or PPTX file.');
      return;
    }

    setUploading(true);
    try {
      const extractedText = await extractClientDeckText(file);
      const res = await fetch('/api/deck/versions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: file.name,
          fileSize: file.size,
          extractedText,
          kind,
          baseDeckId: kind === 'version' && selectedDeck ? selectedDeck.id : undefined,
        }),
      });
      const data = await parseJsonSafely(res);
      if (!res.ok) {
        throw new Error(data.error || 'Failed to upload pitch deck.');
      }
      onLibraryChange(data.library);
      setStatusMsg(
        kind === 'primary'
          ? `Uploaded ${data.deck.label} (${data.deck.fileName}).`
          : `Saved ${data.deck.label} (${data.deck.fileName}).`
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSelectDeck = async (deckId: string) => {
    setError(null);
    try {
      const res = await fetch('/api/deck/versions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'select', deckId }),
      });
      const data = await parseJsonSafely(res);
      if (res.ok && data.library) {
        onLibraryChange(data.library);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not select deck.');
    }
  };

  const handleRemoveDeck = async (deckId: string) => {
    setError(null);
    try {
      const res = await fetch(`/api/deck/versions?deckId=${encodeURIComponent(deckId)}`, {
        method: 'DELETE',
      });
      const data = await parseJsonSafely(res);
      if (res.ok && data.library) {
        onLibraryChange(data.library);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not remove deck.');
    }
  };

  const handleAskAi = async () => {
    if (!selectedDeck) return;
    setError(null);
    setAskingAi(true);
    try {
      const res = await fetch('/api/deck/versions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'ask_ai',
          deckId: selectedDeck.id,
          sectionId: activeSpec.id,
          founderText,
        }),
      });
      const data = await parseJsonSafely(res);
      if (!res.ok) {
        throw new Error(data.error || 'Unable to generate AI suggestion.');
      }
      onLibraryChange(data.library);
      setAiSuggestedText(data.section?.aiSuggestedText || '');
      setStatusMsg('AI suggestion generated below for your review.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'AI suggestion failed.');
    } finally {
      setAskingAi(false);
    }
  };

  const handleSaveSection = async () => {
    if (!selectedDeck) return;
    setError(null);
    setSavingSection(true);
    try {
      const res = await fetch('/api/deck/versions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_section',
          deckId: selectedDeck.id,
          sectionId: activeSpec.id,
          founderText,
          aiSuggestedText,
        }),
      });
      const data = await parseJsonSafely(res);
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save section.');
      }
      onLibraryChange(data.library);
      setStatusMsg(
        `Saved & re-evaluated "${activeSpec.label}": ${data.section.score} / ${activeSpec.maxScore} pts.`
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSavingSection(false);
    }
  };

  const hasAnyDeck = library.primaryDecks.length > 0 || library.versions.length > 0;

  return (
    <div className="space-y-4">
      {/* Header Card: Segment Score & Primary / Versioned Decks */}
      <div className="bg-white rounded-2xl border border-[#E9EAF2] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-[#171A2E]">Pitch Deck Evaluation</h1>
            <p className="text-xs text-[#68738A]">
              Manage up to 3 primary pitch decks and up to 5 updated versions without overwriting
              earlier files.
            </p>
          </div>
          <div className="px-3.5 py-1.5 rounded-xl bg-[#FAFBFF] border border-[#E9EAF2] text-right">
            <span className="text-[11px] text-[#68738A] block">Pitch Deck Score</span>
            <span className="text-base font-bold text-[#5368EA]">
              {selectedDeck ? selectedDeck.totalScore : 0} / 250
            </span>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-700">
            {error}
          </div>
        )}
        {statusMsg && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs text-emerald-800">
            {statusMsg}
          </div>
        )}

        {/* Initial Large Upload Panel ONLY when no deck is uploaded yet */}
        {!hasAnyDeck && (
          <label className="block border-2 border-dashed border-[#E9EAF2] hover:border-[#5368EA]/50 rounded-2xl p-6 bg-[#FAFBFF] text-center cursor-pointer transition-colors">
            <input
              type="file"
              accept=".pdf,.ppt,.pptx"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleUpload(f, 'primary');
              }}
            />
            {uploading ? (
              <div className="flex flex-col items-center gap-2 py-2">
                <Loader2 className="w-6 h-6 animate-spin text-[#5368EA]" />
                <span className="text-xs font-medium text-[#5368EA]">
                  Uploading &amp; Extracting 12 Sections...
                </span>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 py-2">
                <Upload className="w-6 h-6 text-[#5368EA]" />
                <span className="text-sm font-semibold text-[#171A2E]">
                  Upload Your Primary Pitch Deck (PDF, PPT, PPTX)
                </span>
                <span className="text-xs text-[#68738A]">
                  You can store up to 3 primary decks and 5 updated versions.
                </span>
              </div>
            )}
          </label>
        )}

        {/* Primary Pitch Decks (Max 3) — Compact Selectable Tiles */}
        {hasAnyDeck && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#171A2E]">
                Primary Pitch Decks ({library.primaryDecks.length} / 3)
              </span>
              {library.primaryDecks.length < 3 && (
                <label className="cursor-pointer inline-flex items-center gap-1 rounded-lg border border-[#E9EAF2] bg-[#FAFBFF] hover:bg-white px-2.5 py-1 text-xs font-semibold text-[#5368EA]">
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Primary Deck</span>
                  <input
                    type="file"
                    accept=".pdf,.ppt,.pptx"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUpload(f, 'primary');
                      e.target.value = '';
                    }}
                  />
                </label>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {library.primaryDecks.map((deck) => {
                const isSelected = selectedDeck?.id === deck.id;
                return (
                  <div
                    key={deck.id}
                    className={`rounded-xl border p-3 transition-all flex flex-col justify-between gap-2 ${
                      isSelected
                        ? 'border-[#5368EA] bg-[#DDEBFF]/30 shadow-xs'
                        : 'border-[#E9EAF2] bg-[#FAFBFF] hover:bg-white'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectDeck(deck.id)}
                      className="text-left space-y-1"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-[#171A2E]">{deck.label}</span>
                        {isSelected && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#5368EA] text-white">
                            Selected
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#475569] truncate">{deck.fileName}</p>
                      <p className="text-[11px] font-semibold text-[#5368EA]">
                        {deck.totalScore} / 250 pts
                      </p>
                    </button>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleRemoveDeck(deck.id)}
                        className="text-[11px] text-red-600 hover:text-red-700 inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" />
                        Remove
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Separate Area: Updated Decks / Versions (Max 5) */}
            <div className="pt-3 border-t border-[#E9EAF2] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#171A2E]">
                  Updated Deck Versions ({library.versions.length} / 5)
                </span>
                {library.versions.length < 5 && (
                  <label className="cursor-pointer inline-flex items-center gap-1 rounded-lg border border-[#E9EAF2] bg-[#FAFBFF] hover:bg-white px-2.5 py-1 text-xs font-semibold text-[#5368EA]">
                    <Plus className="w-3.5 h-3.5" />
                    <span>Upload Updated Version</span>
                    <input
                      type="file"
                      accept=".pdf,.ppt,.pptx"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUpload(f, 'version');
                        e.target.value = '';
                      }}
                    />
                  </label>
                )}
              </div>

              {library.versions.length === 0 ? (
                <p className="text-[11px] text-[#68738A]">
                  No updated versions uploaded yet. Uploading a version preserves all primary decks.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {library.versions.map((ver) => {
                    const isSelected = selectedDeck?.id === ver.id;
                    return (
                      <div
                        key={ver.id}
                        className={`rounded-xl border p-2.5 flex items-center justify-between gap-2 ${
                          isSelected
                            ? 'border-[#5368EA] bg-[#DDEBFF]/30'
                            : 'border-[#E9EAF2] bg-[#FAFBFF]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectDeck(ver.id)}
                          className="text-left min-w-0 flex-1"
                        >
                          <div className="text-[11px] font-bold text-[#171A2E]">{ver.label}</div>
                          <div className="text-[10px] text-[#68738A] truncate">{ver.fileName}</div>
                          <div className="text-[10px] font-semibold text-[#5368EA]">
                            {ver.totalScore} / 250
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveDeck(ver.id)}
                          aria-label={`Remove ${ver.label}`}
                          className="text-red-500 hover:text-red-700 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 12 Scored Sections Selector + Active Section Review Workspace */}
      {selectedDeck && (
        <div className="bg-white rounded-2xl border border-[#E9EAF2] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#171A2E]">
                12 Scored Pitch Deck Sections — {selectedDeck.label}
              </h2>
              <p className="text-[11px] text-[#68738A]">
                Select any section to review extracted text, edit manually, ask AI to improve, and
                re-evaluate.
              </p>
            </div>
            {all12Completed && (
              <button
                type="button"
                onClick={() => setShowUpdatedDeckModal(true)}
                className="btn-waou-gradient px-4 py-2 text-xs font-semibold flex items-center gap-1.5"
              >
                <Eye className="w-3.5 h-3.5" />
                View Updated Pitch Deck
              </button>
            )}
          </div>

          {/* 12 Section Pills */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
            {PITCH_DECK_SECTIONS.map((sec, idx) => {
              const secState = selectedDeck.sections?.[sec.id];
              const isSelected = activeSpec.id === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setSelectedSectionId(sec.id)}
                  className={`rounded-xl border px-3 py-2 text-left transition-all flex items-center justify-between gap-2 ${
                    isSelected
                      ? 'border-[#5368EA] bg-[#DDEBFF]/35'
                      : 'border-[#E9EAF2] bg-[#FAFBFF] hover:bg-white'
                  }`}
                >
                  <span className="text-xs font-medium text-[#171A2E] truncate">
                    {idx + 1}. {sec.label}
                  </span>
                  <span className="text-[11px] font-bold text-[#5368EA] flex-shrink-0">
                    {secState?.score || 0}/{sec.maxScore}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Section Review: Step 1 Extract -> Step 2 Founder Edit -> Step 3 Ask AI -> Step 4 Save & Re-evaluate */}
          <div className="rounded-2xl border border-[#E9EAF2] bg-[#FAFBFF] p-4 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[#171A2E]">{activeSpec.label}</h3>
                {activeSpec.hint && (
                  <p className="text-[11px] text-[#5368EA]">{activeSpec.hint}</p>
                )}
              </div>
              <span className="px-2.5 py-1 rounded-full bg-white border border-[#E9EAF2] text-xs font-bold text-[#5368EA]">
                {activeSection?.score || 0} / {activeSpec.maxScore} pts
              </span>
            </div>

            {activeSection?.feedback && (
              <p className="text-[11px] text-[#475569] bg-white rounded-lg border border-[#E9EAF2] px-3 py-2">
                <strong className="text-[#171A2E]">Evaluation Feedback:</strong>{' '}
                {activeSection.feedback}
              </p>
            )}

            {/* Step 1: Extracted Source Text */}
            <div>
              <label className="block text-[11px] font-semibold text-[#171A2E] mb-1">
                1. Extracted Source Text (from {selectedDeck.fileName})
              </label>
              <div className="rounded-xl border border-[#E9EAF2] bg-white px-3.5 py-2.5 text-xs text-[#334155] leading-relaxed">
                {activeSection?.extractedText || 'No extracted text available.'}
              </div>
            </div>

            {/* Step 2: Founder-Edited Version */}
            <div>
              <label className="block text-[11px] font-semibold text-[#171A2E] mb-1">
                2. Founder-Edited Text
              </label>
              <textarea
                rows={4}
                value={founderText}
                onChange={(e) => setFounderText(e.target.value)}
                placeholder={`Enter or refine your updated version for ${activeSpec.label}...`}
                className="w-full rounded-xl border border-[#E9EAF2] bg-white px-3.5 py-2.5 text-xs text-[#171A2E] focus:outline-none focus:border-[#5368EA]"
              />
            </div>

            {/* Step 3: Ask AI to Improve (Reviewable & Editable, Never Silently Applied) */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleAskAi}
                  disabled={askingAi}
                  className="btn-waou-outline px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  {askingAi ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5 text-[#5368EA]" />
                  )}
                  Ask AI to Improve
                </button>

                {aiSuggestedText && (
                  <button
                    type="button"
                    onClick={() => setFounderText(aiSuggestedText)}
                    className="text-xs font-semibold text-[#5368EA] hover:underline"
                  >
                    Accept AI Suggestion into Founder Edit
                  </button>
                )}
              </div>

              {aiSuggestedText && (
                <div>
                  <label className="block text-[11px] font-semibold text-[#5368EA] mb-1">
                    3. AI-Suggested Text (Review &amp; Edit Before Accepting)
                  </label>
                  <textarea
                    rows={3}
                    value={aiSuggestedText}
                    onChange={(e) => setAiSuggestedText(e.target.value)}
                    className="w-full rounded-xl border border-[#5368EA]/30 bg-white px-3.5 py-2.5 text-xs text-[#171A2E]"
                  />
                </div>
              )}
            </div>

            {/* Step 4: Save & Re-evaluate */}
            <div className="flex items-center justify-end pt-1">
              <button
                type="button"
                onClick={handleSaveSection}
                disabled={savingSection}
                className="btn-waou-gradient px-5 py-2 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                {savingSection ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                )}
                Save &amp; Re-evaluate Section
              </button>
            </div>

            {/* Competitor Analysis Sub-Workflow (A: Competitor List, B: Quick Research, C: Detailed Research, D: Get Real-Time Updates) */}
            {activeSpec.id === 'competitor_analysis' && (
              <div className="mt-4 pt-4 border-t border-[#E9EAF2] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-[#171A2E]">
                      Competitor List &amp; Public Research
                    </h4>
                    <p className="text-[11px] text-[#68738A]">
                      Review competitors extracted from your pitch deck or update their official
                      website URLs before running research.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setCompetitors((prev) => [...prev, { name: '', websiteUrl: '' }])
                    }
                    className="btn-waou-outline px-2.5 py-1 text-[11px] font-semibold inline-flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    Add Competitor
                  </button>
                </div>

                {competitors.length === 0 ? (
                  <p className="text-[11px] text-[#68738A] bg-white rounded-xl border border-[#E9EAF2] p-3">
                    No competitors were automatically detected in the uploaded pitch deck. Click
                    &quot;Add Competitor&quot; to enter competitor names and official website URLs.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {competitors.map((comp, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-white rounded-xl border border-[#E9EAF2] p-2.5"
                      >
                        <input
                          type="text"
                          value={comp.name}
                          onChange={(e) =>
                            setCompetitors((prev) =>
                              prev.map((c, i) =>
                                i === idx ? { ...c, name: e.target.value } : c
                              )
                            )
                          }
                          placeholder="Competitor Name"
                          className="sm:col-span-5 rounded-lg border border-[#E9EAF2] bg-[#FAFBFF] px-2.5 py-1.5 text-xs text-[#171A2E]"
                        />
                        <input
                          type="text"
                          value={comp.websiteUrl}
                          onChange={(e) =>
                            setCompetitors((prev) =>
                              prev.map((c, i) =>
                                i === idx ? { ...c, websiteUrl: e.target.value } : c
                              )
                            )
                          }
                          placeholder="Official Website URL (or leave blank if unavailable)"
                          className="sm:col-span-6 rounded-lg border border-[#E9EAF2] bg-[#FAFBFF] px-2.5 py-1.5 text-xs text-[#171A2E]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setCompetitors((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label="Remove competitor"
                          className="sm:col-span-1 text-red-500 hover:text-red-700 flex justify-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSaveCompetitors()}
                    disabled={savingCompetitors}
                    className="btn-waou-outline px-3 py-1.5 text-xs font-semibold"
                  >
                    {savingCompetitors ? 'Saving...' : 'Save Competitor List'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCompetitorResearch('quick')}
                    disabled={researchLoading || competitors.length === 0}
                    className="btn-waou-gradient px-3.5 py-1.5 text-xs font-semibold disabled:opacity-60"
                  >
                    Quick Research
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCompetitorResearch('detailed')}
                    disabled={researchLoading || competitors.length === 0}
                    className="btn-waou-gradient px-3.5 py-1.5 text-xs font-semibold disabled:opacity-60"
                  >
                    Detailed Research
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCompetitorResearch('updates')}
                    disabled={researchLoading || competitors.length === 0}
                    className="btn-waou-outline px-3.5 py-1.5 text-xs font-semibold disabled:opacity-60"
                  >
                    Get Real-Time Updates
                  </button>
                </div>

                {researchLoading && (
                  <div className="flex items-center gap-2 text-xs text-[#5368EA]">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Fetching publicly available competitor information...</span>
                  </div>
                )}

                {!researchLoading && researchMode === 'quick' && researchResults.length > 0 && (
                  <div className="space-y-2">
                    <h5 className="text-xs font-bold text-[#171A2E]">Quick Research Findings</h5>
                    {researchResults.map((r, i) => (
                      <div
                        key={i}
                        className="rounded-xl border border-[#E9EAF2] bg-white p-3 space-y-1 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#171A2E]">{r.name}</span>
                          <span className="text-[11px] text-[#5368EA] truncate">
                            {r.websiteUrl}
                          </span>
                        </div>
                        <p className="text-[#334155]">{r.quickSummary}</p>
                      </div>
                    ))}
                  </div>
                )}

                {!researchLoading && researchMode === 'detailed' && researchResults.length > 0 && (
                  <div className="space-y-3">
                    <h5 className="text-xs font-bold text-[#171A2E]">
                      Detailed Research (Competitor-by-Competitor)
                    </h5>
                    {researchResults.map((r, i) => (
                      <div
                        key={i}
                        className="rounded-xl border border-[#E9EAF2] bg-white p-3.5 space-y-1.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2 border-b border-[#E9EAF2] pb-1.5">
                          <span className="font-bold text-[#171A2E]">{r.name}</span>
                          <span className="text-[11px] text-[#5368EA]">
                            Source: {r.detailed.sourceReference}
                          </span>
                        </div>
                        <p>
                          <strong>Products &amp; Services:</strong> {r.detailed.productsServices}
                        </p>
                        <p>
                          <strong>Business Positioning:</strong> {r.detailed.businessPositioning}
                        </p>
                        <p>
                          <strong>Value Proposition:</strong> {r.detailed.valueProposition}
                        </p>
                        <p>
                          <strong>Features &amp; Offerings:</strong> {r.detailed.featuresOfferings}
                        </p>
                        <p>
                          <strong>Market Presence:</strong> {r.detailed.marketPresence}
                        </p>
                        <p>
                          <strong>Differentiation:</strong> {r.detailed.differentiation}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {!researchLoading && researchMode === 'updates' && realtimeUpdates.length > 0 && (
                  <div className="space-y-2">
                    <h5 className="text-xs font-bold text-[#171A2E]">
                      Real-Time Public Updates
                    </h5>
                    {realtimeUpdates.map((u, i) => (
                      <div
                        key={i}
                        className="rounded-xl border border-[#E9EAF2] bg-white p-3 space-y-1 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#171A2E]">{u.competitorName}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              u.verified
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {u.verified ? 'Verified Public Source' : 'Unconfirmed / Unavailable'}
                          </span>
                        </div>
                        <p className="text-[#334155]">{u.update}</p>
                        <p className="text-[11px] text-[#68738A]">
                          Source: {u.source} • Date: {u.publishedDate}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* View Updated Pitch Deck Modal */}
      {showUpdatedDeckModal && selectedDeck && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="bg-white rounded-2xl border border-[#E9EAF2] w-full max-w-3xl max-h-[88vh] flex flex-col shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#E9EAF2]">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#5368EA]" />
                <h3 className="text-base font-bold text-[#171A2E]">
                  Updated Pitch Deck — {selectedDeck.label} ({selectedDeck.totalScore} / 250)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowUpdatedDeckModal(false)}
                className="p-1 text-[#68738A] hover:text-[#171A2E]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-3">
              {PITCH_DECK_SECTIONS.map((sec, idx) => {
                const s = selectedDeck.sections?.[sec.id];
                return (
                  <div
                    key={sec.id}
                    className="rounded-xl border border-[#E9EAF2] bg-[#FAFBFF] p-4 space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#171A2E]">
                        Slide {idx + 1}: {sec.label}
                      </span>
                      <span className="text-xs font-semibold text-[#5368EA]">
                        {s?.score || 0} / {sec.maxScore}
                      </span>
                    </div>
                    <p className="text-xs text-[#334155] whitespace-pre-wrap">
                      {s?.acceptedText || 'No saved content.'}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
