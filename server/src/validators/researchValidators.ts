import type {
  BusinessModelType,
  CompanyStage,
  CurrencyCode,
  InvestmentHorizon,
  InvestmentPreferences,
  RiskTolerance,
  ScoringWeights,
} from '../../../src/lib/types';

const ALLOWED_CURRENCIES: CurrencyCode[] = ['USD', 'PKR', 'EUR', 'GBP'];
const ALLOWED_STAGES: CompanyStage[] = [
  'Pre-seed',
  'Seed',
  'Series A',
  'Series B',
  'Series C+',
  'Bootstrapped',
  'Other / Unknown',
];
const ALLOWED_RISK: RiskTolerance[] = ['Conservative', 'Moderate', 'Aggressive'];
const ALLOWED_HORIZON: InvestmentHorizon[] = ['Short-term', 'Medium-term', 'Long-term'];
const ALLOWED_MODELS: BusinessModelType[] = [
  'SaaS',
  'B2B',
  'B2C',
  'Marketplace',
  'Subscription',
  'Other',
];

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

export function validateInvestmentPreferences(
  body: unknown
): { valid: true; data: InvestmentPreferences } | { valid: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'Investment preferences payload must be a JSON object.' };
  }
  const raw = body as Record<string, unknown>;

  const budget = Number(raw.budget);
  const minInvestment = Number(raw.minInvestment);
  const maxInvestment = Number(raw.maxInvestment);
  const currency = cleanString(raw.currency, 10) as CurrencyCode;
  const industry = cleanString(raw.industry, 100);
  const subIndustry = cleanString(raw.subIndustry, 120);
  const country = cleanString(raw.country, 100);
  const stage = cleanString(raw.stage, 40) as CompanyStage;
  const riskTolerance = cleanString(raw.riskTolerance, 30) as RiskTolerance;
  const horizon = cleanString(raw.horizon, 30) as InvestmentHorizon;
  const businessModel = cleanString(raw.businessModel, 30) as BusinessModelType;
  const interests = cleanString(raw.interests, 1000);
  const exclusions = cleanString(raw.exclusions, 600);

  if (!Number.isFinite(budget) || budget <= 0) {
    return { valid: false, error: 'Investment budget must be a positive number.' };
  }
  if (!Number.isFinite(minInvestment) || minInvestment < 0) {
    return { valid: false, error: 'Minimum investment amount must be zero or greater.' };
  }
  if (!Number.isFinite(maxInvestment) || maxInvestment <= 0 || maxInvestment < minInvestment) {
    return { valid: false, error: 'Maximum investment must be greater than or equal to minimum investment.' };
  }
  if (maxInvestment > budget * 2) {
    return { valid: false, error: 'Maximum investment per company cannot exceed 2x total budget.' };
  }
  if (!ALLOWED_CURRENCIES.includes(currency)) {
    return { valid: false, error: 'Currency must be one of USD, PKR, EUR, or GBP.' };
  }
  if (industry.length < 2) {
    return { valid: false, error: 'Please specify a target industry (at least 2 characters).' };
  }
  if (country.length < 2) {
    return { valid: false, error: 'Please specify a target country or region.' };
  }
  if (!ALLOWED_STAGES.includes(stage)) {
    return { valid: false, error: 'Invalid company stage selected.' };
  }
  if (!ALLOWED_RISK.includes(riskTolerance)) {
    return { valid: false, error: 'Invalid risk tolerance selected.' };
  }
  if (!ALLOWED_HORIZON.includes(horizon)) {
    return { valid: false, error: 'Invalid investment horizon selected.' };
  }
  if (!ALLOWED_MODELS.includes(businessModel)) {
    return { valid: false, error: 'Invalid business model selected.' };
  }

  let minCompanyAge: number | undefined;
  let maxCompanyAge: number | undefined;
  if (raw.minCompanyAge !== undefined && raw.minCompanyAge !== '' && raw.minCompanyAge !== null) {
    const parsed = Number(raw.minCompanyAge);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 200) {
      return { valid: false, error: 'Minimum company age must be between 0 and 200 years.' };
    }
    minCompanyAge = parsed;
  }
  if (raw.maxCompanyAge !== undefined && raw.maxCompanyAge !== '' && raw.maxCompanyAge !== null) {
    const parsed = Number(raw.maxCompanyAge);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 200) {
      return { valid: false, error: 'Maximum company age must be between 0 and 200 years.' };
    }
    maxCompanyAge = parsed;
  }
  if (
    minCompanyAge !== undefined &&
    maxCompanyAge !== undefined &&
    maxCompanyAge < minCompanyAge
  ) {
    return { valid: false, error: 'Maximum company age must be greater than or equal to minimum company age.' };
  }

  return {
    valid: true,
    data: {
      budget,
      currency,
      minInvestment,
      maxInvestment,
      industry,
      subIndustry,
      country,
      stage,
      riskTolerance,
      horizon,
      businessModel,
      minCompanyAge,
      maxCompanyAge,
      interests,
      exclusions,
    },
  };
}

export function sanitizeWeightsInput(raw: unknown): ScoringWeights | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const keys: Array<keyof ScoringWeights> = [
    'marketAttractiveness',
    'productDifferentiation',
    'businessTraction',
    'financialTransparency',
    'teamLeadership',
    'scalability',
    'riskProfile',
  ];
  const out = {} as ScoringWeights;
  for (const k of keys) {
    const num = Number(r[k]);
    if (!Number.isFinite(num) || num < 0) return null;
    out[k] = num;
  }
  return out;
}

export function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
