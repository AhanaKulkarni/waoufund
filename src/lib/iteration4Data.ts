export interface ScoredSectionSpec {
  id: string;
  label: string;
  maxScore: number;
  hint?: string;
}

export interface DueDiligenceItemSpec {
  id: string;
  name: string;
  inputType: 'file' | 'details';
}

export interface DueDiligenceCategorySpec {
  id: string;
  title: string;
  maxScore: number;
  items: DueDiligenceItemSpec[];
}

export interface MockInterviewQuestionSpec {
  id: string;
  prompt: string;
  seconds: number;
}

// 12 Scored Pitch Deck Sections — TOTAL: 250 points
export const PITCH_DECK_SECTIONS: ScoredSectionSpec[] = [
  { id: 'cover_page', label: 'Cover Page', maxScore: 5 },
  { id: 'problem_statement', label: 'Problem Statement', maxScore: 25 },
  { id: 'solution', label: 'Solution', maxScore: 25 },
  {
    id: 'business_one_liner',
    label: 'Business One-Liner / What the Startup Is Building',
    maxScore: 15,
    hint: 'Include your Company Description within this section.',
  },
  { id: 'features_usp', label: 'Features and USP / USP and Moat', maxScore: 20 },
  { id: 'market_opportunity', label: 'Market Opportunity (TAM, SAM, SOM)', maxScore: 25 },
  { id: 'competitor_analysis', label: 'Competitor Analysis', maxScore: 30 },
  { id: 'gtm_strategy', label: 'Go-to-Market Strategy', maxScore: 30 },
  {
    id: 'revenue_model',
    label: 'Revenue Model',
    maxScore: 30,
    hint: 'Include relevant financial information from your deck here.',
  },
  {
    id: 'fund_ask',
    label: 'Fund Ask and Utilization',
    maxScore: 20,
    hint: 'Include funding ask and financial allocation details here.',
  },
  { id: 'team_advisors', label: 'Team and Advisors', maxScore: 20 },
  { id: 'final_slide', label: 'Final Slide', maxScore: 5 },
];

// 8 Scored Concept Note Subsections — TOTAL: 75 points
export const CONCEPT_NOTE_SECTIONS: ScoredSectionSpec[] = [
  { id: 'patent', label: 'Patent', maxScore: 12 },
  { id: 'usp', label: 'Unique Selling Proposition', maxScore: 12 },
  { id: 'about_product', label: 'About the Product', maxScore: 8 },
  { id: 'benefits', label: 'Benefits of Product or Service', maxScore: 12 },
  { id: 'applicability', label: 'Product / Industry / Service Applicability', maxScore: 12 },
  { id: 'current_traction', label: 'Current Traction', maxScore: 8 },
  { id: 'future_plans', label: 'Future Plans', maxScore: 5 },
  { id: 'why_invest', label: 'Why Should We Invest in You?', maxScore: 6 },
];

// 12 Scored Website Evaluation Subsections — TOTAL: 50 points
export const WEBSITE_EVAL_SECTIONS: ScoredSectionSpec[] = [
  { id: 'about', label: 'About', maxScore: 3 },
  { id: 'product_service', label: 'Product and Service Description', maxScore: 6 },
  { id: 'problem_solution', label: 'Problem Statement and Solution', maxScore: 6 },
  { id: 'usp', label: 'USP', maxScore: 6 },
  { id: 'features_benefits', label: 'Features and Benefits', maxScore: 5 },
  { id: 'market_industry', label: 'Market and Industry Information', maxScore: 3 },
  { id: 'business_revenue', label: 'Business Model and Revenue Information', maxScore: 5 },
  { id: 'team_founder', label: 'Team and Founder Information', maxScore: 3 },
  { id: 'contact_business', label: 'Contact Information and Business Details', maxScore: 2 },
  { id: 'testimonials_traction', label: 'Testimonials, Client Portfolio, Partnerships or Traction', maxScore: 5 },
  { id: 'design_ui_ux', label: 'Website Design, UI/UX and Navigation', maxScore: 3 },
  { id: 'mobile_functionality', label: 'Mobile Responsiveness and Functionality', maxScore: 3 },
];

// 11 Scored Financial Forecast Subsections — TOTAL: 250 points
export const FINANCIAL_FORECAST_SECTIONS: ScoredSectionSpec[] = [
  { id: 'fin_assumptions', label: 'Financial Assumptions and Justifications', maxScore: 25 },
  { id: 'rev_projections', label: 'Revenue Projections', maxScore: 30 },
  { id: 'rev_buildup', label: 'Revenue Build-Up / Revenue Streams', maxScore: 25 },
  { id: 'cost_structure', label: 'Cost Structure and Operating Expenses', maxScore: 25 },
  { id: 'pnl', label: 'Profit and Loss Statements', maxScore: 25 },
  { id: 'cash_flow', label: 'Cash Flow Statements', maxScore: 25 },
  { id: 'balance_sheet', label: 'Balance Sheet', maxScore: 20 },
  { id: 'break_even', label: 'Break-Even Analysis', maxScore: 20 },
  { id: 'unit_economics', label: 'Unit Economics and Key Financial Ratios', maxScore: 25 },
  { id: 'working_capital', label: 'Working Capital Requirements', maxScore: 15 },
  { id: 'funding_utilization', label: 'Fund Requirement and Utilization', maxScore: 15 },
];

// 6 Scored Tentative Valuation Subsections — TOTAL: 50 points
export const TENTATIVE_VALUATION_SECTIONS: ScoredSectionSpec[] = [
  { id: 'val_methodology', label: 'Valuation Methodology', maxScore: 10 },
  { id: 'val_assumptions', label: 'Valuation Assumptions and Justification', maxScore: 10 },
  { id: 'industry_benchmarks', label: 'Industry Benchmarks and Comparable Companies', maxScore: 10 },
  { id: 'stage_alignment', label: 'Alignment with Business Stage, Traction or Growth', maxScore: 8 },
  { id: 'val_calculation', label: 'Valuation Calculation and Justification', maxScore: 7 },
  { id: 'pre_post_dilution', label: 'Pre-Money, Post-Money and Equity Dilution', maxScore: 5 },
];

// 11 Due Diligence Categories (A-K) — TOTAL: 200 points (includes Latest Pitch Deck)
export const DUE_DILIGENCE_CATEGORIES: DueDiligenceCategorySpec[] = [
  {
    id: 'cat_a',
    title: 'A. Company Incorporation and Registration',
    maxScore: 25,
    items: [
      { id: 'incorp_cert', name: 'Company Incorporation Certificate', inputType: 'file' },
      { id: 'reg_cert', name: 'Certificate of Registration', inputType: 'file' },
      { id: 'master_data', name: 'Company Master Data', inputType: 'file' },
      { id: 'pan_tan', name: 'Tax PAN and TAN', inputType: 'file' },
      { id: 'gst_cert', name: 'GST Certificate', inputType: 'file' },
      { id: 'enrolment_cert', name: 'Certificate of Enrolment', inputType: 'file' },
      { id: 'udyog_aadhaar', name: 'Udyog Aadhaar', inputType: 'file' },
      { id: 'startup_india', name: 'Startup India Registration', inputType: 'file' },
    ],
  },
  {
    id: 'cat_b',
    title: 'B. Constitutional and Statutory Documents',
    maxScore: 15,
    items: [
      { id: 'moa', name: 'MOA', inputType: 'file' },
      { id: 'aoa', name: 'AOA', inputType: 'file' },
      { id: 'revised_aoa', name: 'Revised AOA', inputType: 'file' },
      { id: 'revised_moa', name: 'Revised MOA', inputType: 'file' },
    ],
  },
  {
    id: 'cat_c',
    title: 'C. Founders and Directors KYC',
    maxScore: 15,
    items: [
      { id: 'kyc_aadhaar', name: 'Aadhaar', inputType: 'file' },
      { id: 'kyc_pan', name: 'PAN', inputType: 'file' },
      { id: 'kyc_passport', name: 'Passport', inputType: 'file' },
      { id: 'kyc_photo', name: 'Photo', inputType: 'file' },
    ],
  },
  {
    id: 'cat_d',
    title: 'D. Shareholding and Ownership Structure',
    maxScore: 20,
    items: [
      {
        id: 'cap_table',
        name: 'Current shareholding pattern / cap table on company letterhead',
        inputType: 'file',
      },
      {
        id: 'share_transfer',
        name: 'Share transfer certificates of previous investors',
        inputType: 'file',
      },
    ],
  },
  {
    id: 'cat_e',
    title: 'E. Financial and Tax Documentation',
    maxScore: 30,
    items: [
      { id: 'fin_statements', name: 'Financial statements', inputType: 'file' },
      { id: 'bank_statements', name: 'Bank statements', inputType: 'file' },
      { id: 'itr', name: 'Income tax returns', inputType: 'file' },
      {
        id: 'tax_receipts_3yr',
        name: 'Tax payment receipts for the last three years',
        inputType: 'file',
      },
      { id: 'directors_itr', name: 'ITR of directors', inputType: 'file' },
    ],
  },
  {
    id: 'cat_f',
    title: 'F. Business Performance and Financial Obligations',
    maxScore: 15,
    items: [
      { id: 'mom_perf', name: 'Month-on-month performance data', inputType: 'file' },
      {
        id: 'loan_sanction',
        name: 'Loan sanction letters and records for all previous loans',
        inputType: 'file',
      },
      { id: 'obligation_sheet', name: 'Current obligation sheet', inputType: 'file' },
      { id: 'cibil_score', name: 'Current CIBIL score', inputType: 'details' },
    ],
  },
  {
    id: 'cat_g',
    title: 'G. Intellectual Property and Asset Documentation',
    maxScore: 15,
    items: [
      { id: 'ipr_docs', name: 'IPR documents', inputType: 'file' },
      { id: 'ip_reg_app', name: 'Registration application documents', inputType: 'file' },
      { id: 'trademark_docs', name: 'Trademark documents', inputType: 'file' },
      { id: 'patent_docs', name: 'Patent documents', inputType: 'file' },
    ],
  },
  {
    id: 'cat_h',
    title: 'H. Regulatory and Legal Compliances',
    maxScore: 20,
    items: [
      { id: 'statutory_registers', name: 'Statutory registers', inputType: 'file' },
      {
        id: 'business_certs',
        name: 'Other business-specific certificates, such as FSSAI where applicable',
        inputType: 'file',
      },
      { id: 'it_comm_records', name: 'IT and communication records', inputType: 'file' },
      {
        id: 'other_compliance',
        name: 'Other applicable compliance records',
        inputType: 'file',
      },
    ],
  },
  {
    id: 'cat_i',
    title: 'I. Business Operations and Registered Office Verification',
    maxScore: 10,
    items: [
      { id: 'postal_address', name: 'Current postal address', inputType: 'details' },
      { id: 'comm_address', name: 'Communication address', inputType: 'details' },
      { id: 'office_details_photos', name: 'Current office details and photos', inputType: 'file' },
      {
        id: 'address_evidence',
        name: 'Supporting address / location evidence',
        inputType: 'file',
      },
    ],
  },
  {
    id: 'cat_j',
    title: 'J. Investment and Fundraising Documentation',
    maxScore: 20,
    items: [
      { id: 'latest_pitch_deck', name: 'Latest Pitch Deck', inputType: 'file' },
      { id: 'info_memo', name: 'Information Memorandum', inputType: 'file' },
      { id: 'three_yr_forecast', name: 'Three-Year Financial Forecast', inputType: 'file' },
      { id: 'company_valuation', name: 'Company Valuation', inputType: 'file' },
    ],
  },
  {
    id: 'cat_k',
    title: 'K. Legal Declaration and Background Verification',
    maxScore: 15,
    items: [
      {
        id: 'legal_declaration',
        name: 'Declaration confirming absence of any prior criminal record or ongoing legal proceedings',
        inputType: 'details',
      },
    ],
  },
];

// 7 Guided Mock Interview Questions with exact time limits
export const MOCK_INTERVIEW_QUESTIONS: MockInterviewQuestionSpec[] = [
  { id: 'q1_intro_self', prompt: 'Introduce yourself', seconds: 30 },
  { id: 'q2_intro_biz', prompt: 'Introduce your business', seconds: 30 },
  { id: 'q3_problem', prompt: 'State the problem statement', seconds: 30 },
  { id: 'q4_solution', prompt: 'Explain the solution offering', seconds: 60 },
  { id: 'q5_traction', prompt: 'Discuss traction and progress', seconds: 60 },
  {
    id: 'q6_fund_ask',
    prompt: 'Confirm your funding ask and how you plan to deploy the funds',
    seconds: 30,
  },
  { id: 'q7_conclude', prompt: 'Summarize and conclude your pitch', seconds: 15 },
];

export const SEGMENT_MAX_SCORES = {
  pitchDeck: 250,
  conceptNote: 75,
  websiteEval: 50,
  financialForecast: 250,
  tentativeValuation: 50,
  dueDiligence: 200,
  mockInterview: 25,
  totalFrs: 900,
} as const;
