import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { getCurrentUser } from '@/lib/auth';
import {
  readDb,
  writeDb,
  WebsiteEvalState,
  MockInterviewState,
  OutreachEmailRecord,
  ScoredSegmentState,
  PitchDeckLibraryState,
} from '@/lib/store';
import {
  CONCEPT_NOTE_SECTIONS,
  WEBSITE_EVAL_SECTIONS,
  FINANCIAL_FORECAST_SECTIONS,
  TENTATIVE_VALUATION_SECTIONS,
  SEGMENT_MAX_SCORES,
} from '@/lib/iteration4Data';
import {
  evaluateScoredSegment,
  evaluateWebsiteSegment,
  evaluateMockInterviewAnswers,
} from '@/lib/scoring';

function getOrCreateScoredSegment(
  existing: ScoredSegmentState | undefined,
  specs: typeof CONCEPT_NOTE_SECTIONS
): ScoredSegmentState {
  if (existing && existing.sections) {
    return existing;
  }
  const sections: ScoredSegmentState['sections'] = {};
  for (const s of specs) {
    sections[s.id] = {
      content: '',
      score: 0,
      feedback: 'Not yet evaluated.',
    };
  }
  return { sections, totalScore: 0 };
}

function getOrCreateWebsiteEval(
  existing: WebsiteEvalState | undefined,
  defaultUrl: string
): WebsiteEvalState {
  if (existing && existing.sections) {
    return existing;
  }
  const sections: WebsiteEvalState['sections'] = {};
  for (const s of WEBSITE_EVAL_SECTIONS) {
    sections[s.id] = { content: '', score: 0, feedback: 'Not yet evaluated.' };
  }
  return {
    hasWebsite: defaultUrl ? true : null,
    websiteUrl: defaultUrl || '',
    websitePrompt: '',
    generatedWebsiteSummary: '',
    sections,
    totalScore: 0,
  };
}

function computeFrsBreakdown(db: ReturnType<typeof readDb>, userId: string) {
  const library: PitchDeckLibraryState = db.pitchDeckLibraryByUser[userId] || {
    primaryDecks: [],
    versions: [],
    selectedDeckId: null,
  };
  const selectedDeck =
    library.primaryDecks.find((d) => d.id === library.selectedDeckId) ||
    library.versions.find((d) => d.id === library.selectedDeckId) ||
    library.primaryDecks[0] ||
    null;

  const pitchDeck = Math.min(SEGMENT_MAX_SCORES.pitchDeck, selectedDeck?.totalScore || 0);
  const conceptNote = Math.min(
    SEGMENT_MAX_SCORES.conceptNote,
    db.conceptNoteEvalByUser[userId]?.totalScore || 0
  );
  const websiteEval = Math.min(
    SEGMENT_MAX_SCORES.websiteEval,
    db.websiteEvalByUser[userId]?.totalScore || 0
  );
  const financialForecast = Math.min(
    SEGMENT_MAX_SCORES.financialForecast,
    db.financialForecastByUser[userId]?.totalScore || 0
  );
  const tentativeValuation = Math.min(
    SEGMENT_MAX_SCORES.tentativeValuation,
    db.tentativeValuationByUser[userId]?.totalScore || 0
  );
  const dueDiligence = Math.min(
    SEGMENT_MAX_SCORES.dueDiligence,
    db.dueDiligenceEvalByUser[userId]?.totalScore || 0
  );
  const mockInterview = Math.min(
    SEGMENT_MAX_SCORES.mockInterview,
    db.mockInterviewByUser[userId]?.totalScore || 0
  );

  const totalFrs =
    pitchDeck +
    conceptNote +
    websiteEval +
    financialForecast +
    tentativeValuation +
    dueDiligence +
    mockInterview;

  return {
    pitchDeck,
    conceptNote,
    websiteEval,
    financialForecast,
    tentativeValuation,
    dueDiligence,
    mockInterview,
    totalFrs,
  };
}

export async function GET() {
  const user = getCurrentUser();
  if (!user || user.role !== 'startup') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const db = readDb();
  const pitchDeckLibrary = db.pitchDeckLibraryByUser[user.id] || {
    primaryDecks: [],
    versions: [],
    selectedDeckId: null,
  };
  const conceptNoteEval = getOrCreateScoredSegment(
    db.conceptNoteEvalByUser[user.id],
    CONCEPT_NOTE_SECTIONS
  );
  const websiteEval = getOrCreateWebsiteEval(
    db.websiteEvalByUser[user.id],
    user.websiteUrl || ''
  );
  const financialForecast = getOrCreateScoredSegment(
    db.financialForecastByUser[user.id],
    FINANCIAL_FORECAST_SECTIONS
  );
  const tentativeValuation = getOrCreateScoredSegment(
    db.tentativeValuationByUser[user.id],
    TENTATIVE_VALUATION_SECTIONS
  );
  const mockInterview: MockInterviewState = db.mockInterviewByUser[user.id] || {
    hasGiven: null,
    feedback: '',
    answers: {},
    totalScore: 0,
  };
  const outreach: OutreachEmailRecord[] = db.outreachByUser[user.id] || [];
  const teamInvites = db.teamInvitesByUser[user.id] || [];
  const frsBreakdown = computeFrsBreakdown(db, user.id);

  return NextResponse.json({
    pitchDeckLibrary,
    conceptNoteEval,
    websiteEval,
    financialForecast,
    tentativeValuation,
    mockInterview,
    outreach,
    teamInvites,
    frsBreakdown,
  });
}

export async function PATCH(request: Request) {
  const user = getCurrentUser();
  if (!user || user.role !== 'startup') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const db = readDb();

    if (body.conceptNoteSections && typeof body.conceptNoteSections === 'object') {
      db.conceptNoteEvalByUser[user.id] = evaluateScoredSegment(
        CONCEPT_NOTE_SECTIONS,
        db.conceptNoteEvalByUser[user.id],
        body.conceptNoteSections
      );
    }

    if (body.websiteEval && typeof body.websiteEval === 'object') {
      const current = getOrCreateWebsiteEval(
        db.websiteEvalByUser[user.id],
        user.websiteUrl || ''
      );
      const hasWebsite =
        typeof body.websiteEval.hasWebsite === 'boolean' ||
        body.websiteEval.hasWebsite === null
          ? body.websiteEval.hasWebsite
          : current.hasWebsite;
      const websiteUrl =
        typeof body.websiteEval.websiteUrl === 'string'
          ? body.websiteEval.websiteUrl.trim()
          : current.websiteUrl;
      const websitePrompt =
        typeof body.websiteEval.websitePrompt === 'string'
          ? body.websiteEval.websitePrompt
          : current.websitePrompt;

      let generatedWebsiteSummary = current.generatedWebsiteSummary;
      if (body.websiteEval.generateWebsite && websitePrompt.trim()) {
        const company = user.companyName || 'Your Startup';
        generatedWebsiteSummary = `Generated website blueprint for ${company} based on prompt: "${websitePrompt.trim()}". Sections prepared: Hero & Business One-Liner, Problem & Solution, Product Features & USP, Traction/Testimonials, Team & Contact (${user.email}).`;
      }

      const incomingSections: Record<string, string> = {};
      for (const spec of WEBSITE_EVAL_SECTIONS) {
        incomingSections[spec.id] =
          typeof body.websiteEval.sections?.[spec.id] === 'string'
            ? body.websiteEval.sections[spec.id]
            : current.sections?.[spec.id]?.content || '';
      }

      const evaluated = evaluateWebsiteSegment(
        hasWebsite,
        websiteUrl,
        websitePrompt,
        generatedWebsiteSummary,
        incomingSections
      );

      db.websiteEvalByUser[user.id] = {
        hasWebsite,
        websiteUrl,
        websitePrompt,
        generatedWebsiteSummary,
        sections: evaluated.sections,
        totalScore: evaluated.totalScore,
        evaluatedAt: new Date().toISOString(),
      };
    }

    if (body.financialForecastSections && typeof body.financialForecastSections === 'object') {
      db.financialForecastByUser[user.id] = evaluateScoredSegment(
        FINANCIAL_FORECAST_SECTIONS,
        db.financialForecastByUser[user.id],
        body.financialForecastSections
      );
    }

    if (body.tentativeValuationSections && typeof body.tentativeValuationSections === 'object') {
      db.tentativeValuationByUser[user.id] = evaluateScoredSegment(
        TENTATIVE_VALUATION_SECTIONS,
        db.tentativeValuationByUser[user.id],
        body.tentativeValuationSections
      );
    }

    if (body.mockInterview && typeof body.mockInterview === 'object') {
      const current: MockInterviewState = db.mockInterviewByUser[user.id] || {
        hasGiven: null,
        feedback: '',
        answers: {},
        totalScore: 0,
      };

      const hasGiven =
        typeof body.mockInterview.hasGiven === 'boolean' ||
        body.mockInterview.hasGiven === null
          ? body.mockInterview.hasGiven
          : current.hasGiven;

      const feedback =
        typeof body.mockInterview.feedback === 'string'
          ? body.mockInterview.feedback
          : current.feedback;

      const answers =
        body.mockInterview.answers && typeof body.mockInterview.answers === 'object'
          ? { ...current.answers, ...body.mockInterview.answers }
          : current.answers;

      let totalScore = current.totalScore;
      let evaluatedAt = current.evaluatedAt;
      let finalAnswers = answers;

      // Per spec: automatic full 25-point allocation applies ONLY when founder selects Yes
      if (hasGiven === true) {
        totalScore = SEGMENT_MAX_SCORES.mockInterview;
        evaluatedAt = new Date().toISOString();
      } else if (body.mockInterview.evaluateAnswers) {
        const res = evaluateMockInterviewAnswers(answers);
        finalAnswers = res.evaluatedAnswers;
        totalScore = res.totalScore;
        evaluatedAt = new Date().toISOString();
      } else if (hasGiven === false && current.hasGiven === true) {
        // Switching from Yes to No resets auto-25 until newly completed interview is evaluated
        totalScore = 0;
      }

      db.mockInterviewByUser[user.id] = {
        hasGiven,
        feedback,
        answers: finalAnswers,
        totalScore,
        evaluatedAt,
      };
    }

    if (body.outreachEntry && typeof body.outreachEntry === 'object') {
      const entry = body.outreachEntry as {
        investorName?: string;
        investorFirm?: string;
        investorEmail?: string;
        subject?: string;
        body?: string;
      };
      if (!entry.investorName?.trim() || !entry.subject?.trim() || !entry.body?.trim()) {
        return NextResponse.json(
          { error: 'Investor name, subject, and tailored outreach message are required.' },
          { status: 400 }
        );
      }

      const list = db.outreachByUser[user.id] || [];
      const record: OutreachEmailRecord = {
        id: crypto.randomUUID(),
        investorName: entry.investorName.trim(),
        investorFirm: String(entry.investorFirm || '').trim(),
        investorEmail: String(entry.investorEmail || '').trim(),
        subject: entry.subject.trim(),
        body: entry.body.trim(),
        controlledBy: 'WaoU Platform Team',
        status: 'Queued for WaoU Team',
        createdAt: new Date().toISOString(),
      };
      list.unshift(record);
      db.outreachByUser[user.id] = list;
    }

    writeDb(db);

    const frsBreakdown = computeFrsBreakdown(db, user.id);

    return NextResponse.json({
      success: true,
      conceptNoteEval: getOrCreateScoredSegment(
        db.conceptNoteEvalByUser[user.id],
        CONCEPT_NOTE_SECTIONS
      ),
      websiteEval: getOrCreateWebsiteEval(
        db.websiteEvalByUser[user.id],
        user.websiteUrl || ''
      ),
      financialForecast: getOrCreateScoredSegment(
        db.financialForecastByUser[user.id],
        FINANCIAL_FORECAST_SECTIONS
      ),
      tentativeValuation: getOrCreateScoredSegment(
        db.tentativeValuationByUser[user.id],
        TENTATIVE_VALUATION_SECTIONS
      ),
      mockInterview: db.mockInterviewByUser[user.id] || {
        hasGiven: null,
        feedback: '',
        answers: {},
        totalScore: 0,
      },
      outreach: db.outreachByUser[user.id] || [],
      frsBreakdown,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update workspace state';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
