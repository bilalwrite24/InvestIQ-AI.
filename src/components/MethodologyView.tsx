import React from 'react';
import { CRITERION_META } from '../lib/scoring';

export const MethodologyView: React.FC = () => {
  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold font-display tracking-tight">
          Quantitative Methodology &amp; Impact Framework
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Explainable Weighted Multi-Criteria Decision-Making (MCDM) for private company evaluation.
        </p>
      </div>

      {/* Mathematical Formula */}
      <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <h2 className="font-display font-semibold text-base">
          1. Weighted Multi-Criteria Decision Model
        </h2>
        <div className="p-4 rounded-lg bg-slate-950 text-cyan-300 font-mono text-xs sm:text-sm overflow-x-auto">
          Company Score = (0.20 × Market) + (0.15 × Product) + (0.15 × Traction) + (0.15 × Financial Transparency) + (0.10 × Team) + (0.10 × Scalability) + (0.15 × Risk Profile)
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          All criterion scores are clamped and normalized onto a deterministic 0–100 scale, and weights are strictly normalized to sum to 1.00 (100%). The Risk Profile criterion is scored inversely so that lower operational, regulatory, and market risk produces a higher score.
        </p>

        <div className="overflow-x-auto pt-2">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <th className="py-2 pr-3 font-medium">Criterion</th>
                <th className="py-2 pr-3 font-medium text-right">Baseline Weight</th>
                <th className="py-2 font-medium">Evaluation Focus</th>
              </tr>
            </thead>
            <tbody>
              {CRITERION_META.map((c) => (
                <tr key={c.key} className="border-b border-slate-100 dark:border-slate-800/60 last:border-0">
                  <td className="py-2.5 pr-3 font-medium">{c.label}</td>
                  <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                    {(c.defaultWeight * 100).toFixed(0)}%
                  </td>
                  <td className="py-2.5 text-slate-600 dark:text-slate-400">{c.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Missing Data & Scoring Labels */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
          <h2 className="font-display font-semibold text-base">
            2. Missing Data &amp; Confidence Rules
          </h2>
          <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed list-disc pl-4">
            <li>Private financials are never fabricated. Missing items are marked &ldquo;Not publicly disclosed&rdquo;.</li>
            <li>Unavailable criteria receive a neutral baseline of 50/100 rather than 0/100 so lack of disclosure is not mistaken for poor operational performance.</li>
            <li>Data Completeness % and Confidence (High, Medium, Low) are computed and displayed separately from the Overall Score.</li>
          </ul>
        </section>

        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
          <h2 className="font-display font-semibold text-base">
            3. Suitability Score Interpretation
          </h2>
          <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
            <li><span className="font-mono font-semibold text-emerald-500">80–100:</span> Strong research fit</li>
            <li><span className="font-mono font-semibold text-blue-500">65–79:</span> Promising research fit</li>
            <li><span className="font-mono font-semibold text-amber-500">50–64:</span> Moderate research fit</li>
            <li><span className="font-mono font-semibold text-red-500">&lt; 50:</span> Weak research fit</li>
          </ul>
          <p className="text-[11px] text-slate-500 pt-1">
            Labels reflect alignment under selected criteria and weights, not guaranteed investment returns. InvestIQ AI is a decision-support tool, not a financial advisor.
          </p>
        </section>
      </div>

      {/* SDG Alignment & Team */}
      <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <h2 className="font-display font-semibold text-base">
          4. Sustainable Development Goals &amp; Project Team
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-600 dark:text-slate-300">
          <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1">
            <div className="font-semibold text-slate-900 dark:text-white">
              Potential Impact — SDG 8: Decent Work &amp; Economic Growth
            </div>
            <p className="leading-relaxed">
              Designed to lower due-diligence friction for investors evaluating emerging private enterprises and SMEs across developing and developed markets.
            </p>
          </div>
          <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1">
            <div className="font-semibold text-slate-900 dark:text-white">
              Potential Impact — SDG 9: Industry, Innovation &amp; Infrastructure
            </div>
            <p className="leading-relaxed">
              Designed to improve capital visibility for verifiable technology, AI, healthcare, and software infrastructure builders through transparent evidence analysis.
            </p>
          </div>
        </div>
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
          Developed by <span className="font-semibold text-slate-900 dark:text-white">Bilal Iqbal</span> (Team Leader),{' '}
          <span className="font-semibold text-slate-900 dark:text-white">Intezar Mehdi</span>, and{' '}
          <span className="font-semibold text-slate-900 dark:text-white">Muhammad Saqlain</span>.
        </div>
      </section>
    </div>
  );
};
