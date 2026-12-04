import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { getCurrentUser } from '@/lib/auth';
import { readDb, writeDb, PitchDeckLibraryState, PitchDeckRecord } from '@/lib/store';
import { PITCH_DECK_SECTIONS } from '@/lib/iteration4Data';
import {
  buildPitchDeckSectionsFromText,
  evaluateTextSection,
  suggestPitchSectionImprovement,
} from '@/lib/scoring';

function extractRawTextFromUpload(buffer: Buffer, fileName: string): string {
  const raw = buffer.toString('latin1');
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
    extracted = `Uploaded file: ${fileName}`;
  }
  return extracted.slice(0, 18000);
}

function extractCompetitorsFromDeckText(
  rawText: string
): Array<{ name: string; websiteUrl: string }> {
  const results: Array<{ name: string; websiteUrl: string }> = [];
  const seen = new Set<string>();

  // Look for explicit URLs mentioned near competitor context or anywhere in deck
  const urlMatches = rawText.match(/(?:https?:\/\/|www\.)[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+/gi) || [];
  for (const rawUrl of urlMatches) {
    const clean = rawUrl.replace(/[.,;)]+$/, '');
    const host = clean.replace(/^https?:\/\/(www\.)?/i, '').split('/')[0];
    const nameGuess = host.split('.')[0];
    if (nameGuess && nameGuess.length >= 2 && !seen.has(nameGuess.toLowerCase())) {
      seen.add(nameGuess.toLowerCase());
      results.push({
        name: nameGuess.charAt(0).toUpperCase() + nameGuess.slice(1),
        websiteUrl: /^https?:\/\//i.test(clean) ? clean : `https://${clean}`,
      });
    }
    if (results.length >= 5) break;
  }

  // Look for "Competitors: X, Y, Z" patterns without inventing URLs
  const compMatch = rawText.match(
    /(?:competitors?|alternatives?|versus|vs\.?)[:\s-]+([A-Z][A-Za-z0-9 &.,-]{3,120})/i
  );
  if (compMatch?.[1]) {
    const parts = compMatch[1]
      .split(/,|;|\band\b|\bvs\.?\b/i)
      .map((p) => p.trim())
      .filter((p) => p.length >= 2 && p.length <= 40);
    for (const part of parts) {
      const cleanName = part.replace(/[^A-Za-z0-9 .&-]/g, '').trim();
      if (cleanName && !seen.has(cleanName.toLowerCase())) {
        seen.add(cleanName.toLowerCase());
        results.push({ name: cleanName, websiteUrl: '' });
      }
      if (results.length >= 6) break;
    }
  }

  return results;
}

function getOrCreateLibrary(db: ReturnType<typeof readDb>, userId: string): PitchDeckLibraryState {
  if (!db.pitchDeckLibraryByUser[userId]) {
    db.pitchDeckLibraryByUser[userId] = {
      primaryDecks: [],
      versions: [],
      selectedDeckId: null,
    };
  }
  return db.pitchDeckLibraryByUser[userId];
}

function findDeckById(lib: PitchDeckLibraryState, deckId: string | null): PitchDeckRecord | null {
  if (!deckId) return null;
  return (
    lib.primaryDecks.find((d) => d.id === deckId) ||
    lib.versions.find((d) => d.id === deckId) ||
    null
  );
}

export async function GET() {
  const user = getCurrentUser();
  if (!user || user.role !== 'startup') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const db = readDb();
  const library = getOrCreateLibrary(db, user.id);
  return NextResponse.json({ library });
}

export async function POST(request: Request) {
  const user = getCurrentUser();
  if (!user || user.role !== 'startup') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const contentType = request.headers.get('content-type') || '';
    let fileName = '';
    let kind = 'primary';
    let baseDeckId: string | undefined;
    let extractedText = '';

    if (contentType.includes('application/json')) {
      const body = await request.json();
      fileName = String(body?.fileName || '').trim();
      kind = String(body?.kind || 'primary');
      baseDeckId = String(body?.baseDeckId || '').trim() || undefined;
      extractedText = String(body?.extractedText || '').slice(0, 18000);
      if (!fileName) {
        return NextResponse.json(
          { error: 'Please select a PDF, PPT, or PPTX file.' },
          { status: 400 }
        );
      }
    } else {
      const formData = await request.formData();
      const file = formData.get('file') as File | null;
      kind = String(formData.get('kind') || 'primary');
      baseDeckId = String(formData.get('baseDeckId') || '').trim() || undefined;

      if (!file) {
        return NextResponse.json(
          { error: 'Please select a PDF, PPT, or PPTX file.' },
          { status: 400 }
        );
      }
      fileName = file.name;
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      extractedText = extractRawTextFromUpload(buffer, file.name);
    }

    const lower = fileName.toLowerCase();
    if (!lower.endsWith('.pdf') && !lower.endsWith('.ppt') && !lower.endsWith('.pptx')) {
      return NextResponse.json(
        { error: 'Unsupported format. Please upload PDF, PPT, or PPTX.' },
        { status: 400 }
      );
    }

    const db = readDb();
    const library = getOrCreateLibrary(db, user.id);

    if (kind === 'primary') {
      if (library.primaryDecks.length >= 3) {
        return NextResponse.json(
          { error: 'Maximum of 3 active primary pitch decks reached. Remove one or upload as an Updated Version.' },
          { status: 400 }
        );
      }
    } else {
      if (library.versions.length >= 5) {
        return NextResponse.json(
          { error: 'Maximum of 5 updated pitch deck versions reached.' },
          { status: 400 }
        );
      }
    }

    if (!extractedText.trim()) {
      extractedText = `Uploaded file: ${fileName}`;
    }
    const { sections, totalScore } = buildPitchDeckSectionsFromText(extractedText);
    const extractedCompetitors = extractCompetitorsFromDeckText(extractedText);

    let record: PitchDeckRecord;
    if (kind === 'primary') {
      const usedSlots = new Set(library.primaryDecks.map((d) => d.slotNumber));
      const slotNumber = ([1, 2, 3] as const).find((s) => !usedSlots.has(s)) || 1;
      record = {
        id: crypto.randomUUID(),
        slotNumber,
        label: `Pitch Deck ${slotNumber}`,
        isPrimary: true,
        fileName,
        uploadedAt: new Date().toISOString(),
        extractedText,
        sections,
        competitors: extractedCompetitors,
        totalScore,
      };
      library.primaryDecks.push(record);
      library.primaryDecks.sort((a, b) => (a.slotNumber || 0) - (b.slotNumber || 0));
    } else {
      const versionNumber = library.versions.length + 1;
      record = {
        id: crypto.randomUUID(),
        versionNumber,
        label: `Version ${versionNumber}`,
        isPrimary: false,
        baseDeckId,
        fileName,
        uploadedAt: new Date().toISOString(),
        extractedText,
        sections,
        competitors: extractedCompetitors,
        totalScore,
      };
      library.versions.push(record);
    }

    library.selectedDeckId = record.id;
    db.pitchDeckLibraryByUser[user.id] = library;
    writeDb(db);

    return NextResponse.json({ success: true, deck: record, library }, { status: 201 });
  } catch (err: unknown) {
    console.error('[POST /api/deck/versions] Upload failed:', err);
    return NextResponse.json(
      { error: 'Unable to process the pitch deck upload. Please try again.' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const user = getCurrentUser();
  if (!user || user.role !== 'startup') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const db = readDb();
    const library = getOrCreateLibrary(db, user.id);

    if (body.action === 'select') {
      const deckId = String(body.deckId || '');
      const target = findDeckById(library, deckId);
      if (!target) {
        return NextResponse.json({ error: 'Pitch deck not found.' }, { status: 404 });
      }
      library.selectedDeckId = target.id;
      writeDb(db);
      return NextResponse.json({ success: true, library, deck: target });
    }

    const deckId = String(body.deckId || library.selectedDeckId || '');
    const deck = findDeckById(library, deckId);
    if (!deck) {
      return NextResponse.json({ error: 'No pitch deck selected.' }, { status: 404 });
    }

    if (body.action === 'save_competitors') {
      const list = Array.isArray(body.competitors)
        ? (body.competitors as Array<{ name?: string; websiteUrl?: string }>)
            .map((c) => ({
              name: String(c?.name || '').trim(),
              websiteUrl: String(c?.websiteUrl || '').trim(),
            }))
            .filter((c) => c.name.length > 0)
        : [];
      deck.competitors = list;
      writeDb(db);
      return NextResponse.json({ success: true, deck, library });
    }

    const sectionId = String(body.sectionId || '');
    const spec = PITCH_DECK_SECTIONS.find((s) => s.id === sectionId);
    if (!spec) {
      return NextResponse.json({ error: 'Invalid pitch deck section.' }, { status: 400 });
    }

    const sec = deck.sections[sectionId] || {
      extractedText: '',
      founderText: '',
      aiSuggestedText: '',
      acceptedText: '',
      score: 0,
      feedback: '',
    };

    if (body.action === 'ask_ai') {
      const source =
        String(body.founderText || '').trim() ||
        sec.founderText ||
        sec.extractedText ||
        '';
      sec.aiSuggestedText = suggestPitchSectionImprovement(
        spec.label,
        source,
        user.companyName || '',
        user.companyDetails || ''
      );
      deck.sections[sectionId] = sec;
      writeDb(db);
      return NextResponse.json({ success: true, section: sec, library });
    }

    if (body.action === 'save_section') {
      if (typeof body.founderText === 'string') {
        sec.founderText = body.founderText;
      }
      if (typeof body.aiSuggestedText === 'string') {
        sec.aiSuggestedText = body.aiSuggestedText;
      }
      const accepted =
        typeof body.acceptedText === 'string' && body.acceptedText.trim()
          ? body.acceptedText.trim()
          : sec.founderText.trim() || (sec.extractedText.startsWith('No explicit "') ? '' : sec.extractedText.trim());

      sec.acceptedText = accepted;
      const evaluated = evaluateTextSection(accepted, spec.maxScore);
      sec.score = evaluated.score;
      sec.feedback = evaluated.feedback;

      deck.sections[sectionId] = sec;
      deck.totalScore = PITCH_DECK_SECTIONS.reduce(
        (sum, s) => sum + (deck.sections[s.id]?.score || 0),
        0
      );

      writeDb(db);
      return NextResponse.json({ success: true, section: sec, deck, library });
    }

    return NextResponse.json({ error: 'Unsupported action.' }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update pitch deck.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const user = getCurrentUser();
  if (!user || user.role !== 'startup') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const deckId = String(searchParams.get('deckId') || '');
  const db = readDb();
  const library = getOrCreateLibrary(db, user.id);

  library.primaryDecks = library.primaryDecks.filter((d) => d.id !== deckId);
  library.versions = library.versions.filter((d) => d.id !== deckId);

  if (library.selectedDeckId === deckId) {
    library.selectedDeckId =
      library.primaryDecks[0]?.id || library.versions[0]?.id || null;
  }

  writeDb(db);
  return NextResponse.json({ success: true, library });
}
