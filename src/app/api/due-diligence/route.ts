import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { readDb, writeDb, DueDiligenceEvalResult } from '@/lib/store';
import { DUE_DILIGENCE_CATEGORIES } from '@/lib/iteration4Data';

const ALL_ITEMS = DUE_DILIGENCE_CATEGORIES.flatMap((cat) =>
  cat.items.map((item) => ({ ...item, categoryTitle: cat.title }))
);

export async function GET() {
  const user = getCurrentUser();
  if (!user || user.role !== 'startup') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const db = readDb();
  return NextResponse.json({
    uploads: db.dueDiligenceUploadsByUser[user.id] || {},
    evaluation: db.dueDiligenceEvalByUser[user.id] || null,
  });
}

export async function POST(request: Request) {
  const user = getCurrentUser();
  if (!user || user.role !== 'startup') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const itemId = String(body?.itemId || '').trim();
    const fileName = String(body?.fileName || '').trim();

    if (!itemId || !ALL_ITEMS.some((i) => i.id === itemId)) {
      return NextResponse.json({ error: 'Invalid due diligence checklist item.' }, { status: 400 });
    }
    if (!fileName) {
      return NextResponse.json({ error: 'Document file name is required.' }, { status: 400 });
    }

    const db = readDb();
    const uploads = db.dueDiligenceUploadsByUser[user.id] || {};
    uploads[itemId] = {
      itemId,
      fileName,
      uploadedAt: new Date().toISOString(),
    };
    db.dueDiligenceUploadsByUser[user.id] = uploads;
    writeDb(db);

    return NextResponse.json({ success: true, uploads });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to upload due diligence document';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const user = getCurrentUser();
  if (!user || user.role !== 'startup') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const itemId = String(searchParams.get('itemId') || '').trim();
    const db = readDb();
    const uploads = db.dueDiligenceUploadsByUser[user.id] || {};
    delete uploads[itemId];
    db.dueDiligenceUploadsByUser[user.id] = uploads;
    writeDb(db);

    return NextResponse.json({ success: true, uploads });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to remove document';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT() {
  const user = getCurrentUser();
  if (!user || user.role !== 'startup') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const db = readDb();
  const uploads = db.dueDiligenceUploadsByUser[user.id] || {};
  const missingItems = ALL_ITEMS.filter((item) => !uploads[item.id]).map((item) => item.name);
  const uploadedCount = ALL_ITEMS.length - missingItems.length;

  // Cross-block status integration
  const pitchSections = db.pitchDeckSectionsByUser[user.id] || {};
  const pitchCompleted = Object.values(pitchSections).filter((v) => v && v.trim()).length;
  const conceptSections = db.conceptNoteByUser[user.id] || {};
  const conceptCompleted = Object.values(conceptSections).filter((v) => v && v.trim()).length;
  const websiteState = db.websiteEvalByUser[user.id];
  const finSections = db.financialValuationByUser[user.id] || {};
  const finCompleted = Object.values(finSections).filter((v) => v && v.trim()).length;
  const mockState = db.mockInterviewByUser[user.id];

  const crossBlockSummary = [
    `Pitch Deck Sections: ${pitchCompleted}/11 completed`,
    `Concept Note: ${conceptCompleted}/7 completed`,
    `Website Evaluation: ${
      websiteState?.hasWebsite === true
        ? `Website recorded (${websiteState.websiteUrl || 'URL pending'})`
        : websiteState?.hasWebsite === false
        ? 'Website creation requested'
        : 'Pending'
    }`,
    `Financial Forecast & Valuation: ${finCompleted}/18 completed`,
    `Mock Interview: ${
      mockState?.hasGiven === true
        ? 'Completed'
        : mockState?.hasGiven === false
        ? 'Pending practice'
        : 'Not answered'
    }`,
  ].join(' | ');

  const evaluation: DueDiligenceEvalResult = {
    uploadedCount,
    totalCount: ALL_ITEMS.length,
    missingItems,
    feedback:
      missingItems.length === 0
        ? `All ${ALL_ITEMS.length} due diligence documents are uploaded. Cross-block check: ${crossBlockSummary}.`
        : `${uploadedCount} of ${ALL_ITEMS.length} documents uploaded (${missingItems.length} missing). Cross-block check: ${crossBlockSummary}.`,
    evaluatedAt: new Date().toISOString(),
  };

  db.dueDiligenceEvalByUser[user.id] = evaluation;
  writeDb(db);

  return NextResponse.json({ success: true, evaluation });
}
