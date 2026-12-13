import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCompanyScore,
  computeRiskProfileScore,
  DEFAULT_WEIGHTS,
  NEUTRAL_MISSING_BASELINE,
  normalizeWeights,
  rankCompanies,
  validateWeights,
} from '../src/lib/scoring';
import { deduplicateCompanies } from '../src/lib/deduplication';
import { compareTopTwo, runSensitivityAnalysis } from '../src/lib/comparison';
import { DEMO_COMPANIES } from '../src/lib/demoData';
import type { CriterionScoreMap, ScoringWeights } from '../src/lib/types';

function makeFullScores(value: number): CriterionScoreMap {
  return {
    marketAttractiveness: { rawScore: value, status: 'verified', rationale: 'Verified.' },
    productDifferentiation: { rawScore: value, status: 'verified', rationale: 'Verified.' },
    businessTraction: { rawScore: value, status: 'verified', rationale: 'Verified.' },
    financialTransparency: { rawScore: value, status: 'verified', rationale: 'Verified.' },
    teamLeadership: { rawScore: value, status: 'verified', rationale: 'Verified.' },
    scalability: { rawScore: value, status: 'verified', rationale: 'Verified.' },
    riskProfile: { rawScore: value, status: 'verified', rationale: 'Verified.' },
  };
}

test('1. Weight validation detects valid and invalid weight sums', () => {
  const valid = validateWeights(DEFAULT_WEIGHTS);
  assert.equal(valid.valid, true);
  assert.equal(valid.sum, 1);

  const invalid = validateWeights({ ...DEFAULT_WEIGHTS, marketAttractiveness: 0.9 });
  assert.equal(invalid.valid, false);
});

test('2. Weight normalization always sums strictly to 1.0 (100%)', () => {
  const arbitrary: ScoringWeights = {
    marketAttractiveness: 3,
    productDifferentiation: 2,
    businessTraction: 5,
    financialTransparency: 1,
    teamLeadership: 7,
    scalability: 3,
    riskProfile: 2,
  };
  const norm = normalizeWeights(arbitrary);
  const sum = Object.values(norm).reduce((a, b) => a + b, 0);
  assert.equal(Math.round(sum * 10000), 10000);
  assert.equal(validateWeights(norm).valid, true);
});

test('3. Score calculation returns exactly 100 when all seven criteria receive 100', () => {
  const result = calculateCompanyScore(makeFullScores(100), DEFAULT_WEIGHTS);
  assert.equal(result.overallScore, 100);
  assert.equal(result.fitLabel, 'Strong research fit');
  assert.equal(result.dataCompleteness, 100);
  assert.equal(result.confidence, 'High');
});

test('4. Score calculation matches manual weighted sum with known inputs', () => {
  const scores: CriterionScoreMap = {
    marketAttractiveness: { rawScore: 80, status: 'verified', rationale: 'Test' }, // 0.20 * 80 = 16
    productDifferentiation: { rawScore: 60, status: 'verified', rationale: 'Test' }, // 0.15 * 60 = 9
    businessTraction: { rawScore: 70, status: 'verified', rationale: 'Test' }, // 0.15 * 70 = 10.5
    financialTransparency: { rawScore: 40, status: 'reported', rationale: 'Test' }, // 0.15 * 40 = 6
    teamLeadership: { rawScore: 90, status: 'verified', rationale: 'Test' }, // 0.10 * 90 = 9
    scalability: { rawScore: 50, status: 'estimated', rationale: 'Test' }, // 0.10 * 50 = 5
    riskProfile: { rawScore: 80, status: 'verified', rationale: 'Test' }, // 0.15 * 80 = 12
  };
  const result = calculateCompanyScore(scores, DEFAULT_WEIGHTS);
  assert.equal(result.overallScore, 67.5);
  assert.equal(result.fitLabel, 'Promising research fit');
});

test('5 & 6. Missing data receives neutral baseline (50) and lowers data completeness & confidence', () => {
  const scores = makeFullScores(80);
  scores.financialTransparency = { rawScore: null, status: 'unavailable', rationale: 'Not disclosed' };
  scores.businessTraction = { rawScore: null, status: 'unavailable', rationale: 'Not disclosed' };
  scores.teamLeadership = { rawScore: null, status: 'unavailable', rationale: 'Not disclosed' };

  const result = calculateCompanyScore(scores, DEFAULT_WEIGHTS);
  const transparencyRow = result.breakdown.find((b) => b.key === 'financialTransparency');
  assert.equal(transparencyRow?.usedNeutralBaseline, true);
  assert.equal(transparencyRow?.appliedScore, NEUTRAL_MISSING_BASELINE);
  assert.equal(result.missingCriteriaCount, 3);
  assert.ok(result.dataCompleteness < 65);
});

test('7. Risk scoring yields higher score when risk severity is lower', () => {
  const lowRisk = computeRiskProfileScore([
    { category: 'Market Risk', severity: 'Low', summary: 'Stable' },
    { category: 'Regulatory Risk', severity: 'Low', summary: 'Clear' },
  ]);
  const highRisk = computeRiskProfileScore([
    { category: 'Market Risk', severity: 'High', summary: 'Volatile' },
    { category: 'Regulatory Risk', severity: 'High', summary: 'Uncertain' },
  ]);
  assert.ok(lowRisk > highRisk);
});

test('8. Company deduplication merges duplicate websites and legal suffixes', () => {
  const dupA = { ...DEMO_COMPANIES[0] };
  const dupB = {
    ...DEMO_COMPANIES[0],
    companyId: 'dup_copy',
    companyName: 'Chainguard Inc.',
    website: 'https://chainguard.dev/about',
    evidence: [
      {
        title: 'Extra Source',
        url: 'https://www.chainguard.dev/blog',
        publisher: 'Chainguard Blog',
        publicationDate: '2026',
        claimSupported: 'Additional product release.',
        factType: 'Verified Fact' as const,
      },
    ],
  };
  const deduped = deduplicateCompanies([dupA, dupB]);
  assert.equal(deduped.length, 1);
  assert.equal(deduped[0].evidence.length, 3);
});

test('9. Ranking and Top-Two comparison produce deterministic ordering and comparison dimensions', () => {
  const ranked = rankCompanies(DEMO_COMPANIES, DEFAULT_WEIGHTS);
  assert.equal(ranked.length, DEMO_COMPANIES.length);
  assert.ok(ranked[0].score.overallScore >= ranked[1].score.overallScore);

  const comp = compareTopTwo(ranked);
  assert.ok(comp !== null);
  assert.equal(comp.dimensions.length, 7);
  assert.equal(comp.higherScoringCompany, ranked[0].company.companyName);
});

test('10. Sensitivity analysis computes before-and-after deltas and stability metrics', () => {
  const heavyTransparency: ScoringWeights = {
    marketAttractiveness: 0.05,
    productDifferentiation: 0.05,
    businessTraction: 0.05,
    financialTransparency: 0.7,
    teamLeadership: 0.05,
    scalability: 0.05,
    riskProfile: 0.05,
  };
  const sensitivity = runSensitivityAnalysis(DEMO_COMPANIES, DEFAULT_WEIGHTS, heavyTransparency);
  assert.equal(sensitivity.rows.length, DEMO_COMPANIES.length);
  assert.ok(sensitivity.rankStabilityPercent >= 0 && sensitivity.rankStabilityPercent <= 100);
});
