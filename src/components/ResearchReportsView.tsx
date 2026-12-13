import React, { useState } from 'react';
import { Download, ExternalLink, FileText, Loader2, Printer } from 'lucide-react';
import type { CompanyRecord, ResearchProject, ResearchReportDocument } from '../lib/types';

interface ResearchReportsViewProps {
  activeProject: ResearchProject | null;
  companies: CompanyRecord[];
  activeReport: ResearchReportDocument | null;
  onGenerateReport: () => Promise<ResearchReportDocument>;
}

export const ResearchReportsView: React.FC<ResearchReportsViewProps> = ({
  activeProject,
  companies,
  activeReport,
  onGenerateReport,
}) => {
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!activeProject || companies.length === 0) {
    return (
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-3">
        <h1 className="text-xl font-bold font-display">Institutional Research Reports</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Select or complete a research project first to generate a 14-section investment research report.
        </p>
      </div>
    );
  }

  const handleGenerate = async () => {
    setGenerating(true);
    setError(null);
    try {
      await onGenerateReport();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to generate report.');
    } finally {
      setGenerating(false);
    }
  };

  const handleDownloadJson = () => {
    if (!activeReport) return;
    const blob = new Blob([JSON.stringify(activeReport, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeReport.reportId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold font-display tracking-tight">
            AI Research Report Generator
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Compile a 14-section institutional dossier with scoring tables, source URLs, and disclaimers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleGenerate}
            disabled={generating}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium disabled:opacity-60 whitespace-nowrap"
          >
            {generating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FileText className="w-4 h-4" />
            )}
            {activeReport ? 'Regenerate Report' : 'Generate Research Report'}
          </button>

          {activeReport && (
            <>
              <button
                type="button"
                onClick={handlePrintPdf}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-xs font-medium hover:border-blue-500 whitespace-nowrap"
              >
                <Printer className="w-4 h-4" />
                Print / Export PDF
              </button>
              <button
                type="button"
                onClick={handleDownloadJson}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-xs font-medium hover:border-blue-500 whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                Download JSON
              </button>
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg border border-red-500/40 bg-red-500/10 text-xs text-red-600 dark:text-red-300">
          {error}
        </div>
      )}

      {!activeReport ? (
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center space-y-3">
          <h2 className="font-display font-semibold text-base">Ready to Compile 14-Section Report</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-lg mx-auto">
            Click &ldquo;Generate Research Report&rdquo; to assemble Executive Summary, Investor Requirements, Methodology, Discovered Companies, Scoring Breakdown, Top-Two Comparison, Risk Assessment, Sensitivity Analysis, and Cited References.
          </p>
        </div>
      ) : (
        <article className="print-report bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 lg:p-10 space-y-8">
          {/* Report Masthead */}
          <header className="border-b border-slate-200 dark:border-slate-800 pb-6 space-y-2">
            <div className="text-xs font-medium text-blue-600 dark:text-cyan-400">
              InvestIQ AI · Institutional Research Dossier
              {activeReport.isDemo ? ' · Demonstration Output' : ''}
            </div>
            <h2 className="text-2xl font-bold font-display text-slate-900 dark:text-white">
              {activeReport.title}
            </h2>
            <div className="text-xs text-slate-500 font-mono">
              Report ID: {activeReport.reportId} · Generated: {activeReport.generatedAt.slice(0, 10)}
            </div>
          </header>

          <section className="space-y-2">
            <h3 className="font-display font-semibold text-base">01. Executive Summary</h3>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {activeReport.sections.executiveSummary}
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="font-display font-semibold text-base">02. Investor Requirements</h3>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {activeReport.sections.investorRequirements}
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="font-display font-semibold text-base">03. Research Methodology</h3>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {activeReport.sections.researchMethodology}
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="font-display font-semibold text-base">04. Company Discovery Process</h3>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {activeReport.sections.companyDiscoveryProcess}
            </p>
          </section>

          <section className="space-y-3">
            <h3 className="font-display font-semibold text-base">05. List of Discovered Companies</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2 pr-3 font-medium">Company</th>
                    <th className="py-2 pr-3 font-medium">Country</th>
                    <th className="py-2 pr-3 font-medium">Industry</th>
                    <th className="py-2 pr-3 font-medium">Stage</th>
                    <th className="py-2 font-medium">Confidence</th>
                  </tr>
                </thead>
                <tbody>
                  {activeReport.sections.discoveredCompaniesList.map((c) => (
                    <tr key={c.name} className="border-b border-slate-100 dark:border-slate-800/60">
                      <td className="py-2 pr-3 font-medium">{c.name}</td>
                      <td className="py-2 pr-3">{c.country}</td>
                      <td className="py-2 pr-3">{c.industry}</td>
                      <td className="py-2 pr-3">{c.stage}</td>
                      <td className="py-2">{c.confidence}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="font-display font-semibold text-base">06. Company Profiles</h3>
            <div className="space-y-3">
              {activeReport.sections.companyProfilesSummary.map((cp) => (
                <div
                  key={cp.name}
                  className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1.5 text-xs"
                >
                  <div className="font-semibold text-sm">{cp.name}</div>
                  <p className="text-slate-600 dark:text-slate-300">{cp.overview}</p>
                  <div className="text-slate-500 font-mono">{cp.financials}</div>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-2">
            <h3 className="font-display font-semibold text-base">07. Mathematical Scoring Method</h3>
            <p className="text-sm text-slate-700 dark:text-slate-300 font-mono">
              {activeReport.sections.mathematicalScoringMethod}
            </p>
          </section>

          <section className="space-y-3">
            <h3 className="font-display font-semibold text-base">08. Company Ranking</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2 pr-3 font-medium">Rank</th>
                    <th className="py-2 pr-3 font-medium">Company</th>
                    <th className="py-2 pr-3 font-medium text-right">Overall Score</th>
                    <th className="py-2 pr-3 font-medium">Fit Label</th>
                    <th className="py-2 pr-3 font-medium text-right">Completeness</th>
                    <th className="py-2 font-medium">Confidence</th>
                  </tr>
                </thead>
                <tbody>
                  {activeReport.sections.companyRankingTable.map((row) => (
                    <tr key={row.name} className="border-b border-slate-100 dark:border-slate-800/60">
                      <td className="py-2 pr-3 font-mono tabular-nums">#{row.rank}</td>
                      <td className="py-2 pr-3 font-medium">{row.name}</td>
                      <td className="py-2 pr-3 text-right font-mono tabular-nums font-semibold">
                        {row.overallScore.toFixed(2)}
                      </td>
                      <td className="py-2 pr-3">{row.fitLabel}</td>
                      <td className="py-2 pr-3 text-right font-mono tabular-nums">
                        {row.dataCompleteness}%
                      </td>
                      <td className="py-2">{row.confidence}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-2">
            <h3 className="font-display font-semibold text-base">09. Top Two Comparison</h3>
            <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
              {activeReport.sections.topTwoComparisonSummary}
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="font-display font-semibold text-base">10. Risk Assessment</h3>
            <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
              {activeReport.sections.riskAssessmentSummary}
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="font-display font-semibold text-base">11. Sensitivity Analysis</h3>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {activeReport.sections.sensitivityAnalysisSummary}
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="font-display font-semibold text-base">
              12. Evidence and Source References
            </h3>
            <ul className="space-y-2 text-xs">
              {activeReport.sections.evidenceAndSources.map((src, idx) => (
                <li key={`${src.url}-${idx}`} className="text-slate-600 dark:text-slate-300">
                  <span className="font-semibold">{src.companyName}:</span>{' '}
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 dark:text-cyan-400 hover:underline inline-flex items-center gap-1"
                  >
                    {src.title}
                    <ExternalLink className="w-3 h-3" />
                  </a>{' '}
                  ({src.publisher}) — {src.claimSupported}
                </li>
              ))}
            </ul>
          </section>

          <section className="space-y-2">
            <h3 className="font-display font-semibold text-base">13. Limitations</h3>
            <ul className="list-disc pl-5 space-y-1 text-xs text-slate-600 dark:text-slate-400">
              {activeReport.sections.limitationsAndDisclaimers.map((lim) => (
                <li key={lim}>{lim}</li>
              ))}
            </ul>
          </section>

          <section className="space-y-2 pt-4 border-t border-slate-200 dark:border-slate-800">
            <h3 className="font-display font-semibold text-base">14. Final Research Summary</h3>
            <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
              {activeReport.sections.finalResearchSummary}
            </p>
          </section>
        </article>
      )}
    </div>
  );
};
