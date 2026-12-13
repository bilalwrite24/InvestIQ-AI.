import { CRITERION_META, normalizeWeights, rankCompanies } from './scoring';
import type {
  CompanyRecord,
  ComparisonDimension,
  RankedCompany,
  ScoringWeights,
  SensitivityAnalysisResult,
  SensitivityRankRow,
  TopTwoComparisonResult,
} from './types';

export function compareTopTwo(
  ranked: RankedCompany[]
): TopTwoComparisonResult | null {
  if (ranked.length < 2) return null;
  const companyA = ranked[0];
  const companyB = ranked[1];

  const dimensions: ComparisonDimension[] = CRITERION_META.map((meta) => {
    const breakA = companyA.score.breakdown.find((b) => b.key === meta.key);
    const breakB = companyB.score.breakdown.find((b) => b.key === meta.key);
    const scoreA = breakA?.appliedScore ?? 50;
    const scoreB = breakB?.appliedScore ?? 50;
    const contribA = breakA?.weightedContribution ?? 0;
    const contribB = breakB?.weightedContribution ?? 0;
    const delta = Math.round((scoreA - scoreB) * 100) / 100;

    return {
      criterion: meta.key,
      label: meta.label,
      companyAScore: scoreA,
      companyBScore: scoreB,
      companyAContribution: contribA,
      companyBContribution: contribB,
      leader: delta > 0.5 ? 'A' : delta < -0.5 ? 'B' : 'Tie',
      delta,
    };
  });

  const scoreGap = Math.round((companyA.score.overallScore - companyB.score.overallScore) * 100) / 100;
  const completenessGap =
    Math.round((companyA.score.dataCompleteness - companyB.score.dataCompleteness) * 10) / 10;

  const higherScoringCompany =
    scoreGap >= 0 ? companyA.company.companyName : companyB.company.companyName;

  const strongerEvidenceCompany =
    companyA.score.dataCompleteness >= companyB.score.dataCompleteness
      ? companyA.company.companyName
      : companyB.company.companyName;

  const topAdvantagesA = dimensions
    .filter((d) => d.delta > 2)
    .sort((x, y) => y.delta - x.delta)
    .slice(0, 2)
    .map(
      (d) =>
        `${companyA.company.companyName} leads in ${d.label} (${d.companyAScore.toFixed(1)} vs ${d.companyBScore.toFixed(1)}).`
    );

  const topAdvantagesB = dimensions
    .filter((d) => d.delta < -2)
    .sort((x, y) => x.delta - y.delta)
    .slice(0, 2)
    .map(
      (d) =>
        `${companyB.company.companyName} leads in ${d.label} (${d.companyBScore.toFixed(1)} vs ${d.companyAScore.toFixed(1)}).`
    );

  const keyDifferences = [
    ...topAdvantagesA,
    ...topAdvantagesB,
    `Evidence completeness differs by ${Math.abs(completenessGap).toFixed(1)} percentage points (${companyA.score.dataCompleteness}% vs ${companyB.score.dataCompleteness}%).`,
    `Stage & model contrast: ${companyA.company.companyName} (${companyA.company.profileData.stage}, ${companyA.company.profileData.businessModel}) vs ${companyB.company.companyName} (${companyB.company.profileData.stage}, ${companyB.company.profileData.businessModel}).`,
  ];

  const narrativeSummary = [
    `1. Higher Overall Score: ${higherScoringCompany} ranks higher at ${companyA.score.overallScore.toFixed(2)}/100 (${companyA.score.fitLabel}) compared with ${companyB.company.companyName} at ${companyB.score.overallScore.toFixed(2)}/100 (${companyB.score.fitLabel}), a net gap of ${scoreGap.toFixed(2)} points under the active weights.`,
    `2. Drivers of Score Differential: ${topAdvantagesA[0] || `${companyA.company.companyName} holds a balanced edge across weighted criteria.`} ${topAdvantagesB[0] || ''}`.trim(),
    `3. Evidence Depth: ${strongerEvidenceCompany} exhibits stronger public evidence completeness (${Math.max(companyA.score.dataCompleteness, companyB.score.dataCompleteness)}% vs ${Math.min(companyA.score.dataCompleteness, companyB.score.dataCompleteness)}%), directly influencing confidence ratings (${companyA.score.confidence} vs ${companyB.score.confidence}).`,
    `4. Significant Uncertainties: ${companyA.company.companyName} faces ${companyA.company.profileData.majorUncertainties[0] || 'standard private-company disclosure gaps'}; ${companyB.company.companyName} faces ${companyB.company.profileData.majorUncertainties[0] || 'disclosure uncertainty'}.`,
    `5. Criteria Alignment Disclaimer: Suitability reflects alignment with your selected criteria and weights—not a guaranteed investment outcome.`,
  ].join('\n\n');

  return {
    companyA,
    companyB,
    dimensions,
    scoreGap,
    completenessGap,
    higherScoringCompany,
    strongerEvidenceCompany,
    keyDifferences,
    narrativeSummary,
  };
}

export function runSensitivityAnalysis(
  companies: CompanyRecord[],
  baselineWeightsInput: ScoringWeights,
  adjustedWeightsInput: ScoringWeights
): SensitivityAnalysisResult {
  const baselineWeights = normalizeWeights(baselineWeightsInput);
  const adjustedWeights = normalizeWeights(adjustedWeightsInput);

  const baseRanked = rankCompanies(companies, baselineWeights);
  const adjRanked = rankCompanies(companies, adjustedWeights);

  const adjMap = new Map(adjRanked.map((r) => [r.company.companyId, r]));

  const rows: SensitivityRankRow[] = baseRanked.map((baseItem) => {
    const adjItem = adjMap.get(baseItem.company.companyId)!;
    return {
      companyId: baseItem.company.companyId,
      companyName: baseItem.company.companyName,
      baselineRank: baseItem.rank,
      adjustedRank: adjItem.rank,
      rankDelta: baseItem.rank - adjItem.rank,
      baselineScore: baseItem.score.overallScore,
      adjustedScore: adjItem.score.overallScore,
      scoreDelta:
        Math.round((adjItem.score.overallScore - baseItem.score.overallScore) * 100) / 100,
    };
  });

  const unchangedCount = rows.filter((r) => r.rankDelta === 0).length;
  const rankStabilityPercent =
    rows.length > 0 ? Math.round((unchangedCount / rows.length) * 1000) / 10 : 100;

  const baseTop1 = baseRanked[0]?.company.companyId;
  const adjTop1 = adjRanked[0]?.company.companyId;
  const baseTop2 = baseRanked.slice(0, 2).map((r) => r.company.companyId).join(',');
  const adjTop2 = adjRanked.slice(0, 2).map((r) => r.company.companyId).join(',');

  const topLeaderFlipped = Boolean(baseTop1 && adjTop1 && baseTop1 !== adjTop1);
  const topTwoChanged = baseTop2 !== adjTop2;

  const interpretation = topLeaderFlipped
    ? `Re-weighting flipped the #1 ranked company from ${baseRanked[0]?.company.companyName} to ${adjRanked[0]?.company.companyName}. Overall ranking stability is ${rankStabilityPercent}%, confirming that final rankings depend meaningfully on investor weighting preferences.`
    : topTwoChanged
      ? `The #1 leader (${adjRanked[0]?.company.companyName}) held steady, while the #2 position shifted under the revised weights (overall rank stability ${rankStabilityPercent}%).`
      : `Top-two rankings remained invariant under the revised weights (overall rank stability ${rankStabilityPercent}%), indicating robust multi-criteria consensus across the leading candidates.`;

  return {
    baselineWeights,
    adjustedWeights,
    rows,
    rankStabilityPercent,
    topTwoChanged,
    topLeaderFlipped,
    interpretation,
  };
}

export const SENSITIVITY_SCENARIOS: Array<{
  id: string;
  label: string;
  description: string;
  weights: ScoringWeights;
}> = [
  {
    id: 'baseline',
    label: 'Institutional Baseline',
    description: 'Standard InvestIQ AI balanced 7-criterion model (20/15/15/15/10/10/15).',
    weights: {
      marketAttractiveness: 0.2,
      productDifferentiation: 0.15,
      businessTraction: 0.15,
      financialTransparency: 0.15,
      teamLeadership: 0.1,
      scalability: 0.1,
      riskProfile: 0.15,
    },
  },
  {
    id: 'scenario-a',
    label: 'Scenario A: Market Growth Focus',
    description: 'Increases Market Attractiveness weight to 35% for high-TAM expansion theses.',
    weights: {
      marketAttractiveness: 0.35,
      productDifferentiation: 0.15,
      businessTraction: 0.15,
      financialTransparency: 0.1,
      teamLeadership: 0.08,
      scalability: 0.07,
      riskProfile: 0.1,
    },
  },
  {
    id: 'scenario-b',
    label: 'Scenario B: Financial Transparency',
    description: 'Increases Financial Transparency weight to 30% for audit-ready diligence.',
    weights: {
      marketAttractiveness: 0.15,
      productDifferentiation: 0.12,
      businessTraction: 0.15,
      financialTransparency: 0.3,
      teamLeadership: 0.08,
      scalability: 0.05,
      riskProfile: 0.15,
    },
  },
  {
    id: 'scenario-c',
    label: 'Scenario C: Conservative Risk Profile',
    description: 'Increases Risk Profile weight to 32% to prioritize downside protection.',
    weights: {
      marketAttractiveness: 0.12,
      productDifferentiation: 0.12,
      businessTraction: 0.14,
      financialTransparency: 0.15,
      teamLeadership: 0.08,
      scalability: 0.07,
      riskProfile: 0.32,
    },
  },
  {
    id: 'scenario-d',
    label: 'Scenario D: Traction Evidence Focus',
    description: 'Increases Business Traction Evidence weight to 32% for commercial proof.',
    weights: {
      marketAttractiveness: 0.14,
      productDifferentiation: 0.14,
      businessTraction: 0.32,
      financialTransparency: 0.12,
      teamLeadership: 0.08,
      scalability: 0.1,
      riskProfile: 0.1,
    },
  },
];
