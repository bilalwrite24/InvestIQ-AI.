import React, { useState } from 'react';
import { ExternalLink, Globe, Loader2, ShieldAlert } from 'lucide-react';
import type { RankedCompany } from '../lib/types';

interface CompanyProfileViewProps {
  rankedCompanies: RankedCompany[];
  selectedCompanyId: string | null;
  onSelectCompany: (companyId: string) => void;
  geminiConfigured: boolean;
  onRunDeepVerification: (companyId: string) => Promise<{
    briefing: string;
    sources: Array<{ title: string; url: string }>;
  }>;
}

export const CompanyProfileView: React.FC<CompanyProfileViewProps> = ({
  rankedCompanies,
  selectedCompanyId,
  onSelectCompany,
  geminiConfigured,
  onRunDeepVerification,
}) => {
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [liveBriefing, setLiveBriefing] = useState<{
    companyId: string;
    briefing: string;
    sources: Array<{ title: string; url: string }>;
  } | null>(null);

  if (rankedCompanies.length === 0) {
    return (
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-3">
        <h1 className="text-xl font-bold font-display">No Company Profile Selected</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Run a discovery session or load Demonstration Mode to inspect structured 7-section company dossiers.
        </p>
      </div>
    );
  }

  const active =
    rankedCompanies.find((r) => r.company.companyId === selectedCompanyId) || rankedCompanies[0];
  const { company, score, rank } = active;
  const p = company.profileData;

  const handleVerify = async () => {
    setVerifying(true);
    setVerifyError(null);
    try {
      const res = await onRunDeepVerification(company.companyId);
      setLiveBriefing({ companyId: company.companyId, ...res });
    } catch (err: unknown) {
      setVerifyError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Selector & Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Rank #{rank} · {company.industry} · {company.country}
          </div>
          <h1 className="text-2xl lg:text-3xl font-bold font-display tracking-tight mt-0.5">
            {company.companyName}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Switch company profile"
            value={company.companyId}
            onChange={(e) => onSelectCompany(e.target.value)}
            className="px-3.5 py-2 text-sm rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700"
          >
            {rankedCompanies.map((r) => (
              <option key={r.company.companyId} value={r.company.companyId}>
                #{r.rank} {r.company.companyName} ({r.score.overallScore.toFixed(1)})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleVerify}
            disabled={verifying || !geminiConfigured}
            title={!geminiConfigured ? 'Requires GEMINI_API_KEY in Settings > Secrets' : undefined}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-medium whitespace-nowrap"
          >
            {verifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Globe className="w-4 h-4" />}
            Verify Live Web Evidence
          </button>
        </div>
      </div>

      {verifyError && (
        <div className="p-3 rounded-lg border border-red-500/40 bg-red-500/10 text-xs text-red-600 dark:text-red-300">
          {verifyError}
        </div>
      )}

      {liveBriefing && liveBriefing.companyId === company.companyId && (
        <section className="bg-blue-500/5 border border-blue-500/30 rounded-xl p-5 space-y-3">
          <h2 className="font-display font-semibold text-base text-blue-600 dark:text-cyan-400">
            Live Search-Grounded Verification Update
          </h2>
          <p className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-line leading-relaxed">
            {liveBriefing.briefing}
          </p>
          {liveBriefing.sources.length > 0 && (
            <div className="pt-2 border-t border-blue-500/20 space-y-1">
              <div className="text-xs font-semibold">Grounded URLs:</div>
              <ul className="space-y-1">
                {liveBriefing.sources.map((s) => (
                  <li key={s.url}>
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-blue-600 dark:text-cyan-400 hover:underline inline-flex items-center gap-1"
                    >
                      {s.title}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* Mathematical Score Summary & Breakdown */}
      <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <h2 className="font-display font-semibold text-base">
              Mathematical Multi-Criteria Evaluation
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {score.methodologyNote}
            </p>
          </div>
          <div className="flex items-center gap-6">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Overall Score</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-blue-600 dark:text-cyan-400">
                {score.overallScore.toFixed(2)} / 100
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Completeness</div>
              <div className="text-xl font-semibold font-mono tabular-nums">
                {score.dataCompleteness}%
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Fit &amp; Confidence</div>
              <div className="text-sm font-semibold">
                {score.fitLabel} · {score.confidence}
              </div>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-2 pr-3 font-medium">Criterion</th>
                <th className="py-2 pr-3 font-medium text-right">Weight</th>
                <th className="py-2 pr-3 font-medium text-right">Applied Score</th>
                <th className="py-2 pr-3 font-medium text-right">Weighted Contrib.</th>
                <th className="py-2 pr-3 font-medium">Evidence Status</th>
                <th className="py-2 font-medium">Rationale</th>
              </tr>
            </thead>
            <tbody>
              {score.breakdown.map((row) => (
                <tr
                  key={row.key}
                  className="border-b border-slate-100 dark:border-slate-800/60 last:border-0"
                >
                  <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-white">
                    {row.label}
                  </td>
                  <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                    {(row.weight * 100).toFixed(1)}%
                  </td>
                  <td className="py-2.5 pr-3 text-right font-mono tabular-nums font-semibold">
                    {row.appliedScore.toFixed(1)}
                    {row.usedNeutralBaseline && ' (Baseline)'}
                  </td>
                  <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-blue-600 dark:text-cyan-400 font-semibold">
                    +{row.weightedContribution.toFixed(2)}
                  </td>
                  <td className="py-2.5 pr-3 capitalize text-slate-600 dark:text-slate-300">
                    {row.status}
                  </td>
                  <td className="py-2.5 text-slate-600 dark:text-slate-400 max-w-md">
                    {row.rationale}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Sections A-D */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* A. Company Overview */}
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
          <h2 className="font-display font-semibold text-base">A. Company Overview</h2>
          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{p.description}</p>
          <dl className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
            <div>
              <dt className="text-slate-500">Website</dt>
              <dd className="font-medium mt-0.5">
                {company.website !== 'Not publicly disclosed' ? (
                  <a
                    href={company.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 dark:text-cyan-400 hover:underline inline-flex items-center gap-1"
                  >
                    {company.website}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ) : (
                  'Not publicly disclosed'
                )}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Founding Year</dt>
              <dd className="font-medium mt-0.5 font-mono">{p.foundingYear}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Company Stage</dt>
              <dd className="font-medium mt-0.5">{p.stage}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Business Model</dt>
              <dd className="font-medium mt-0.5">{p.businessModel}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Sub-Industry</dt>
              <dd className="font-medium mt-0.5">{p.subIndustry}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Research Date</dt>
              <dd className="font-medium mt-0.5 font-mono">{p.researchDate}</dd>
            </div>
          </dl>
        </section>

        {/* D. Financial Information */}
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
          <h2 className="font-display font-semibold text-base">D. Financial Information &amp; Transparency</h2>
          <dl className="space-y-3 text-xs">
            <div>
              <dt className="text-slate-500">Publicly Announced Funding</dt>
              <dd className="font-medium text-sm text-slate-900 dark:text-white mt-0.5">
                {p.announcedFunding}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Publicly Disclosed Revenue</dt>
              <dd className="font-medium text-sm text-slate-900 dark:text-white mt-0.5">
                {p.disclosedRevenue}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Employee Information</dt>
              <dd className="font-medium text-sm text-slate-900 dark:text-white mt-0.5">
                {p.employeeCount}
              </dd>
            </div>
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <dt className="text-slate-500">Financial Transparency Assessment</dt>
              <dd className="text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                {p.financialTransparencyNote}
              </dd>
            </div>
          </dl>
        </section>

        {/* B. Business Analysis */}
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
          <h2 className="font-display font-semibold text-base">B. Business Analysis</h2>
          <div className="space-y-2.5 text-xs">
            <div>
              <span className="font-semibold text-slate-900 dark:text-white">Products &amp; Services: </span>
              <span className="text-slate-600 dark:text-slate-300">
                {p.productsServices.join(' · ') || 'Not publicly disclosed'}
              </span>
            </div>
            <div>
              <span className="font-semibold text-slate-900 dark:text-white">Target Customers: </span>
              <span className="text-slate-600 dark:text-slate-300">{p.targetCustomers}</span>
            </div>
            <div>
              <span className="font-semibold text-slate-900 dark:text-white">Revenue Model: </span>
              <span className="text-slate-600 dark:text-slate-300">{p.revenueModel}</span>
            </div>
            <div>
              <span className="font-semibold text-slate-900 dark:text-white">Competitive Positioning: </span>
              <span className="text-slate-600 dark:text-slate-300">{p.competitivePositioning}</span>
            </div>
            <div>
              <span className="font-semibold text-slate-900 dark:text-white">Distribution Strategy: </span>
              <span className="text-slate-600 dark:text-slate-300">{p.distributionStrategy}</span>
            </div>
            <div>
              <span className="font-semibold text-slate-900 dark:text-white">Growth Opportunities: </span>
              <span className="text-slate-600 dark:text-slate-300">
                {p.growthOpportunities.join('; ') || 'Not publicly disclosed'}
              </span>
            </div>
          </div>
        </section>

        {/* C. Market Analysis */}
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
          <h2 className="font-display font-semibold text-base">C. Market Analysis</h2>
          <div className="space-y-2.5 text-xs">
            <div>
              <span className="font-semibold text-slate-900 dark:text-white">Market Trends: </span>
              <span className="text-slate-600 dark:text-slate-300">
                {p.marketTrends.join('; ') || 'Not publicly disclosed'}
              </span>
            </div>
            <div>
              <span className="font-semibold text-slate-900 dark:text-white">Evidenced Market Size: </span>
              <span className="text-slate-600 dark:text-slate-300">{p.marketSizeEvidence}</span>
            </div>
            <div>
              <span className="font-semibold text-slate-900 dark:text-white">Industry Growth Factors: </span>
              <span className="text-slate-600 dark:text-slate-300">
                {p.industryGrowthFactors.join('; ') || 'Not publicly disclosed'}
              </span>
            </div>
            <div>
              <span className="font-semibold text-slate-900 dark:text-white">Competitive Landscape: </span>
              <span className="text-slate-600 dark:text-slate-300">{p.competitiveLandscape}</span>
            </div>
          </div>
        </section>
      </div>

      {/* E. Risk Analysis */}
      <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-500" />
          <h2 className="font-display font-semibold text-base">E. Six-Dimension Risk Analysis</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {p.riskDimensions.map((risk) => (
            <div
              key={risk.category}
              className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-900 dark:text-white">{risk.category}</span>
                <span
                  className={`font-medium ${
                    risk.severity === 'Low'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : risk.severity === 'Moderate'
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-red-600 dark:text-red-400'
                  }`}
                >
                  {risk.severity} Risk
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {risk.summary}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* F. Research Evidence & G. AI Research Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
          <h2 className="font-display font-semibold text-base">F. Traceable Research Evidence</h2>
          {company.evidence.length === 0 ? (
            <p className="text-xs text-slate-500">No external URLs recorded for this entity.</p>
          ) : (
            <ul className="space-y-3">
              {company.evidence.map((ev, idx) => (
                <li
                  key={`${ev.url}-${idx}`}
                  className="text-xs border-b border-slate-100 dark:border-slate-800 pb-3 last:border-0"
                >
                  <div className="flex items-start justify-between gap-2">
                    <a
                      href={ev.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-blue-600 dark:text-cyan-400 hover:underline inline-flex items-center gap-1"
                    >
                      {ev.title}
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                    <span className="text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {ev.factType}
                    </span>
                  </div>
                  <div className="text-slate-500 dark:text-slate-400 mt-0.5">
                    {ev.publisher} · {ev.publicationDate}
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 mt-1">{ev.claimSupported}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="font-display font-semibold text-base">
            G. AI Research Summary (Facts vs. Analysis)
          </h2>
          <div className="space-y-3 text-xs">
            <div>
              <div className="font-semibold text-emerald-600 dark:text-emerald-400">
                Key Strengths
              </div>
              <ul className="list-disc pl-4 mt-1 space-y-1 text-slate-600 dark:text-slate-300">
                {p.keyStrengths.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
            <div>
              <div className="font-semibold text-amber-600 dark:text-amber-400">
                Key Weaknesses &amp; Major Uncertainties
              </div>
              <ul className="list-disc pl-4 mt-1 space-y-1 text-slate-600 dark:text-slate-300">
                {[...p.keyWeaknesses, ...p.majorUncertainties].map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </div>
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
              <div>
                <span className="font-semibold">Verified Facts: </span>
                <span className="text-slate-600 dark:text-slate-300">
                  {p.factSummary.verifiedFacts.join(' ') || 'See cited official URLs.'}
                </span>
              </div>
              <div>
                <span className="font-semibold">Reported Claims: </span>
                <span className="text-slate-600 dark:text-slate-300">
                  {p.factSummary.reportedClaims.join(' ') || 'None recorded.'}
                </span>
              </div>
              <div>
                <span className="font-semibold">Suitability Commentary: </span>
                <span className="text-slate-600 dark:text-slate-300">{p.suitabilitySummary}</span>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
