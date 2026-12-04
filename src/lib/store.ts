import fs from 'fs';
import path from 'path';

export type UserRole = 'startup' | 'investor' | 'consultant' | 'mentor' | 'incubator';

export interface UserRecord {
  id: string;
  role: UserRole;
  fullName: string;
  email: string;
  passwordHash: string;
  // Startup / MSME fields
  linkedinProfile?: string;
  mobileNumber?: string;
  personalAvatarUrl?: string;
  companyDetails?: string;
  hasWebsite?: boolean;
  websiteUrl?: string;
  weeklyEmailConsent?: boolean;
  companyName?: string;
  companyLogoUrl?: string;
  stage?: string;
  // Investor / Lender fields
  firmName?: string;
  firmDetails?: string;
  portfolio?: string;
  // Ecosystem Enabler fields (Consultant, Mentor, Incubator)
  organizationName?: string;
  expertiseDetails?: string;
  createdAt: string;
}

export interface FrsArea {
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

export interface FrsState {
  fileName?: string;
  extractedCompanyName?: string;
  overallScore: number;
  errorCount: number;
  areas: FrsArea[];
  updatedAt: string;
}

export interface TeamAdvisorMember {
  id: string;
  name: string;
  linkedinProfile: string;
  role: string;
  email: string;
  invited: boolean;
  inviteStatus?: string;
  invitedAt?: string;
}

export interface CompetitorItem {
  name: string;
  url: string;
  offeringSummary: string;
  positioning: string;
}

export interface StrategyWorkflowState {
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
  updatedAt: string;
}

export interface PartnerMeetingRequest {
  id: string;
  name: string;
  email: string;
  roleType: string;
  preferredDate: string;
  notes: string;
  createdAt: string;
}

export interface WaitlistRecord {
  id: string;
  name: string;
  email: string;
  accountType: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  senderName: string;
  senderRole: string;
  text: string;
  createdAt: string;
}

export interface TeamInviteRecord {
  id: string;
  name: string;
  email: string;
  linkedinProfile: string;
  token: string;
  accepted: boolean;
  status: 'Sent' | 'Failed';
  statusDetail: string;
  invitedAt: string;
}

export interface PitchDeckSectionState {
  extractedText: string;
  founderText: string;
  aiSuggestedText: string;
  acceptedText: string;
  score: number;
  feedback: string;
}

export interface CompetitorEntry {
  name: string;
  websiteUrl: string;
}

export interface PitchDeckRecord {
  id: string;
  slotNumber?: 1 | 2 | 3;
  versionNumber?: number;
  label: string;
  isPrimary: boolean;
  baseDeckId?: string;
  fileName: string;
  uploadedAt: string;
  extractedText: string;
  sections: Record<string, PitchDeckSectionState>;
  competitors?: CompetitorEntry[];
  totalScore: number;
}

export interface PitchDeckLibraryState {
  primaryDecks: PitchDeckRecord[];
  versions: PitchDeckRecord[];
  selectedDeckId: string | null;
}

export interface ScoredSectionEntry {
  content: string;
  score: number;
  feedback: string;
}

export interface ScoredSegmentState {
  sections: Record<string, ScoredSectionEntry>;
  totalScore: number;
  evaluatedAt?: string;
}

export interface WebsiteEvalState {
  hasWebsite: boolean | null;
  websiteUrl: string;
  websitePrompt: string;
  generatedWebsiteSummary: string;
  sections: Record<string, ScoredSectionEntry>;
  totalScore: number;
  evaluatedAt?: string;
}

export interface DueDiligenceUploadRecord {
  itemId: string;
  fileName: string;
  fileSize?: number;
  detailsText?: string;
  verificationStatus?: 'verified' | 'invalid';
  verificationNote?: string;
  uploadedAt: string;
}

export interface DueDiligenceEvalResult {
  uploadedCount: number;
  totalCount: number;
  totalScore: number;
  categoryScores: Record<string, { score: number; maxScore: number; feedback: string }>;
  missingItems: string[];
  feedback: string;
  evaluatedAt: string;
}

export interface MockInterviewAnswerRecord {
  questionId: string;
  transcript: string;
  audioDataUrl?: string;
  durationSeconds: number;
  score?: number;
  feedback?: string;
}

export interface MockInterviewState {
  hasGiven: boolean | null;
  feedback: string;
  answers: Record<string, MockInterviewAnswerRecord>;
  totalScore: number;
  evaluatedAt?: string;
}

export interface OutreachEmailRecord {
  id: string;
  investorName: string;
  investorFirm: string;
  investorEmail: string;
  subject: string;
  body: string;
  controlledBy: string;
  status: 'Queued for WaoU Team' | 'Sent by WaoU Team';
  createdAt: string;
}

interface DatabaseSchema {
  users: UserRecord[];
  frsByUser: Record<string, FrsState>;
  strategyByUser: Record<string, StrategyWorkflowState>;
  partnerMeetings: PartnerMeetingRequest[];
  waitlist: WaitlistRecord[];
  groupChatByUser: Record<string, ChatMessage[]>;
  assistantChatByUser: Record<string, ChatMessage[]>;
  pitchDeckLibraryByUser: Record<string, PitchDeckLibraryState>;
  pitchDeckSectionsByUser: Record<string, Record<string, string>>;
  conceptNoteEvalByUser: Record<string, ScoredSegmentState>;
  conceptNoteByUser: Record<string, Record<string, string>>;
  websiteEvalByUser: Record<string, WebsiteEvalState>;
  financialForecastByUser: Record<string, ScoredSegmentState>;
  tentativeValuationByUser: Record<string, ScoredSegmentState>;
  financialValuationByUser: Record<string, Record<string, string>>;
  dueDiligenceUploadsByUser: Record<string, Record<string, DueDiligenceUploadRecord>>;
  dueDiligenceEvalByUser: Record<string, DueDiligenceEvalResult>;
  mockInterviewByUser: Record<string, MockInterviewState>;
  outreachByUser: Record<string, OutreachEmailRecord[]>;
  teamInvitesByUser: Record<string, TeamInviteRecord[]>;
}

const DEFAULT_DB: DatabaseSchema = {
  users: [],
  frsByUser: {},
  strategyByUser: {},
  partnerMeetings: [],
  waitlist: [],
  groupChatByUser: {},
  assistantChatByUser: {},
  pitchDeckLibraryByUser: {},
  pitchDeckSectionsByUser: {},
  conceptNoteEvalByUser: {},
  conceptNoteByUser: {},
  websiteEvalByUser: {},
  financialForecastByUser: {},
  tentativeValuationByUser: {},
  financialValuationByUser: {},
  dueDiligenceUploadsByUser: {},
  dueDiligenceEvalByUser: {},
  mockInterviewByUser: {},
  outreachByUser: {},
  teamInvitesByUser: {},
};

let memoryDb: DatabaseSchema | null = null;

function getDbPath(): string {
  if (process.env.VERCEL === '1' || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return path.join('/tmp', 'waou_db.json');
  }
  return path.join(process.cwd(), '.data', 'waou_db.json');
}

export function readDb(): DatabaseSchema {
  if (memoryDb) return memoryDb;
  try {
    const dbPath = getDbPath();
    if (fs.existsSync(dbPath)) {
      const raw = fs.readFileSync(dbPath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
      memoryDb = {
        users: parsed.users || [],
        frsByUser: parsed.frsByUser || {},
        strategyByUser: parsed.strategyByUser || {},
        partnerMeetings: parsed.partnerMeetings || [],
        waitlist: parsed.waitlist || [],
        groupChatByUser: parsed.groupChatByUser || {},
        assistantChatByUser: parsed.assistantChatByUser || {},
        pitchDeckLibraryByUser: parsed.pitchDeckLibraryByUser || {},
        pitchDeckSectionsByUser: parsed.pitchDeckSectionsByUser || {},
        conceptNoteEvalByUser: parsed.conceptNoteEvalByUser || {},
        conceptNoteByUser: parsed.conceptNoteByUser || {},
        websiteEvalByUser: parsed.websiteEvalByUser || {},
        financialForecastByUser: parsed.financialForecastByUser || {},
        tentativeValuationByUser: parsed.tentativeValuationByUser || {},
        financialValuationByUser: parsed.financialValuationByUser || {},
        dueDiligenceUploadsByUser: parsed.dueDiligenceUploadsByUser || {},
        dueDiligenceEvalByUser: parsed.dueDiligenceEvalByUser || {},
        mockInterviewByUser: parsed.mockInterviewByUser || {},
        outreachByUser: parsed.outreachByUser || {},
        teamInvitesByUser: parsed.teamInvitesByUser || {},
      };
      return memoryDb;
    }
  } catch {
    // Fallback to memory store
  }
  memoryDb = JSON.parse(JSON.stringify(DEFAULT_DB)) as DatabaseSchema;
  return memoryDb;
}

export function writeDb(db: DatabaseSchema): void {
  memoryDb = db;
  try {
    const dbPath = getDbPath();
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf8');
  } catch {
    // Read-only filesystem in serverless environments
  }
}

export function getDefaultStrategyState(): StrategyWorkflowState {
  return {
    gtmStrategy: '',
    revenueModel: '',
    stageSlides: '',
    teamAdvisors: [],
    hasLogo: null,
    competitors: [],
    changeUspMoat: null,
    generatedSlides: {},
    updatedAt: new Date().toISOString(),
  };
}
