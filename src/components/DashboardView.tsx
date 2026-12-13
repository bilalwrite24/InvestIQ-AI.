import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, BookOpen, Compass, FolderPlus, Layers } from 'lucide-react';
import type { RankedCompany, ResearchProject, ResearchReportDocument } from '../lib/types';
import type { NavSectionId } from './LayoutShell';

interface DashboardViewProps {
  projects: ResearchProject[];
  activeProject: ResearchProject | null;
  rankedCompanies: RankedCompany[];
  reports: ResearchReportDocument[];
  onNavigate: (section: NavSectionId) => void;
  onSelectProject: (projectId: string) => void;
  onSelectCompany: (companyId: string) => void;
  onLoadDemo: () => void;
}

const CHART_COLORS = ['#3B82F6', '#06B6D4', '#10B981', '#F59E0B', '#6366F1'];

export const DashboardView: React.FC<DashboardViewProps> = ({
  projects,
  activeProject,
  rankedCompanies,
  reports,
  onNavigate,
  onSelectProject,
  onSelectCompany,
  onLoadDemo,
}) => {
  if (projects.length === 0) {
    return (
      <div className="space-y-8">
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-8 lg:p-12">
          <div className="max-w-2xl space-y-5">
            <div className="text-xs font-medium text-blue-600 dark:text-cyan-400">
              InvestIQ AI · Private Company Intelligence
            </div>
            <h1 className="text-3xl lg:text-4xl font-bold font-display tracking-tight text-slate-900 dark:text-white">
              Research Smarter. Evaluate Better.
            </h1>
            <p className="text-slate-600 dark:text-slate-300 text-base leading-relaxed">
              Your research workspace is currently empty. Launch a search-grounded private company discovery mandate or explore our pre-loaded Demonstration Mode to inspect the seven-criterion mathematical scoring model, top-two comparison, and 14-section institutional report workflow.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('new-research')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors whitespace-nowrap"
              >
                <FolderPlus className="w-4 h-4" />
                Start New Research
              </button>
              <button
                type="button"
                onClick={onLoadDemo}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:border-blue-500 text-slate-900 dark:text-slate-100 text-sm font-medium transition-colors whitespace-nowrap"
              >
                <Layers className="w-4 h-4" />
                Load Demonstration Workspace
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-2">
            <h2 className="font-display font-semibold text-base">Evidence-First Discovery</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Discovers up to 20 private companies using live web grounding while separating verified facts from reported claims and marking undisclosed financials honestly.
            </p>
          </div>
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-2">
            <h2 className="font-display font-semibold text-base">Weighted MCDM Scoring</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Deterministic 0–100 scoring across seven normalized criteria with transparent missing-data baselines and interactive what-if sensitivity analysis.
            </p>
          </div>
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-2">
            <h2 className="font-display font-semibold text-base">Decision-Support Reports</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Generates 14-section research dossiers with traceable URLs, risk breakdowns, and JSON or printable PDF exports.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const totalProjects = projects.length;
  const totalDiscovered = projects.reduce((sum, p) => sum + (p.companyCount || 0), 0);
  const evaluatedCount = rankedCompanies.length;
  const avgScore =
    evaluatedCount > 0
      ? (
          rankedCompanies.reduce((sum, r) => sum + r.score.overallScore, 0) / evaluatedCount
        ).toFixed(1)
      : '0.0';
  const reportsCount = reports.length;

  const scoreChartData = rankedCompanies.slice(0, 8).map((r) => ({
    name: r.company.companyName.length > 14 ? `${r.company.companyName.slice(0, 12)}…` : r.company.companyName,
    score: r.score.overallScore,
    completeness: r.score.dataCompleteness,
  }));

  const industryMap = new Map<string, number>();
  rankedCompanies.forEach((r) => {
    const key = r.company.industry || 'Other';
    industryMap.set(key, (industryMap.get(key) || 0) + 1);
  });
  const industryData = Array.from(industryMap.entries()).map(([name, value]) => ({
    name,
    value,
  }));

  const riskCounts = { Low: 0, Moderate: 0, Elevated: 0, High: 0, Unknown: 0 };
  rankedCompanies.forEach((r) => {
    (r.company.profileData.riskDimensions || []).forEach((d) => {
      riskCounts[d.severity] = (riskCounts[d.severity] || 0) + 1;
    });
  });
  const riskData = Object.entries(riskCounts)
    .filter(([, count]) => count > 0)
    .map(([severity, count]) => ({ severity, count }));

  const activityMap = new Map<string, number>();
  projects.forEach((p) => {
    const day = (p.createdAt || '').slice(0, 10) || 'Recent';
    activityMap.set(day, (activityMap.get(day) || 0) + (p.companyCount || 1));
  });
  const activityData = Array.from(activityMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, entities]) => ({ date, entities }));

  return (
    <div className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold font-display tracking-tight">
            Investment Research Overview
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {activeProject
              ? `Active Dossier: ${activeProject.title} · ${activeProject.country}`
              : 'Select a project or launch a new discovery mandate.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('new-research')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
        >
          <FolderPlus className="w-4 h-4" />
          Quick Start Research
        </button>
      </div>

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Research Projects', value: String(totalProjects) },
          { label: 'Companies Discovered', value: String(totalDiscovered) },
          { label: 'Active Evaluated', value: String(evaluatedCount) },
          { label: 'Average Research Score', value: `${avgScore}/100` },
          { label: 'Reports Generated', value: String(reportsCount) },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-1.5"
          >
            <div className="text-xs text-slate-500 dark:text-slate-400">{kpi.label}</div>
            <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-white">
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {/* 4 Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Company Scores Overview */}
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-base">Company Scores Overview</h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">0–100 Scale</span>
          </div>
          <div className="h-64 w-full" data-testid="chart-company-scores">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={scoreChartData} margin={{ top: 8, right: 12, left: -16, bottom: 8 }}>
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
                <Bar dataKey="score" name="Overall Score" fill="#3B82F6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Industry Distribution */}
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-base">Industry Distribution</h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {industryData.length} sector(s)
            </span>
          </div>
          <div className="h-64 w-full flex items-center" data-testid="chart-industry-distribution">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={industryData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="45%"
                  innerRadius={48}
                  outerRadius={80}
                  paddingAngle={3}
                >
                  {industryData.map((entry, idx) => (
                    <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#1E293B',
                    borderRadius: '8px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-slate-600 dark:text-slate-300 pt-1">
            {industryData.map((entry, idx) => (
              <div key={entry.name} className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                  aria-hidden="true"
                />
                <span>{entry.name} ({entry.value})</span>
              </div>
            ))}
          </div>
        </section>

        {/* Risk Distribution */}
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-base">Risk Severity Distribution</h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">Across 6 Dimensions</span>
          </div>
          <div className="h-64 w-full" data-testid="chart-risk-distribution">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={riskData} margin={{ top: 8, right: 12, left: -16, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                <XAxis dataKey="severity" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#1E293B',
                    borderRadius: '8px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="Risk Findings" fill="#06B6D4" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Research Activity Over Time */}
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-base">Research Activity Over Time</h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">Entities Evaluated</span>
          </div>
          <div className="h-64 w-full" data-testid="chart-research-activity">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={activityData} margin={{ top: 8, right: 20, left: -16, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                <XAxis
                  dataKey="date"
                  padding={{ left: 24, right: 24 }}
                  tick={{ fontSize: 11, fill: '#94A3B8' }}
                />
                <YAxis allowDecimals={false} domain={[0, 'dataMax + 2']} tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#1E293B',
                    borderRadius: '8px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="entities"
                  name="Companies Researched"
                  stroke="#3B82F6"
                  fill="#3B82F6"
                  fillOpacity={0.2}
                  dot={{ r: 5, fill: '#3B82F6' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Top-Ranked Companies & Recent Projects */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-base">Top-Ranked Researched Companies</h2>
            <button
              type="button"
              onClick={() => onNavigate('discover')}
              className="text-xs font-medium text-blue-600 dark:text-cyan-400 hover:underline inline-flex items-center gap-1"
            >
              View full ranking
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-3 font-medium">Rank</th>
                  <th className="py-2.5 pr-3 font-medium">Company</th>
                  <th className="py-2.5 pr-3 font-medium">Stage</th>
                  <th className="py-2.5 pr-3 font-medium text-right">Score</th>
                  <th className="py-2.5 font-medium text-right">Completeness</th>
                </tr>
              </thead>
              <tbody>
                {rankedCompanies.slice(0, 5).map((item) => (
                  <tr
                    key={item.company.companyId}
                    className="border-b border-slate-100 dark:border-slate-800/60 last:border-0 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <td className="py-3 pr-3 font-mono tabular-nums font-semibold">
                      #{item.rank}
                    </td>
                    <td className="py-3 pr-3">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectCompany(item.company.companyId);
                          onNavigate('profiles');
                        }}
                        className="font-medium text-slate-900 dark:text-white hover:text-blue-500 text-left"
                      >
                        {item.company.companyName}
                      </button>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {item.company.industry} · {item.company.country}
                      </div>
                    </td>
                    <td className="py-3 pr-3 text-xs text-slate-600 dark:text-slate-300">
                      {item.company.profileData.stage}
                    </td>
                    <td className="py-3 pr-3 text-right font-mono tabular-nums font-semibold text-blue-600 dark:text-cyan-400">
                      {item.score.overallScore.toFixed(1)}
                    </td>
                    <td className="py-3 text-right font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300">
                      {item.score.dataCompleteness}% · {item.score.confidence}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Recent Research Projects & Methodology Snapshot */}
        <div className="space-y-6">
          <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-base">Recent Research Projects</h2>
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="text-xs text-blue-600 dark:text-cyan-400 hover:underline"
              >
                All history
              </button>
            </div>
            <ul className="space-y-2.5">
              {projects.slice(0, 4).map((p) => (
                <li key={p.projectId}>
                  <button
                    type="button"
                    onClick={() => onSelectProject(p.projectId)}
                    className={`w-full text-left p-3 rounded-lg border transition-colors ${
                      activeProject?.projectId === p.projectId
                        ? 'border-blue-500 bg-blue-500/10'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                      {p.title}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono tabular-nums">
                      {p.companyCount} companies · Avg {p.averageScore.toFixed(1)} · {p.status}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-cyan-500" />
              <h2 className="font-display font-semibold text-base">Methodology Overview</h2>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Every candidate is scored via Weighted Multi-Criteria Decision-Making across seven normalized criteria (Market 20%, Product 15%, Traction 15%, Transparency 15%, Team 10%, Scalability 10%, Risk Profile 15%). Missing financial figures receive a neutral 50/100 baseline and reduce confidence.
            </p>
            <div className="flex items-center gap-4 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('methodology')}
                className="text-xs font-medium text-blue-600 dark:text-cyan-400 hover:underline inline-flex items-center gap-1"
              >
                Inspect formula
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('comparison')}
                className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:underline inline-flex items-center gap-1"
              >
                <Compass className="w-3.5 h-3.5" />
                Top 2 comparison
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
