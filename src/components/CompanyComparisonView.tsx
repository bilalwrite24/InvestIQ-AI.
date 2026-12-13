import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { compareTopTwo } from '../lib/comparison';
import type { RankedCompany } from '../lib/types';

interface CompanyComparisonViewProps {
  rankedCompanies: RankedCompany[];
  onSelectCompany: (companyId: string) => void;
}

export const CompanyComparisonView: React.FC<CompanyComparisonViewProps> = ({
  rankedCompanies,
  onSelectCompany,
}) => {
  const comparison = compareTopTwo(rankedCompanies);

  if (!comparison) {
    return (
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-3">
        <h1 className="text-xl font-bold font-display">Top-Two Company Comparison</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          At least two evaluated companies in the active project are required to perform a side-by-side comparison.
        </p>
      </div>
    );
  }

  const { companyA, companyB, dimensions } = comparison;

  const shortLabels: Record<string, string> = {
    marketAttractiveness: 'Market',
    productDifferentiation: 'Product',
    businessTraction: 'Traction',
    financialTransparency: 'Transparency',
    teamLeadership: 'Team',
    scalability: 'Scalability',
    riskProfile: 'Risk Profile',
  };

  const radarData = dimensions.map((d) => ({
    criterion: shortLabels[d.criterion] || d.label,
    [companyA.company.companyName]: d.companyAScore,
    [companyB.company.companyName]: d.companyBScore,
  }));

  const barData = dimensions.map((d) => ({
    criterion: shortLabels[d.criterion] || d.label.split(' ')[0],
    [companyA.company.companyName]: d.companyAContribution,
    [companyB.company.companyName]: d.companyBContribution,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold font-display tracking-tight">
          Top-Two Company Comparison
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Side-by-side quantitative and evidence comparison between Rank #1 and Rank #2 candidates.
        </p>
      </div>

      {/* Top Comparison Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[companyA, companyB].map((item) => (
          <section
            key={item.company.companyId}
            className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-blue-600 dark:text-cyan-400">
                  Rank #{item.rank} Candidate · {item.company.country}
                </div>
                <button
                  type="button"
                  onClick={() => onSelectCompany(item.company.companyId)}
                  className="text-xl font-bold font-display text-slate-900 dark:text-white hover:text-blue-500 mt-0.5 text-left"
                >
                  {item.company.companyName}
                </button>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold font-mono tabular-nums text-blue-600 dark:text-cyan-400">
                  {item.score.overallScore.toFixed(2)}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {item.score.fitLabel}
                </div>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-3 text-xs pt-3 border-t border-slate-100 dark:border-slate-800">
              <div>
                <dt className="text-slate-500">Business Model</dt>
                <dd className="font-medium mt-0.5">{item.company.profileData.businessModel}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Stage</dt>
                <dd className="font-medium mt-0.5">{item.company.profileData.stage}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Evidence Completeness</dt>
                <dd className="font-medium font-mono tabular-nums mt-0.5">
                  {item.score.dataCompleteness}% ({item.score.confidence})
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Announced Funding</dt>
                <dd className="font-medium mt-0.5 truncate" title={item.company.profileData.announcedFunding}>
                  {item.company.profileData.announcedFunding}
                </dd>
              </div>
            </dl>

            <div className="text-xs space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">Key Strengths: </span>
                <span className="text-slate-600 dark:text-slate-300">
                  {item.company.profileData.keyStrengths.join(' · ')}
                </span>
              </div>
              <div>
                <span className="font-semibold text-amber-600 dark:text-amber-400">Key Risks / Gaps: </span>
                <span className="text-slate-600 dark:text-slate-300">
                  {item.company.profileData.keyWeaknesses.join(' · ')}
                </span>
              </div>
            </div>
          </section>
        ))}
      </div>

      {/* Charts: Radar & Weighted Contribution Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <h2 className="font-display font-semibold text-base">
            Seven-Criterion Radar Comparison
          </h2>
          <div className="h-72 w-full" data-testid="chart-comparison-radar">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData} outerRadius="68%">
                <PolarGrid stroke="#334155" opacity={0.35} />
                <PolarAngleAxis dataKey="criterion" tick={{ fontSize: 10, fill: '#94A3B8' }} />
                <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#64748B' }} />
                <Radar
                  name={companyA.company.companyName}
                  dataKey={companyA.company.companyName}
                  stroke="#3B82F6"
                  fill="#3B82F6"
                  fillOpacity={0.28}
                />
                <Radar
                  name={companyB.company.companyName}
                  dataKey={companyB.company.companyName}
                  stroke="#06B6D4"
                  fill="#06B6D4"
                  fillOpacity={0.24}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#1E293B',
                    borderRadius: '8px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <h2 className="font-display font-semibold text-base">
            Weighted Score Contribution Breakdown
          </h2>
          <div className="h-72 w-full" data-testid="chart-comparison-bar">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 8, right: 12, left: -16, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                <XAxis dataKey="criterion" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#1E293B',
                    borderRadius: '8px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey={companyA.company.companyName} fill="#3B82F6" radius={[4, 4, 0, 0]} />
                <Bar dataKey={companyB.company.companyName} fill="#06B6D4" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Dimension Table & AI Comparison Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
          <h2 className="font-display font-semibold text-base">Dimension-by-Dimension Matrix</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2 pr-3 font-medium">Criterion</th>
                  <th className="py-2 pr-3 font-medium text-right">{companyA.company.companyName}</th>
                  <th className="py-2 pr-3 font-medium text-right">{companyB.company.companyName}</th>
                  <th className="py-2 font-medium text-right">Delta</th>
                </tr>
              </thead>
              <tbody>
                {dimensions.map((d) => (
                  <tr
                    key={d.criterion}
                    className="border-b border-slate-100 dark:border-slate-800/60 last:border-0"
                  >
                    <td className="py-2.5 pr-3 font-medium">{d.label.replace(' (Lower Risk = Higher Score)', '')}</td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                      {d.companyAScore.toFixed(1)}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                      {d.companyBScore.toFixed(1)}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums font-semibold">
                      {d.delta > 0 ? `+${d.delta.toFixed(1)}` : d.delta.toFixed(1)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
          <h2 className="font-display font-semibold text-base">
            Structured Comparative Assessment
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-line leading-relaxed">
            {comparison.narrativeSummary}
          </p>
        </section>
      </div>
    </div>
  );
};
