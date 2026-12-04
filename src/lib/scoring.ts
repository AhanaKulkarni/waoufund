import {
  PITCH_DECK_SECTIONS,
  CONCEPT_NOTE_SECTIONS,
  WEBSITE_EVAL_SECTIONS,
  FINANCIAL_FORECAST_SECTIONS,
  TENTATIVE_VALUATION_SECTIONS,
  DUE_DILIGENCE_CATEGORIES,
  MOCK_INTERVIEW_QUESTIONS,
  ScoredSectionSpec,
} from './iteration4Data';
import type {
  PitchDeckSectionState,
  ScoredSegmentState,
  ScoredSectionEntry,
  DueDiligenceUploadRecord,
  DueDiligenceEvalResult,
  MockInterviewAnswerRecord,
} from './store';

/**
 * Scores a text section honestly based on length, specificity (numbers/metrics), and keyword relevance.
 * Incomplete or empty sections never receive full marks by default.
 */
export function evaluateTextSection(
  text: string,
  maxScore: number,
  keywords?: RegExp
): { score: number; feedback: string } {
  const clean = text.trim();
  if (!clean) {
    return {
      score: 0,
      feedback: 'No content provided yet. Add specific details to earn points.',
    };
  }

  const words = clean.split(/\s+/).filter(Boolean).length;
  const hasMetrics = /\d+[%$₹kmbKMB]?|\b(20\d{2}|TAM|SAM|SOM|CAC|LTV|ARR|MRR|ROI|MoM|YoY)\b/i.test(
    clean
  );
  const keywordMatch = keywords ? keywords.test(clean) : true;

  let ratio = 0.25;
  if (words >= 8) ratio = 0.45;
  if (words >= 20) ratio = 0.65;
  if (words >= 40) ratio = 0.8;
  if (words >= 55 && hasMetrics && keywordMatch) ratio = 0.95;
  if (words >= 75 && hasMetrics && keywordMatch) ratio = 1.0;

  const score = Math.min(maxScore, Math.max(1, Math.round(maxScore * ratio)));

  if (score >= maxScore * 0.85) {
    return { score, feedback: 'Strong, well-detailed section with clear specifics.' };
  }
  if (score >= maxScore * 0.55) {
    return {
      score,
      feedback: 'Good foundation. Add measurable metrics, numbers, or clearer justification to maximize this score.',
    };
  }
  return {
    score,
    feedback: 'Brief or incomplete. Expand with concrete facts, metrics, and structured reasoning.',
  };
}

const PITCH_KEYWORDS: Record<string, RegExp> = {
  cover_page: /\b(company|founder|deck|contact|email|website|tagline|mission)\b/i,
  problem_statement: /\b(problem|pain|gap|inefficien|challenge|cost|delay|customer)\b/i,
  solution: /\b(solution|platform|product|automate|workflow|app|system|service)\b/i,
  business_one_liner: /\b(we|build|help|for|enabling|platform|company|startup|msme)\b/i,
  features_usp: /\b(usp|unique|moat|proprietary|feature|advantage|patent|defensib)\b/i,
  market_opportunity: /\b(tam|sam|som|market|billion|million|crore|cagr|growth)\b/i,
  competitor_analysis: /\b(competitor|alternative|landscape|compare|advantage|matrix|versus|vs)\b/i,
  gtm_strategy: /\b(gtm|go-to-market|channel|acquisition|sales|marketing|partner|funnel)\b/i,
  revenue_model: /\b(revenue|pricing|subscription|saas|margin|commission|arpu|ltv|cac|unit)\b/i,
  fund_ask: /\b(ask|raise|fund|equity|runway|allocation|use of funds|milestone|months)\b/i,
  team_advisors: /\b(founder|ceo|cto|team|advisor|experience|years|background|built)\b/i,
  final_slide: /\b(thank|contact|email|phone|linkedin|q&a|invest|next)\b/i,
};

export function extractPitchDeckSectionText(
  rawText: string,
  sectionId: string,
  sectionLabel: string
): string {
  const clean = rawText.replace(/\s+/g, ' ').trim();
  if (!clean) return '';

  const sentences = clean
    .split(/(?<=[.!?])\s+|\s{3,}/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 12);

  const regex = PITCH_KEYWORDS[sectionId];
  if (regex) {
    const matched = sentences.filter((s) => regex.test(s)).slice(0, 3);
    if (matched.length > 0) {
      return matched.join(' ').slice(0, 700);
    }
  }

  // Fallback slice by section index if deck has unstructured text
  const idx = PITCH_DECK_SECTIONS.findIndex((s) => s.id === sectionId);
  if (idx >= 0 && sentences.length > 0) {
    const start = Math.floor((idx / PITCH_DECK_SECTIONS.length) * sentences.length);
    const slice = sentences.slice(start, start + 2).join(' ').trim();
    if (slice) return slice.slice(0, 600);
  }

  return `No explicit "${sectionLabel}" text was detected in the uploaded deck file.`;
}

export function buildPitchDeckSectionsFromText(
  rawText: string
): { sections: Record<string, PitchDeckSectionState>; totalScore: number } {
  const sections: Record<string, PitchDeckSectionState> = {};
  let totalScore = 0;

  for (const spec of PITCH_DECK_SECTIONS) {
    const extracted = extractPitchDeckSectionText(rawText, spec.id, spec.label);
    const isMissingMsg = extracted.startsWith('No explicit "');
    const evalInput = isMissingMsg ? '' : extracted;
    const { score, feedback } = evaluateTextSection(
      evalInput,
      spec.maxScore,
      PITCH_KEYWORDS[spec.id]
    );
    sections[spec.id] = {
      extractedText: extracted,
      founderText: '',
      aiSuggestedText: '',
      acceptedText: isMissingMsg ? '' : extracted,
      score,
      feedback,
    };
    totalScore += score;
  }

  return { sections, totalScore };
}

export function suggestPitchSectionImprovement(
  sectionLabel: string,
  sourceText: string,
  companyName: string,
  businessOneLiner: string
): string {
  const base = sourceText.trim();
  const name = companyName || 'Your startup';
  const contextLine = businessOneLiner ? ` (${businessOneLiner})` : '';

  if (!base || base.startsWith('No explicit "')) {
    return `[Suggested ${sectionLabel} for ${name}${contextLine}]: Clearly state the core facts, target metrics, and quantifiable outcomes for ${sectionLabel}. Replace placeholders with verified company data before accepting.`;
  }

  return `${base}\n\n[AI Clarity & Investor-Readiness Suggestion for ${sectionLabel}]: Strengthen with 1-2 quantifiable metrics (e.g., % impact, unit economics, or timeline), explicitly tie to ${name}'s measurable customer outcome, and keep to 3 concise bullet points.`;
}

export function evaluateScoredSegment(
  specs: ScoredSectionSpec[],
  existing: ScoredSegmentState | undefined,
  incomingContent: Record<string, string>
): ScoredSegmentState {
  const sections: Record<string, ScoredSectionEntry> = {};
  let totalScore = 0;

  for (const spec of specs) {
    const content =
      typeof incomingContent[spec.id] === 'string'
        ? incomingContent[spec.id]
        : existing?.sections?.[spec.id]?.content || '';
    const { score, feedback } = evaluateTextSection(content, spec.maxScore);
    sections[spec.id] = { content, score, feedback };
    totalScore += score;
  }

  return {
    sections,
    totalScore,
    evaluatedAt: new Date().toISOString(),
  };
}

export function evaluateWebsiteSegment(
  hasWebsite: boolean | null,
  websiteUrl: string,
  websitePrompt: string,
  generatedSummary: string,
  incomingSections: Record<string, string>
): { sections: Record<string, ScoredSectionEntry>; totalScore: number } {
  const sections: Record<string, ScoredSectionEntry> = {};
  let totalScore = 0;

  for (const spec of WEBSITE_EVAL_SECTIONS) {
    const content =
      typeof incomingSections[spec.id] === 'string'
        ? incomingSections[spec.id]
        : hasWebsite === false && generatedSummary
        ? ''
        : '';
    const { score, feedback } = evaluateTextSection(content, spec.maxScore);
    sections[spec.id] = { content, score, feedback };
    totalScore += score;
  }

  return { sections, totalScore };
}

export function verifyDueDiligenceItem(params: {
  itemId: string;
  inputType: 'file' | 'details';
  fileName?: string;
  fileSize?: number;
  detailsText?: string;
  headerValid?: boolean;
}): { verificationStatus: 'verified' | 'invalid'; verificationNote: string } {
  const { itemId, inputType, fileName = '', fileSize = 0, detailsText = '', headerValid = true } = params;

  if (inputType === 'details') {
    const text = detailsText.trim();
    if (!text) {
      return { verificationStatus: 'invalid', verificationNote: 'Details cannot be empty.' };
    }
    if (itemId === 'cibil_score') {
      const num = Number(text.replace(/[^\d]/g, ''));
      if (!Number.isFinite(num) || num < 300 || num > 900) {
        return {
          verificationStatus: 'invalid',
          verificationNote: 'Invalid CIBIL score. Expected a numeric score between 300 and 900.',
        };
      }
      return {
        verificationStatus: 'verified',
        verificationNote: `Valid CIBIL score format (${num}) verified.`,
      };
    }
    if (itemId === 'legal_declaration') {
      if (text.length < 15) {
        return {
          verificationStatus: 'invalid',
          verificationNote: 'Declaration is too brief. Provide a clear legal declaration statement.',
        };
      }
      return {
        verificationStatus: 'verified',
        verificationNote: 'Legal declaration statement recorded and format-verified.',
      };
    }
    if (text.length < 10) {
      return {
        verificationStatus: 'invalid',
        verificationNote: 'Address details are too short or incomplete.',
      };
    }
    return { verificationStatus: 'verified', verificationNote: 'Address details format-verified.' };
  }

  // File-based verification checks
  if (!fileName) {
    return { verificationStatus: 'invalid', verificationNote: 'No file selected.' };
  }
  if (fileSize <= 0 || fileSize < 100) {
    return {
      verificationStatus: 'invalid',
      verificationNote: 'File appears empty or unreadable (< 100 bytes).',
    };
  }
  if (!headerValid) {
    return {
      verificationStatus: 'invalid',
      verificationNote: 'File signature/header could not be read or does not match its extension.',
    };
  }

  if (itemId === 'kyc_photo') {
    if (!/\.(png|jpg|jpeg)$/i.test(fileName)) {
      return {
        verificationStatus: 'invalid',
        verificationNote: 'Mismatched file type for Photo: upload a PNG, JPG, or JPEG image.',
      };
    }
    return {
      verificationStatus: 'verified',
      verificationNote: 'Image format and readability checks passed.',
    };
  }

  if (itemId === 'latest_pitch_deck') {
    if (!/\.(pdf|ppt|pptx)$/i.test(fileName)) {
      return {
        verificationStatus: 'invalid',
        verificationNote: 'Mismatched file type for Latest Pitch Deck: upload PDF, PPT, or PPTX.',
      };
    }
    return {
      verificationStatus: 'verified',
      verificationNote: 'Pitch deck file format and readability checks passed.',
    };
  }

  if (!/\.(pdf|doc|docx|xls|xlsx|csv|png|jpg|jpeg|ppt|pptx)$/i.test(fileName)) {
    return {
      verificationStatus: 'invalid',
      verificationNote: 'Unsupported or inappropriate file format for due diligence documentation.',
    };
  }

  return {
    verificationStatus: 'verified',
    verificationNote: 'Document format, size, and readability checks passed.',
  };
}

export function evaluateDueDiligenceChecklist(
  uploads: Record<string, DueDiligenceUploadRecord>
): DueDiligenceEvalResult {
  const categoryScores: Record<string, { score: number; maxScore: number; feedback: string }> = {};
  const missingItems: string[] = [];
  let uploadedCount = 0;
  let totalCount = 0;
  let totalScore = 0;

  for (const cat of DUE_DILIGENCE_CATEGORIES) {
    let catQualitySum = 0;
    const catMissing: string[] = [];
    const catInvalid: string[] = [];

    for (const item of cat.items) {
      totalCount += 1;
      const rec = uploads[item.id];
      if (!rec || (!rec.fileName && !rec.detailsText?.trim())) {
        missingItems.push(item.name);
        catMissing.push(item.name);
        continue;
      }

      uploadedCount += 1;
      if (rec.verificationStatus === 'invalid') {
        catInvalid.push(item.name);
        catQualitySum += 0.15;
        continue;
      }

      // Do NOT award full marks simply because a file was attached; evaluate completeness/quality
      if (item.inputType === 'details') {
        const textLen = (rec.detailsText || rec.fileName || '').trim().length;
        catQualitySum += textLen >= 25 ? 0.9 : textLen >= 10 ? 0.75 : 0.45;
      } else {
        const size = rec.fileSize || 0;
        const hasValidExt = /\.(pdf|doc|docx|xls|xlsx|csv|png|jpg|jpeg|ppt|pptx)$/i.test(
          rec.fileName || ''
        );
        if (hasValidExt && size >= 5000) {
          catQualitySum += 0.9;
        } else if (hasValidExt) {
          catQualitySum += 0.72;
        } else {
          catQualitySum += 0.5;
        }
      }
    }

    const catRatio = cat.items.length > 0 ? catQualitySum / cat.items.length : 0;
    const catScore = Math.min(cat.maxScore, Math.round(cat.maxScore * catRatio));
    totalScore += catScore;

    const feedbackParts: string[] = [];
    if (catMissing.length === 0 && catInvalid.length === 0) {
      feedbackParts.push(
        `All ${cat.items.length} items provided and verified. Quality & completeness scored ${catScore}/${cat.maxScore}.`
      );
    } else {
      feedbackParts.push(
        `${cat.items.length - catMissing.length}/${cat.items.length} items submitted.`
      );
      if (catInvalid.length > 0) {
        feedbackParts.push(`Failed verification: ${catInvalid.join(', ')}.`);
      }
      if (catMissing.length > 0) {
        feedbackParts.push(`Missing: ${catMissing.join(', ')}.`);
      }
    }

    categoryScores[cat.id] = {
      score: catScore,
      maxScore: cat.maxScore,
      feedback: feedbackParts.join(' '),
    };
  }

  return {
    uploadedCount,
    totalCount,
    totalScore,
    categoryScores,
    missingItems,
    feedback: `Due Diligence evaluated: ${uploadedCount}/${totalCount} items submitted, total score ${totalScore}/200.`,
    evaluatedAt: new Date().toISOString(),
  };
}

export function evaluateMockInterviewAnswers(
  answers: Record<string, MockInterviewAnswerRecord>
): { evaluatedAnswers: Record<string, MockInterviewAnswerRecord>; totalScore: number } {
  const evaluatedAnswers: Record<string, MockInterviewAnswerRecord> = {};
  let sumRatio = 0;

  for (const q of MOCK_INTERVIEW_QUESTIONS) {
    const ans = answers[q.id];
    if (!ans || !ans.transcript?.trim()) {
      evaluatedAnswers[q.id] = {
        questionId: q.id,
        transcript: ans?.transcript || '',
        audioDataUrl: ans?.audioDataUrl,
        durationSeconds: ans?.durationSeconds || 0,
        score: 0,
        feedback: 'No recorded answer or transcript provided.',
      };
      continue;
    }

    const res = evaluateTextSection(ans.transcript, 100);
    sumRatio += res.score / 100;
    evaluatedAnswers[q.id] = {
      ...ans,
      score: Math.round((res.score / 100) * (25 / MOCK_INTERVIEW_QUESTIONS.length) * 10) / 10,
      feedback: res.feedback,
    };
  }

  const totalScore = Math.min(
    25,
    Math.round((sumRatio / MOCK_INTERVIEW_QUESTIONS.length) * 25)
  );
  return { evaluatedAnswers, totalScore };
}

export function getSegmentDefinitions() {
  return {
    CONCEPT_NOTE_SECTIONS,
    WEBSITE_EVAL_SECTIONS,
    FINANCIAL_FORECAST_SECTIONS,
    TENTATIVE_VALUATION_SECTIONS,
  };
}
