import React from 'react';
import { FolderOpen, Trash2 } from 'lucide-react';
import type { ResearchProject, ResearchReportDocument } from '../lib/types';

interface ResearchHistoryViewProps {
  projects: ResearchProject[];
  reports: ResearchReportDocument[];
  activeProjectId: string | null;
  onSelectProject: (projectId: string) => void;
  onDeleteProject: (projectId: string) => void;
  onSelectReport: (reportId: string) => void;
  onDeleteReport: (reportId: string) => void;
}

export const ResearchHistoryView: React.FC<ResearchHistoryViewProps> = ({
  projects,
  reports,
  activeProjectId,
  onSelectProject,
  onDeleteProject,
  onSelectReport,
  onDeleteReport,
}) => {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold font-display tracking-tight">
          Research History &amp; Saved Dossiers
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Revisit saved private company discovery projects and generated institutional reports.
        </p>
      </div>

      {/* Saved Projects */}
      <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <h2 className="font-display font-semibold text-base">Saved Research Projects</h2>
        {projects.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No saved research projects yet. Start a new research mandate or sign in to sync your saved Firestore history.
          </p>
        ) : (
          <div className="space-y-3">
            {projects.map((p) => (
              <div
                key={p.projectId}
                className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-4 ${
                  activeProjectId === p.projectId
                    ? 'border-blue-500 bg-blue-500/5'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                    {p.title}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {p.industry} · {p.country} · {p.companyCount} companies · Avg{' '}
                    {p.averageScore.toFixed(1)} · {p.createdAt.slice(0, 10)}
                    {p.isDemo ? ' · Demonstration' : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSelectProject(p.projectId)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    Open Workspace
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteProject(p.projectId)}
                    aria-label={`Delete project ${p.title}`}
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-red-500 hover:border-red-500"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Saved Reports */}
      <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <h2 className="font-display font-semibold text-base">Generated Research Reports</h2>
        {reports.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No generated reports yet. Open Research Reports to compile an institutional report for your active project.
          </p>
        ) : (
          <div className="space-y-3">
            {reports.map((r) => (
              <div
                key={r.reportId}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                    {r.title}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                    Generated {r.generatedAt.slice(0, 10)} · ID {r.reportId}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSelectReport(r.reportId)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-xs font-medium"
                  >
                    View Report
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteReport(r.reportId)}
                    aria-label={`Delete report ${r.title}`}
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-red-500 hover:border-red-500"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
