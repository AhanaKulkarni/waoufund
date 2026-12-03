export interface SectionSpec {
  id: string;
  label: string;
}

export const PITCH_DECK_SECTIONS: SectionSpec[] = [
  { id: 'cover_page', label: 'Cover Page' },
  { id: 'problem_statement', label: 'Problem Statement' },
  { id: 'solution', label: 'Solution – What the Startup Is Building' },
  { id: 'usp_moat', label: 'USP and Moat / Features of USP' },
  { id: 'market_opportunity', label: 'Market Opportunity – TAM, SAM and SOM' },
  { id: 'competitor_analysis', label: 'Competitor Analysis' },
  { id: 'gtm_strategy', label: 'Go-to-Market Strategy' },
  { id: 'revenue_model', label: 'Revenue Model' },
  { id: 'fund_ask', label: 'Fund Ask' },
  { id: 'team_advisors', label: 'Team and Advisors' },
  { id: 'final_slide', label: 'Final Slide' },
];

export const CONCEPT_NOTE_SECTIONS: SectionSpec[] = [
  { id: 'patent', label: 'Patent' },
  { id: 'usp_different', label: 'USP and How We Are Different' },
  { id: 'about_product', label: 'About the Product / About Us' },
  { id: 'benefits', label: 'Benefits of Our Product or Service' },
  {
    id: 'applicability',
    label: 'Product Applicability / Industry Applicability / Service Applicability',
  },
  { id: 'current_traction', label: 'Current Traction' },
  { id: 'future_plans', label: 'Future Plans' },
];

export const FINANCIAL_VALUATION_SECTIONS: SectionSpec[] = [
  { id: 'fin_assumptions', label: 'Financial Assumptions and Justifications' },
  { id: 'rev_projections', label: 'Revenue Projections' },
  { id: 'rev_buildup', label: 'Revenue Build-Up / Revenue Streams' },
  { id: 'cost_structure', label: 'Cost Structure and Operating Expenses' },
  { id: 'pnl', label: 'Profit and Loss Statement' },
  { id: 'cash_flow', label: 'Cash Flow Statement' },
  { id: 'balance_sheet', label: 'Balance Sheet' },
  { id: 'returns_filed', label: 'Returns Filed So Far' },
  { id: 'break_even', label: 'Break-Even Analysis' },
  { id: 'unit_economics', label: 'Unit Economics and Key Financial Ratios' },
  { id: 'working_capital', label: 'Working Capital Requirements' },
  { id: 'funding_utilization', label: 'Funding Requirement and Utilization of Funds' },
  { id: 'val_methodology', label: 'Valuation Methodology' },
  { id: 'val_assumptions', label: 'Valuation Assumptions and Justifications' },
  { id: 'industry_benchmarks', label: 'Industry Benchmarks and Comparable Companies' },
  { id: 'stage_alignment', label: 'Alignment with Business Stage, Traction and Growth' },
  { id: 'val_calculation', label: 'Valuation Calculation and Justification' },
  { id: 'pre_post_dilution', label: 'Pre-Money Valuation, Post-Money Valuation and Equity Dilution' },
];

export interface ChecklistCategory {
  id: string;
  title: string;
  items: Array<{ id: string; name: string }>;
}

export const DUE_DILIGENCE_CATEGORIES: ChecklistCategory[] = [
  {
    id: 'A',
    title: 'A. Company incorporation, registrations and statutory records',
    items: [
      { id: 'a_aoa', name: 'Articles of Association (AOA)' },
      { id: 'a_moa', name: 'Memorandum of Association (MOA)' },
      { id: 'a_coi', name: 'Certificate of Incorporation' },
      { id: 'a_cor', name: 'Certificate of Registration' },
      { id: 'a_pan', name: 'Tax Registration Certificate – PAN' },
      { id: 'a_tan', name: 'Tax Registration Certificate – TAN' },
      { id: 'a_gst', name: 'GST Certificate' },
      { id: 'a_enrol', name: 'Certificate of Enrolment' },
      { id: 'a_master', name: 'Master Company Document Data' },
      { id: 'a_shop', name: 'Shop and Establishment Certificate' },
      { id: 'a_udyog', name: 'Udyog Aadhaar' },
      { id: 'a_startup_india', name: 'Startup India Registration' },
      { id: 'a_ipr', name: 'IPR Documents' },
      { id: 'a_other_cert', name: 'Any Other Business-Specific Certificate' },
      { id: 'a_shareholding', name: 'Current Shareholding' },
      { id: 'a_share_transfer', name: 'Share Transfer Certificates' },
      { id: 'a_rev_aoa', name: 'Revised Articles of Association' },
      { id: 'a_rev_moa', name: 'Revised Memorandum of Association' },
      { id: 'a_stat_reg', name: 'Statutory Registers' },
      { id: 'a_emp_reg', name: 'Employee Registers' },
      { id: 'a_op_reg', name: 'Operational Registers' },
    ],
  },
  {
    id: 'B',
    title: 'B. Founder/director identity and credit information',
    items: [
      { id: 'b_aadhaar', name: 'Aadhaar Card' },
      { id: 'b_pan', name: 'PAN Card' },
      { id: 'b_passport', name: 'Passport' },
      { id: 'b_photo', name: 'Photograph' },
      { id: 'b_cibil', name: 'Current CIBIL Score' },
    ],
  },
  {
    id: 'C',
    title: 'C. Tax, accounting, financial and banking records',
    items: [
      { id: 'c_dir_itr', name: "Last Three Years' Income Tax Returns of Directors" },
      { id: 'c_mom', name: 'Month-on-Month Performance Data' },
      { id: 'c_fin_stmt', name: 'Financial Statements' },
      { id: 'c_bank', name: 'Bank Statements' },
      { id: 'c_itr', name: 'Income Tax Returns' },
      { id: 'c_tax_receipts', name: 'Tax Payment Receipts' },
      {
        id: 'c_loans',
        name: 'All Loan Sanction Letters and Loan Amount Statements for the Last Three Years',
      },
      { id: 'c_obligations', name: 'Current Obligation Sheet' },
    ],
  },
  {
    id: 'D',
    title: 'D. Office, address and premises evidence',
    items: [
      {
        id: 'd_prev_office',
        name: 'Details of Previous Office Address (including Google location, if available)',
      },
      {
        id: 'd_curr_addr',
        name: 'Current Postal Address (including Long Google Pin Location)',
      },
      { id: 'd_photos', name: 'Current Photos of Office' },
      { id: 'd_property', name: 'Property Documents' },
      { id: 'd_utility', name: 'Utility Bill' },
    ],
  },
  {
    id: 'E',
    title: 'E. Fundraising and investor information',
    items: [
      { id: 'e_im', name: 'Information Memorandum' },
      { id: 'e_3yr_forecast', name: 'Three-Year Financial Forecast' },
      { id: 'e_valuation', name: 'Company Valuation' },
      { id: 'e_ask', name: 'Funding Requirement and Ask' },
      { id: 'e_why_invest', name: 'Why Should We Invest in You?' },
      { id: 'e_founder_team', name: 'Founder Team' },
    ],
  },
];
