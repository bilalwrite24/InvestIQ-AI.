import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RotateCcw, Save } from 'lucide-react';
import { runSensitivityAnalysis, SENSITIVITY_SCENARIOS } from '../lib/comparison';
import { CRITERION_META, DEFAULT_WEIGHTS, normalizeWeights } from '../lib/scoring';
import type { CompanyRecord, CriterionKey, ScoringWeights } from '../lib/types';

interface SensitivityAnalysisViewProps {
  companies: CompanyRecord[];
  baselineWeights: ScoringWeights;
  onApplyProjectWeights: (weights: ScoringWeights) => Promise<void>;
}

export const SensitivityAnalysisView: React.FC<SensitivityAnalysisViewProps> = ({
  companies,
  baselineWeights,
  onApplyProjectWeights,
}) => {
  const [draftWeights, setDraftWeights] = useState<ScoringWeights>(baselineWeights);
  const [saving, setSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const normalizedDraft = useMemo(() => normalizeWeights(draftWeights), [draftWeights]);
  const analysis = useMemo(
    () => runSensitivityAnalysis(companies, baselineWeights, normalizedDraft),
    [companies, baselineWeights, normalizedDraft]
  );

  if (companies.length === 0) {
    return (
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-3">
        <h1 className="text-xl font-bold font-display">Sensitivity &amp; What-If Analysis</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Load a research project or Demonstration Mode to test how criterion weights shift company rankings.
        </p>
      </div>
    );
  }

  const handleSliderChange = (key: CriterionKey, percentValue: number) => {
    setSavedMessage(null);
    const updated = { ...draftWeights, [key]: Math.max(0, percentValue / 100) };
    setDraftWeights(normalizeWeights(updated));
  };

  const handleApplyScenario = (weights: ScoringWeights) => {
    setSavedMessage(null);
    setDraftWeights(normalizeWeights(weights));
  };

  const handleSaveWeights = async () => {
    setSaving(true);
    setSavedMessage(null);
    try {
      await onApplyProjectWeights(normalizedDraft);
      setSavedMessage('Project scoring weights updated and rankings recalculated.');
    } finally {
      setSaving(false);
    }
  };

  const chartData = analysis.rows.slice(0, 8).map((r) => ({
    name: r.companyName.length > 14 ? `${r.companyName.slice(0, 12)}…` : r.companyName,
    Baseline: r.baselineScore,
    Adjusted: r.adjustedScore,
  }));

  const weightSumPercent = (
    Object.values(normalizedDraft).reduce((a, b) => a + b, 0) * 100
  ).toFixed(1);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold font-display tracking-tight">
            Sensitivity &amp; What-If Analysis
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Adjust criterion weights to observe ranking stability. Results reflect your selected criteria and weights.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleApplyScenario(DEFAULT_WEIGHTS)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-xs font-medium hover:border-blue-500"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset to Baseline
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSaveWeights}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Applying...' : 'Apply Weights to Project'}
          </button>
        </div>
      </div>

      {savedMessage && (
        <div className="p-3 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-xs text-emerald-700 dark:text-emerald-300">
          {savedMessage}
        </div>
      )}

      {/* Scenario Presets */}
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-semibold text-sm">Scenario Presets</h2>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            Normalized Sum: {weightSumPercent}%
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {SENSITIVITY_SCENARIOS.map((sc) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => handleApplyScenario(sc.weights)}
              className="text-left p-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-blue-500 transition-colors space-y-1"
            >
              <div className="text-xs font-semibold text-slate-900 dark:text-white">{sc.label}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                {sc.description}
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Sliders */}
        <section className="lg:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="font-display font-semibold text-base">Criterion Weight Controls</h2>
          <div className="space-y-4">
            {CRITERION_META.map((meta) => {
              const pct = Math.round(normalizedDraft[meta.key] * 1000) / 10;
              return (
                <div key={meta.key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor={`slider-${meta.key}`} className="font-medium">
                      {meta.shortLabel}
                    </label>
                    <span className="font-mono tabular-nums font-semibold text-blue-600 dark:text-cyan-400">
                      {pct.toFixed(1)}%
                    </span>
                  </div>
                  <input
                    id={`slider-${meta.key}`}
                    type="range"
                    min={0}
                    max={60}
                    step={1}
                    value={Math.round(pct)}
                    onChange={(e) => handleSliderChange(meta.key, Number(e.target.value))}
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                </div>
              );
            })}
          </div>
        </section>

        {/* Chart & Stability Summary */}
        <section className="lg:col-span-7 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display font-semibold text-base">
              Before-and-After Score Comparison
            </h2>
            <div className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
              Rank Stability: {analysis.rankStabilityPercent}% ·{' '}
              {analysis.topLeaderFlipped ? 'Leader Flipped' : 'Leader Unchanged'}
            </div>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/70 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
            {analysis.interpretation}
          </p>

          <div className="h-64 w-full" data-testid="chart-sensitivity-comparison">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: -16, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94A3B8' }} />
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
                <Bar dataKey="Baseline" fill="#64748B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Adjusted" fill="#3B82F6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Before-and-After Ranking Table */}
      <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-display font-semibold text-base">Ranking Shift Matrix</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <th className="py-2.5 px-4 font-medium">Company</th>
                <th className="py-2.5 px-4 font-medium text-right">Baseline Rank</th>
                <th className="py-2.5 px-4 font-medium text-right">Adjusted Rank</th>
                <th className="py-2.5 px-4 font-medium text-right">Rank Change</th>
                <th className="py-2.5 px-4 font-medium text-right">Baseline Score</th>
                <th className="py-2.5 px-4 font-medium text-right">Adjusted Score</th>
                <th className="py-2.5 px-4 font-medium text-right">Score Delta</th>
              </tr>
            </thead>
            <tbody>
              {analysis.rows.map((row) => (
                <tr
                  key={row.companyId}
                  className="border-b border-slate-100 dark:border-slate-800/60 last:border-0"
                >
                  <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">
                    {row.companyName}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">#{row.baselineRank}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">
                    #{row.adjustedRank}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">
                    <span
                      className={
                        row.rankDelta > 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : row.rankDelta < 0
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-slate-500'
                      }
                    >
                      {row.rankDelta > 0
                        ? `Up +${row.rankDelta}`
                        : row.rankDelta < 0
                          ? `Down ${row.rankDelta}`
                          : 'No change'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">
                    {row.baselineScore.toFixed(2)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-blue-600 dark:text-cyan-400">
                    {row.adjustedScore.toFixed(2)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">
                    {row.scoreDelta >= 0 ? `+${row.scoreDelta.toFixed(2)}` : row.scoreDelta.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
