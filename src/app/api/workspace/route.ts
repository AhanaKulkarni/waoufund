import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { getCurrentUser } from '@/lib/auth';
import {
  readDb,
  writeDb,
  WebsiteEvalState,
  MockInterviewState,
  OutreachEmailRecord,
  FrsState,
} from '@/lib/store';
import {
  PITCH_DECK_SECTIONS,
  CONCEPT_NOTE_SECTIONS,
  FINANCIAL_VALUATION_SECTIONS,
} from '@/lib/iteration4Data';

function buildInitialPitchSections(
  existing: Record<string, string> | undefined,
  frs: FrsState | undefined,
  companyName: string,
  companyOneLiner: string
): Record<string, string> {
  const result: Record<string, string> = {};
  const deckName = frs?.fileName || '';
  const problemArea = frs?.areas?.find((a) => a.id === 'problem' || a.name.toLowerCase().includes('problem'));
  const summary = problemArea?.approvedContent || problemArea?.generatedContent || '';

  for (const sec of PITCH_DECK_SECTIONS) {
    if (existing && typeof existing[sec.id] === 'string' && existing[sec.id].trim()) {
      result[sec.id] = existing[sec.id];
      continue;
    }

    if (sec.id === 'cover_page' && (companyName || deckName)) {
      result[sec.id] = [companyName, companyOneLiner, deckName ? `Source Deck: ${deckName}` : '']
        .filter(Boolean)
        .join(' — ');
    } else if (sec.id === 'solution' && companyOneLiner) {
      result[sec.id] = `One-Liner: ${companyOneLiner}`;
    } else if (sec.id === 'problem_statement' && summary) {
      result[sec.id] = `Extracted from deck evaluation: ${summary}`;
    } else {
      result[sec.id] = '';
    }
  }
  return result;
}

function buildInitialConceptNote(
  existing: Record<string, string> | undefined,
  pitchSections: Record<string, string>,
  frs: FrsState | undefined,
  companyName: string,
  companyOneLiner: string,
  companyWebsite: string
): Record<string, string> {
  const result: Record<string, string> = {};
  const hasDeck = Boolean(frs?.fileName);

  for (const sec of CONCEPT_NOTE_SECTIONS) {
    if (existing && typeof existing[sec.id] === 'string') {
      result[sec.id] = existing[sec.id];
      continue;
    }

    // ~50% sourced from pitch deck & company profile; never fabricate patents, traction, or achievements
    if (sec.id === 'usp_different') {
      result[sec.id] = pitchSections.usp_moat || '';
    } else if (sec.id === 'about_product') {
      const parts = [
        companyName ? `Company: ${companyName}` : '',
        companyOneLiner ? `Summary: ${companyOneLiner}` : '',
        pitchSections.solution ? `From Pitch Deck: ${pitchSections.solution}` : '',
        companyWebsite ? `Website: ${companyWebsite}` : '',
      ].filter(Boolean);
      result[sec.id] = parts.join('\n');
    } else if (sec.id === 'benefits') {
      result[sec.id] = pitchSections.problem_statement
        ? `Addresses: ${pitchSections.problem_statement}`
        : '';
    } else if (sec.id === 'applicability') {
      result[sec.id] = pitchSections.market_opportunity || '';
    } else if (sec.id === 'future_plans') {
      result[sec.id] = pitchSections.gtm_strategy || '';
    } else if (sec.id === 'patent' || sec.id === 'current_traction') {
      // Never fabricate patents or traction; leave blank for founder verification/input
      result[sec.id] = hasDeck ? '' : '';
    } else {
      result[sec.id] = '';
    }
  }
  return result;
}

function buildInitialFinancialValuation(
  existing: Record<string, string> | undefined
): Record<string, string> {
  const result: Record<string, string> = {};
  for (const sec of FINANCIAL_VALUATION_SECTIONS) {
    result[sec.id] = existing?.[sec.id] || '';
  }
  return result;
}

export async function GET() {
  const user = getCurrentUser();
  if (!user || user.role !== 'startup') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const db = readDb();
  const frs = db.frsByUser[user.id];
  const pitchDeckSections = buildInitialPitchSections(
    db.pitchDeckSectionsByUser[user.id],
    frs,
    user.companyName || '',
    user.companyDetails || ''
  );
  const conceptNote = buildInitialConceptNote(
    db.conceptNoteByUser[user.id],
    pitchDeckSections,
    frs,
    user.companyName || '',
    user.companyDetails || '',
    user.websiteUrl || ''
  );
  const websiteEval: WebsiteEvalState = db.websiteEvalByUser[user.id] || {
    hasWebsite: user.websiteUrl ? true : null,
    websiteUrl: user.websiteUrl || '',
    websiteCreationNotes: '',
  };
  const financialValuation = buildInitialFinancialValuation(db.financialValuationByUser[user.id]);
  const mockInterview: MockInterviewState = db.mockInterviewByUser[user.id] || {
    hasGiven: null,
    feedback: '',
    practiceNotes: '',
  };
  const outreach: OutreachEmailRecord[] = db.outreachByUser[user.id] || [];
  const teamInvites = db.teamInvitesByUser[user.id] || [];

  return NextResponse.json({
    pitchDeckSections,
    conceptNote,
    websiteEval,
    financialValuation,
    mockInterview,
    outreach,
    teamInvites,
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

    if (body.pitchDeckSections && typeof body.pitchDeckSections === 'object') {
      db.pitchDeckSectionsByUser[user.id] = {
        ...(db.pitchDeckSectionsByUser[user.id] || {}),
        ...body.pitchDeckSections,
      };
    }

    if (body.conceptNote && typeof body.conceptNote === 'object') {
      db.conceptNoteByUser[user.id] = {
        ...(db.conceptNoteByUser[user.id] || {}),
        ...body.conceptNote,
      };
    }

    if (body.websiteEval && typeof body.websiteEval === 'object') {
      const current = db.websiteEvalByUser[user.id] || {
        hasWebsite: null,
        websiteUrl: '',
        websiteCreationNotes: '',
      };
      db.websiteEvalByUser[user.id] = {
        hasWebsite:
          typeof body.websiteEval.hasWebsite === 'boolean' || body.websiteEval.hasWebsite === null
            ? body.websiteEval.hasWebsite
            : current.hasWebsite,
        websiteUrl:
          typeof body.websiteEval.websiteUrl === 'string'
            ? body.websiteEval.websiteUrl
            : current.websiteUrl,
        websiteCreationNotes:
          typeof body.websiteEval.websiteCreationNotes === 'string'
            ? body.websiteEval.websiteCreationNotes
            : current.websiteCreationNotes,
      };
    }

    if (body.financialValuation && typeof body.financialValuation === 'object') {
      db.financialValuationByUser[user.id] = {
        ...(db.financialValuationByUser[user.id] || {}),
        ...body.financialValuation,
      };
    }

    if (body.mockInterview && typeof body.mockInterview === 'object') {
      const current = db.mockInterviewByUser[user.id] || {
        hasGiven: null,
        feedback: '',
        practiceNotes: '',
      };
      db.mockInterviewByUser[user.id] = {
        hasGiven:
          typeof body.mockInterview.hasGiven === 'boolean' || body.mockInterview.hasGiven === null
            ? body.mockInterview.hasGiven
            : current.hasGiven,
        feedback:
          typeof body.mockInterview.feedback === 'string'
            ? body.mockInterview.feedback
            : current.feedback,
        practiceNotes:
          typeof body.mockInterview.practiceNotes === 'string'
            ? body.mockInterview.practiceNotes
            : current.practiceNotes,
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
          { error: 'Investor name, subject, and outreach message are required.' },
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

    return NextResponse.json({
      success: true,
      pitchDeckSections: db.pitchDeckSectionsByUser[user.id] || {},
      conceptNote: db.conceptNoteByUser[user.id] || {},
      websiteEval: db.websiteEvalByUser[user.id] || {
        hasWebsite: null,
        websiteUrl: '',
        websiteCreationNotes: '',
      },
      financialValuation: db.financialValuationByUser[user.id] || {},
      mockInterview: db.mockInterviewByUser[user.id] || {
        hasGiven: null,
        feedback: '',
        practiceNotes: '',
      },
      outreach: db.outreachByUser[user.id] || [],
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update workspace state';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
