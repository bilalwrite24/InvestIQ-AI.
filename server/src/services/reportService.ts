import type { CompanyRecord, RankedCompany, ResearchProject, ResearchReportDocument, SensitivityAnalysisResult, TopTwoComparisonResult } from '../../../src/lib/types';
import { compareTopTwo, runSensitivityAnalysis, SENSITIVITY_SCENARIOS } from '../../../src/lib/comparison';
import { CRITERION_META, rankCompanies } from '../../../src/lib/scoring';

export function buildResearchReport(params: {
  project: ResearchProject;
  companies: CompanyRecord[];
}): ResearchReportDocument {
  const { project, companies } = params;
  const ranked: RankedCompany[] = rankCompanies(companies, project.weights);
  const comparison: TopTwoComparisonResult | null = compareTopTwo(ranked);
  const scenarioA = SENSITIVITY_SCENARIOS[1];
  const sensitivity: SensitivityAnalysisResult = runSensitivityAnalysis(
    companies,
    project.weights,
    scenarioA.weights
  );

  const avgScore =
    ranked.length > 0
      ? Math.round((ranked.reduce((s, r) => s + r.score.overallScore, 0) / ranked.length) * 100) /
        100
      : 0;
  const avgCompleteness =
    ranked.length > 0
      ? Math.round(
          (ranked.reduce((s, r) => s + r.score.dataCompleteness, 0) / ranked.length) * 10
        ) / 10
      : 0;

  const leader = ranked[0];
  const runnerUp = ranked[1];
  const prefs = project.investmentPreferences;

  const evidenceAndSources = ranked.flatMap((r) =>
    (r.company.evidence || []).map((ev) => ({
      companyName: r.company.companyName,
      title: ev.title,
      publisher: ev.publisher,
      url: ev.url,
      claimSupported: ev.claimSupported,
    }))
  );

  return {
    reportId: `rep_${project.projectId}_${Date.now().toString(36)}`,
    userId: project.userId,
    projectId: project.projectId,
    title: `${project.title} — Institutional Research Report`,
    generatedAt: new Date().toISOString(),
    isDemo: project.isDemo,
    sections: {
      executiveSummary: leader
        ? `This research dossier evaluates ${ranked.length} private companies in ${project.industry} (${project.country}) against the investor's ${prefs.stage} / ${prefs.businessModel} mandate (${prefs.minInvestment.toLocaleString()}–${prefs.maxInvestment.toLocaleString()} ${prefs.currency}). Under the active seven-criterion model, the cohort achieved an average score of ${avgScore}/100 with ${avgCompleteness}% average public evidence completeness. ${leader.company.companyName} ranked #1 at ${leader.score.overallScore.toFixed(2)}/100 (${leader.score.fitLabel})${runnerUp ? `, followed by ${runnerUp.company.companyName} at ${runnerUp.score.overallScore.toFixed(2)}/100 (${runnerUp.score.fitLabel})` : ''}.`
        : 'No qualifying private companies have been evaluated in this project yet.',
      investorRequirements: `Budget: ${prefs.budget.toLocaleString()} ${prefs.currency} | Check Size: ${prefs.minInvestment.toLocaleString()}–${prefs.maxInvestment.toLocaleString()} ${prefs.currency} | Sector: ${prefs.industry}${prefs.subIndustry ? ` (${prefs.subIndustry})` : ''} | Region: ${prefs.country} | Stage: ${prefs.stage} | Risk Tolerance: ${prefs.riskTolerance} | Horizon: ${prefs.horizon} | Model: ${prefs.businessModel}. Additional Preferences: ${(prefs.interests || 'None').replace(/\.+$/, '')}. Exclusions: ${(prefs.exclusions || 'None').replace(/\.+$/, '')}.`,
      researchMethodology:
        'InvestIQ AI employs a two-stage evidence-first pipeline: (1) search-grounded discovery across official company sites, newsrooms, and public business disclosures; and (2) deterministic Weighted Multi-Criteria Decision-Making (MCDM) scoring across seven dimensions. Unavailable private metrics receive a neutral 50/100 baseline and reduce the reported data completeness and confidence rating rather than fabricating financial figures.',
      companyDiscoveryProcess: `Discovery screened private entities operating in ${project.country} within ${project.industry}, deduplicated records by canonical website domain and normalized legal name, verified private operating status, and extracted traceable source URLs.`,
      discoveredCompaniesList: ranked.map((r) => ({
        name: r.company.companyName,
        country: r.company.country,
        industry: r.company.industry,
        stage: String(r.company.profileData.stage),
        website: r.company.website,
        confidence: r.score.confidence,
      })),
      companyProfilesSummary: ranked.map((r) => ({
        name: r.company.companyName,
        overview: r.company.profileData.description,
        strengths: r.company.profileData.keyStrengths,
        risks: r.company.profileData.riskDimensions.map((d) => `${d.category}: ${d.severity}`),
        financials: `Funding: ${r.company.profileData.announcedFunding} | Revenue: ${r.company.profileData.disclosedRevenue}`,
      })),
      mathematicalScoringMethod: `Overall Score = Σ (Weight_i × CriterionScore_i). Active weights: ${CRITERION_META.map(
        (m) => `${m.shortLabel} ${(project.weights[m.key] * 100).toFixed(1)}%`
      ).join(', ')}.`,
      companyRankingTable: ranked.map((r) => ({
        rank: r.rank,
        name: r.company.companyName,
        overallScore: r.score.overallScore,
        fitLabel: r.score.fitLabel,
        dataCompleteness: r.score.dataCompleteness,
        confidence: r.score.confidence,
      })),
      topTwoComparisonSummary: comparison
        ? comparison.narrativeSummary
        : 'At least two evaluated companies are required for a side-by-side comparison.',
      riskAssessmentSummary: ranked
        .map(
          (r) =>
            `${r.company.companyName} (Risk Profile Score: ${
              r.score.breakdown.find((b) => b.key === 'riskProfile')?.appliedScore ?? 50
            }/100): ${r.company.profileData.majorUncertainties.join('; ') || 'Standard private-market uncertainty.'}`
        )
        .join('\n'),
      sensitivityAnalysisSummary: `Testing Scenario A (Market Growth Focus: 35% Market Attractiveness weight): ${sensitivity.interpretation}`,
      evidenceAndSources,
      limitationsAndDisclaimers: [
        'InvestIQ AI is a quantitative research and decision-support platform, not a registered investment advisor, broker-dealer, or fiduciary.',
        'Private companies are not required to publish audited financial statements; missing metrics are marked "Not publicly disclosed" and assigned a neutral baseline of 50/100.',
        'Scores reflect research fit under user-selected criteria and weights, not guaranteed future investment performance.',
      ],
      finalResearchSummary: leader
        ? `Based on publicly traceable evidence and the active multi-criteria weights, ${leader.company.companyName} (${leader.score.overallScore.toFixed(2)}/100) and ${runnerUp ? `${runnerUp.company.companyName} (${runnerUp.score.overallScore.toFixed(2)}/100)` : 'remaining candidates'} warrant primary human due diligence, direct management verification, and private data-room review prior to any capital allocation decision.`
        : 'Complete company discovery to generate a final research conclusion.',
    },
  };
}
