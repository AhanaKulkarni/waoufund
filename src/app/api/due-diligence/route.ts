import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { readDb, writeDb } from '@/lib/store';
import { DUE_DILIGENCE_CATEGORIES } from '@/lib/iteration4Data';
import { evaluateDueDiligenceChecklist, verifyDueDiligenceItem } from '@/lib/scoring';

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
    const fileSize = typeof body?.fileSize === 'number' ? body.fileSize : undefined;
    const detailsText = typeof body?.detailsText === 'string' ? body.detailsText.trim() : undefined;
    const headerValid = typeof body?.headerValid === 'boolean' ? body.headerValid : true;

    const itemSpec = ALL_ITEMS.find((i) => i.id === itemId);
    if (!itemId || !itemSpec) {
      return NextResponse.json({ error: 'Invalid due diligence checklist item.' }, { status: 400 });
    }
    if (!fileName && !detailsText) {
      return NextResponse.json(
        { error: 'Please upload a document or provide required details.' },
        { status: 400 }
      );
    }

    const verification = verifyDueDiligenceItem({
      itemId,
      inputType: itemSpec.inputType,
      fileName,
      fileSize,
      detailsText,
      headerValid,
    });

    const db = readDb();
    const uploads = db.dueDiligenceUploadsByUser[user.id] || {};
    uploads[itemId] = {
      itemId,
      fileName: fileName || 'Details provided',
      fileSize,
      detailsText,
      verificationStatus: verification.verificationStatus,
      verificationNote: verification.verificationNote,
      uploadedAt: new Date().toISOString(),
    };
    db.dueDiligenceUploadsByUser[user.id] = uploads;
    writeDb(db);

    return NextResponse.json({ success: true, uploads });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to save due diligence item';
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
  const evaluation = evaluateDueDiligenceChecklist(uploads);

  db.dueDiligenceEvalByUser[user.id] = evaluation;
  writeDb(db);

  return NextResponse.json({ success: true, evaluation });
}
