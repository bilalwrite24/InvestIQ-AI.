import type {
  CompanyRecord,
  ConfidenceLevel,
  CriterionBreakdown,
  CriterionKey,
  CriterionScoreMap,
  FitLabel,
  RankedCompany,
  RiskDimension,
  RiskSeverity,
  ScoreResult,
  ScoringWeights,
} from './types';

export const NEUTRAL_MISSING_BASELINE = 50;

export const CRITERION_META: Array<{
  key: CriterionKey;
  label: string;
  shortLabel: string;
  defaultWeight: number;
  description: string;
}> = [
  {
    key: 'marketAttractiveness',
    label: 'Market Attractiveness',
    shortLabel: 'Market',
    defaultWeight: 0.2,
    description: 'Addressable demand drivers, structural growth trends, and sector timing.',
  },
  {
    key: 'productDifferentiation',
    label: 'Product Differentiation',
    shortLabel: 'Product',
    defaultWeight: 0.15,
    description: 'Technical depth, defensibility, and uniqueness relative to alternatives.',
  },
  {
    key: 'businessTraction',
    label: 'Business Traction Evidence',
    shortLabel: 'Traction',
    defaultWeight: 0.15,
    description: 'Publicly verifiable customer adoption, partnerships, and commercial milestones.',
  },
  {
    key: 'financialTransparency',
    label: 'Financial Transparency',
    shortLabel: 'Transparency',
    defaultWeight: 0.15,
    description: 'Clarity and availability of funding, revenue, or unit-economic disclosures.',
  },
  {
    key: 'teamLeadership',
    label: 'Team and Leadership Evidence',
    shortLabel: 'Team',
    defaultWeight: 0.1,
    description: 'Verifiable founder domain expertise, execution history, and leadership team.',
  },
  {
    key: 'scalability',
    label: 'Scalability',
    shortLabel: 'Scalability',
    defaultWeight: 0.1,
    description: 'Repeatable distribution economics and geographic or enterprise expansion capacity.',
  },
  {
    key: 'riskProfile',
    label: 'Risk Profile (Lower Risk = Higher Score)',
    shortLabel: 'Risk Profile',
    defaultWeight: 0.15,
    description: 'Inverse risk score across market, regulatory, execution, and transparency risks.',
  },
];

export const DEFAULT_WEIGHTS: ScoringWeights = {
  marketAttractiveness: 0.2,
  productDifferentiation: 0.15,
  businessTraction: 0.15,
  financialTransparency: 0.15,
  teamLeadership: 0.1,
  scalability: 0.1,
  riskProfile: 0.15,
};

export function clampScore(value: number): number {
  if (!Number.isFinite(value)) return NEUTRAL_MISSING_BASELINE;
  return Math.max(0, Math.min(100, Math.round(value * 100) / 100));
}

export function validateWeights(weights: ScoringWeights): {
  valid: boolean;
  sum: number;
  error?: string;
} {
  const values = CRITERION_META.map((c) => weights[c.key]);
  for (const val of values) {
    if (typeof val !== 'number' || !Number.isFinite(val) || val < 0) {
      return { valid: false, sum: 0, error: 'All criterion weights must be non-negative finite numbers.' };
    }
  }
  const sum = values.reduce((acc, v) => acc + v, 0);
  if (sum <= 0) {
    return { valid: false, sum: 0, error: 'At least one criterion weight must be greater than zero.' };
  }
  const valid = Math.abs(sum - 1) <= 0.001;
  return {
    valid,
    sum: Math.round(sum * 10000) / 10000,
    error: valid ? undefined : `Weights sum to ${(sum * 100).toFixed(2)}% instead of 100%.`,
  };
}

/**
 * Deterministically normalizes arbitrary non-negative criterion weights so they sum strictly to 1.0 (100%).
 */
export function normalizeWeights(weights: ScoringWeights): ScoringWeights {
  const keys = CRITERION_META.map((c) => c.key);
  const sanitized = keys.map((k) => {
    const val = weights[k];
    return typeof val === 'number' && Number.isFinite(val) && val > 0 ? val : 0;
  });
  const total = sanitized.reduce((acc, v) => acc + v, 0);
  if (total <= 0) {
    return { ...DEFAULT_WEIGHTS };
  }

  // Convert to integer basis points (10,000 = 100.00%) so floating point error never breaks exact sum = 1
  const rawBasis = sanitized.map((v) => (v / total) * 10000);
  const floors = rawBasis.map((b) => Math.floor(b));
  let remainder = 10000 - floors.reduce((a, b) => a + b, 0);

  const remainders = rawBasis
    .map((b, idx) => ({ idx, frac: b - floors[idx] }))
    .sort((a, b) => b.frac - a.frac);

  let pointer = 0;
  while (remainder > 0 && pointer < remainders.length) {
    floors[remainders[pointer].idx] += 1;
    remainder -= 1;
    pointer += 1;
  }

  const normalized = {} as ScoringWeights;
  keys.forEach((key, idx) => {
    normalized[key] = floors[idx] / 10000;
  });
  return normalized;
}

export function getFitLabel(score: number): FitLabel {
  if (score >= 80) return 'Strong research fit';
  if (score >= 65) return 'Promising research fit';
  if (score >= 50) return 'Moderate research fit';
  return 'Weak research fit';
}

export function severityToRiskScore(severity: RiskSeverity): number {
  switch (severity) {
    case 'Low':
      return 88;
    case 'Moderate':
      return 68;
    case 'Elevated':
      return 45;
    case 'High':
      return 22;
    case 'Unknown':
    default:
      return NEUTRAL_MISSING_BASELINE;
  }
}

export function computeRiskProfileScore(dimensions: RiskDimension[]): number {
  if (!dimensions || dimensions.length === 0) {
    return NEUTRAL_MISSING_BASELINE;
  }
  const total = dimensions.reduce((sum, dim) => sum + severityToRiskScore(dim.severity), 0);
  return clampScore(total / dimensions.length);
}

export function computeConfidenceLevel(
  dataCompleteness: number,
  verifiedCount: number
): ConfidenceLevel {
  if (dataCompleteness >= 80 && verifiedCount >= 3) return 'High';
  if (dataCompleteness >= 55 && verifiedCount >= 1) return 'Medium';
  return 'Low';
}

export function calculateCompanyScore(
  criterionScores: CriterionScoreMap,
  inputWeights: ScoringWeights = DEFAULT_WEIGHTS
): ScoreResult {
  const weights = normalizeWeights(inputWeights);
  let missingCriteriaCount = 0;
  let estimatedCriteriaCount = 0;
  let verifiedCriteriaCount = 0;
  let completenessAccumulator = 0;

  const breakdown: CriterionBreakdown[] = CRITERION_META.map((meta) => {
    const entry = criterionScores[meta.key];
    const status = entry?.status ?? 'unavailable';
    const weight = weights[meta.key];
    const hasNumericRaw =
      entry &&
      typeof entry.rawScore === 'number' &&
      Number.isFinite(entry.rawScore) &&
      status !== 'unavailable';

    const usedNeutralBaseline = !hasNumericRaw;
    const rawScore = hasNumericRaw ? clampScore(entry.rawScore as number) : null;
    const appliedScore = usedNeutralBaseline ? NEUTRAL_MISSING_BASELINE : (rawScore as number);
    const weightedContribution = Math.round(weight * appliedScore * 100) / 100;

    if (status === 'verified') {
      verifiedCriteriaCount += 1;
      completenessAccumulator += 100;
    } else if (status === 'reported') {
      completenessAccumulator += 80;
    } else if (status === 'estimated') {
      estimatedCriteriaCount += 1;
      completenessAccumulator += 50;
    } else {
      missingCriteriaCount += 1;
      completenessAccumulator += 0;
    }

    return {
      key: meta.key,
      label: meta.label,
      weight,
      rawScore,
      appliedScore,
      usedNeutralBaseline,
      weightedContribution,
      status,
      rationale:
        entry?.rationale ||
        (usedNeutralBaseline
          ? 'Public evidence unavailable; neutral baseline (50/100) applied so missing data is not penalized as poor performance.'
          : 'Evaluated from available evidence.'),
    };
  });

  const rawOverall = breakdown.reduce((sum, item) => sum + item.weight * item.appliedScore, 0);
  const overallScore = Math.round(rawOverall * 100) / 100;
  const dataCompleteness = Math.round((completenessAccumulator / CRITERION_META.length) * 10) / 10;
  const confidence = computeConfidenceLevel(dataCompleteness, verifiedCriteriaCount);
  const fitLabel = getFitLabel(overallScore);

  const methodologyNote =
    missingCriteriaCount > 0
      ? `${missingCriteriaCount} criterion(s) lacked public disclosure and received a neutral baseline of ${NEUTRAL_MISSING_BASELINE}/100; confidence adjusted accordingly.`
      : 'All seven criteria evaluated from verified, reported, or analytical evidence without missing-data baseline substitution.';

  return {
    overallScore,
    fitLabel,
    dataCompleteness,
    confidence,
    missingCriteriaCount,
    estimatedCriteriaCount,
    verifiedCriteriaCount,
    breakdown,
    weights,
    methodologyNote,
  };
}

export function rankCompanies(
  companies: CompanyRecord[],
  weights: ScoringWeights = DEFAULT_WEIGHTS
): RankedCompany[] {
  const normalized = normalizeWeights(weights);
  const scored = companies.map((company) => ({
    company,
    score: calculateCompanyScore(company.criterionScores, normalized),
  }));

  scored.sort((a, b) => {
    if (b.score.overallScore !== a.score.overallScore) {
      return b.score.overallScore - a.score.overallScore;
    }
    if (b.score.dataCompleteness !== a.score.dataCompleteness) {
      return b.score.dataCompleteness - a.score.dataCompleteness;
    }
    return a.company.companyName.localeCompare(b.company.companyName);
  });

  return scored.map((item, idx) => ({
    rank: idx + 1,
    company: { ...item.company, scoreResult: item.score },
    score: item.score,
  }));
}
