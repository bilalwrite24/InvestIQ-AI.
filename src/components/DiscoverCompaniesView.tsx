import React, { useMemo, useState } from 'react';
import { ArrowUpDown, ExternalLink, GitCompare, Search } from 'lucide-react';
import type { RankedCompany } from '../lib/types';

interface DiscoverCompaniesViewProps {
  rankedCompanies: RankedCompany[];
  globalSearch: string;
  onSelectCompany: (companyId: string) => void;
  onOpenComparison: () => void;
  onStartNewResearch: () => void;
}

export const DiscoverCompaniesView: React.FC<DiscoverCompaniesViewProps> = ({
  rankedCompanies,
  globalSearch,
  onSelectCompany,
  onOpenComparison,
  onStartNewResearch,
}) => {
  const [localSearch, setLocalSearch] = useState('');
  const [countryFilter, setCountryFilter] = useState('All');
  const [industryFilter, setIndustryFilter] = useState('All');
  const [stageFilter, setStageFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'score' | 'completeness' | 'name'>('score');

  const combinedSearch = (localSearch || globalSearch).trim().toLowerCase();

  const countries = useMemo(
    () => ['All', ...Array.from(new Set(rankedCompanies.map((r) => r.company.country)))],
    [rankedCompanies]
  );
  const industries = useMemo(
    () => ['All', ...Array.from(new Set(rankedCompanies.map((r) => r.company.industry)))],
    [rankedCompanies]
  );
  const stages = useMemo(
    () => [
      'All',
      ...Array.from(new Set(rankedCompanies.map((r) => String(r.company.profileData.stage)))),
    ],
    [rankedCompanies]
  );

  const filtered = useMemo(() => {
    const list = rankedCompanies.filter((r) => {
      if (countryFilter !== 'All' && r.company.country !== countryFilter) return false;
      if (industryFilter !== 'All' && r.company.industry !== industryFilter) return false;
      if (stageFilter !== 'All' && String(r.company.profileData.stage) !== stageFilter) return false;
      if (combinedSearch) {
        const hay = `${r.company.companyName} ${r.company.industry} ${r.company.country} ${r.company.profileData.subIndustry}`.toLowerCase();
        if (!hay.includes(combinedSearch)) return false;
      }
      return true;
    });

    if (sortBy === 'completeness') {
      return [...list].sort((a, b) => b.score.dataCompleteness - a.score.dataCompleteness);
    }
    if (sortBy === 'name') {
      return [...list].sort((a, b) => a.company.companyName.localeCompare(b.company.companyName));
    }
    return list;
  }, [rankedCompanies, countryFilter, industryFilter, stageFilter, combinedSearch, sortBy]);

  if (rankedCompanies.length === 0) {
    return (
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-4">
        <h1 className="text-xl font-bold font-display">No Companies Discovered Yet</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
          Launch a private company discovery mandate to rank up to 20 qualifying businesses with traceable sources and mathematical scoring.
        </p>
        <button
          type="button"
          onClick={onStartNewResearch}
          className="px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium"
        >
          Start New Research
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold font-display tracking-tight">
            Discovered Private Companies &amp; Ranking
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Showing {filtered.length} of {rankedCompanies.length} evaluated private entities. Top two candidates are highlighted for side-by-side comparison.
          </p>
        </div>

        {rankedCompanies.length >= 2 && (
          <button
            type="button"
            onClick={onOpenComparison}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium whitespace-nowrap"
          >
            <GitCompare className="w-4 h-4" />
            Compare Top Two
          </button>
        )}
      </div>

      {/* Filters Bar */}
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <label htmlFor="discover-search" className="sr-only">Filter companies by name</label>
          <input
            id="discover-search"
            type="search"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Filter by company name or sub-industry..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
          />
        </div>

        <select
          aria-label="Filter by country"
          value={countryFilter}
          onChange={(e) => setCountryFilter(e.target.value)}
          className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
        >
          {countries.map((c) => (
            <option key={c} value={c}>Country: {c}</option>
          ))}
        </select>

        <select
          aria-label="Filter by industry"
          value={industryFilter}
          onChange={(e) => setIndustryFilter(e.target.value)}
          className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
        >
          {industries.map((i) => (
            <option key={i} value={i}>Industry: {i}</option>
          ))}
        </select>

        <div className="flex gap-2">
          <select
            aria-label="Filter by stage"
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
          >
            {stages.map((s) => (
              <option key={s} value={s}>Stage: {s}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() =>
              setSortBy((prev) =>
                prev === 'score' ? 'completeness' : prev === 'completeness' ? 'name' : 'score'
              )
            }
            aria-label={`Sort companies (currently ${sortBy})`}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap"
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            {sortBy === 'score' ? 'Score' : sortBy === 'completeness' ? 'Evidence' : 'Name'}
          </button>
        </div>
      </div>

      {/* Ranking Table */}
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/50">
                <th className="py-3 px-4 font-medium">Rank</th>
                <th className="py-3 px-4 font-medium">Company</th>
                <th className="py-3 px-4 font-medium">Country · Industry</th>
                <th className="py-3 px-4 font-medium">Stage</th>
                <th className="py-3 px-4 font-medium text-right">Overall Score</th>
                <th className="py-3 px-4 font-medium text-right">Completeness</th>
                <th className="py-3 px-4 font-medium">Confidence</th>
                <th className="py-3 px-4 font-medium">Main Strengths &amp; Risks</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => {
                const isTopTwo = item.rank <= 2;
                return (
                  <tr
                    key={item.company.companyId}
                    className={`border-b border-slate-100 dark:border-slate-800/70 last:border-0 transition-colors ${
                      isTopTwo
                        ? 'bg-blue-500/[0.04] dark:bg-blue-500/[0.08] hover:bg-blue-500/[0.08]'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="py-3.5 px-4 align-top">
                      <div className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                        #{item.rank}
                      </div>
                      {isTopTwo && (
                        <div className="text-[11px] font-medium text-blue-600 dark:text-cyan-400 mt-0.5">
                          Top 2 Candidate
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 align-top min-w-[180px]">
                      <button
                        type="button"
                        onClick={() => onSelectCompany(item.company.companyId)}
                        className="font-semibold text-slate-900 dark:text-white hover:text-blue-500 text-left"
                      >
                        {item.company.companyName}
                      </button>
                      <div className="mt-1">
                        {item.company.website && item.company.website !== 'Not publicly disclosed' ? (
                          <a
                            href={item.company.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-blue-600 dark:text-cyan-400 hover:underline"
                          >
                            <span className="truncate max-w-[180px]">{item.company.website.replace(/^https?:\/\//, '')}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        ) : (
                          <span className="text-xs text-slate-400">Website not publicly disclosed</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 align-top text-xs">
                      <div className="text-slate-900 dark:text-slate-100 font-medium">
                        {item.company.country}
                      </div>
                      <div className="text-slate-500 dark:text-slate-400 mt-0.5">
                        {item.company.industry}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 align-top text-xs text-slate-700 dark:text-slate-300">
                      {item.company.profileData.stage}
                    </td>
                    <td className="py-3.5 px-4 align-top text-right">
                      <div className="font-mono tabular-nums font-bold text-base text-blue-600 dark:text-cyan-400">
                        {item.score.overallScore.toFixed(1)}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {item.score.fitLabel}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 align-top text-right font-mono tabular-nums text-xs">
                      {item.score.dataCompleteness}%
                    </td>
                    <td className="py-3.5 px-4 align-top text-xs">
                      <span
                        className={`font-medium ${
                          item.score.confidence === 'High'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : item.score.confidence === 'Medium'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {item.score.confidence} Confidence
                      </span>
                    </td>
                    <td className="py-3.5 px-4 align-top text-xs max-w-xs space-y-1">
                      <div className="text-slate-700 dark:text-slate-200">
                        <span className="font-medium text-emerald-600 dark:text-emerald-400">Strength: </span>
                        {item.company.profileData.keyStrengths[0] || 'Not publicly disclosed'}
                      </div>
                      <div className="text-slate-600 dark:text-slate-400">
                        <span className="font-medium text-amber-600 dark:text-amber-400">Risk: </span>
                        {item.company.profileData.majorUncertainties[0] ||
                          item.company.profileData.keyWeaknesses[0] ||
                          'Private disclosure uncertainty'}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
