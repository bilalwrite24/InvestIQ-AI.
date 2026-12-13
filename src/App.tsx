import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { CompanyComparisonView } from './components/CompanyComparisonView';
import { CompanyProfileView } from './components/CompanyProfileView';
import { DashboardView } from './components/DashboardView';
import { DiscoverCompaniesView } from './components/DiscoverCompaniesView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LayoutShell, type NavSectionId, type NotificationItem } from './components/LayoutShell';
import { MethodologyView } from './components/MethodologyView';
import { NewResearchView } from './components/NewResearchView';
import { ResearchAssistantDrawer } from './components/ResearchAssistantDrawer';
import { ResearchHistoryView } from './components/ResearchHistoryView';
import { ResearchReportsView } from './components/ResearchReportsView';
import { SensitivityAnalysisView } from './components/SensitivityAnalysisView';
import { SettingsView } from './components/SettingsView';
import { compareTopTwo } from './lib/comparison';
import { DEMO_COMPANIES, DEMO_PROJECT } from './lib/demoData';
import { auth, isFirebaseReady } from './lib/firebase';
import {
  deleteProjectFromFirestore,
  deleteReportFromFirestore,
  fetchUserWorkspaceFromFirestore,
  saveReportInFirestore,
  saveResearchProjectBundle,
  updateProjectWeightsInFirestore,
} from './lib/firestoreStore';
import { DEFAULT_WEIGHTS, rankCompanies } from './lib/scoring';
import type {
  CompanyRecord,
  InvestmentPreferences,
  ResearchProject,
  ResearchReportDocument,
  ScoringWeights,
} from './lib/types';

function WorkspaceApp() {
  const [activeSection, setActiveSection] = useState<NavSectionId>('dashboard');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [searchQuery, setSearchQuery] = useState('');
  const [assistantOpen, setAssistantOpen] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!isFirebaseReady);

  const [projects, setProjects] = useState<ResearchProject[]>([]);
  const [companiesByProject, setCompaniesByProject] = useState<Record<string, CompanyRecord[]>>({});
  const [reports, setReports] = useState<ResearchReportDocument[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string | null>(null);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);

  const [geminiConfigured, setGeminiConfigured] = useState(false);
  const [geminiModel, setGeminiModel] = useState('gemini-4-hydrogen');
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const pushNotification = (title: string, detail: string) => {
    setNotifications((prev) => [
      {
        id: `n_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title,
        detail,
        time: new Date().toLocaleTimeString(),
      },
      ...prev.slice(0, 14),
    ]);
  };

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((data) => {
        setGeminiConfigured(Boolean(data?.geminiConfigured));
        if (data?.geminiModel) setGeminiModel(String(data.geminiModel));
      })
      .catch(() => setGeminiConfigured(false));
  }, []);

  useEffect(() => {
    if (!auth) {
      setAuthReady(true);
      return;
    }
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setUser(fbUser);
      setAuthReady(true);
      if (fbUser && fbUser.emailVerified) {
        try {
          const data = await fetchUserWorkspaceFromFirestore(fbUser.uid);
          if (data.projects.length > 0) {
            setProjects(data.projects);
            setCompaniesByProject(data.companiesByProject);
            setReports(data.reports);
            setActiveProjectId(data.projects[0].projectId);
          }
        } catch (err) {
          pushNotification(
            'Firestore Sync Warning',
            err instanceof Error ? err.message : 'Unable to load saved projects.'
          );
        }
      }
    });
    return unsub;
  }, []);

  const activeProject = useMemo(
    () => projects.find((p) => p.projectId === activeProjectId) || null,
    [projects, activeProjectId]
  );

  const activeCompanies = useMemo(
    () => (activeProject ? companiesByProject[activeProject.projectId] || [] : []),
    [activeProject, companiesByProject]
  );

  const rankedCompanies = useMemo(() => {
    if (!activeProject || activeCompanies.length === 0) return [];
    return rankCompanies(activeCompanies, activeProject.weights);
  }, [activeProject, activeCompanies]);

  const activeReport = useMemo(() => {
    if (selectedReportId) {
      const found = reports.find((r) => r.reportId === selectedReportId);
      if (found) return found;
    }
    if (activeProject) {
      return reports.find((r) => r.projectId === activeProject.projectId) || null;
    }
    return null;
  }, [reports, selectedReportId, activeProject]);

  const loadDemoWorkspace = () => {
    setProjects((prev) => {
      const exists = prev.some((p) => p.projectId === DEMO_PROJECT.projectId);
      return exists ? prev : [DEMO_PROJECT, ...prev];
    });
    setCompaniesByProject((prev) => ({
      ...prev,
      [DEMO_PROJECT.projectId]: DEMO_COMPANIES,
    }));
    setActiveProjectId(DEMO_PROJECT.projectId);
    setSelectedCompanyId(DEMO_COMPANIES[0].companyId);
    pushNotification(
      'Demonstration Workspace Loaded',
      'Loaded 5 sample private companies with verified citations and missing-data baseline handling.'
    );
    setActiveSection('dashboard');
  };

  const toggleDemoMode = (enabled: boolean) => {
    if (enabled) {
      loadDemoWorkspace();
    } else {
      setProjects((prev) => prev.filter((p) => !p.isDemo));
      if (activeProject?.isDemo) {
        setActiveProjectId(null);
      }
    }
  };

  const handleStartDiscovery = async (title: string, preferences: InvestmentPreferences) => {
    const idToken = user ? await user.getIdToken().catch(() => null) : null;
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (idToken) headers.Authorization = `Bearer ${idToken}`;

    const res = await fetch('/api/research/discover', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        title,
        investmentPreferences: preferences,
        weights: DEFAULT_WEIGHTS,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error || 'Live discovery request failed.');
    }

    const project: ResearchProject = data.project;
    const discoveredCompanies: CompanyRecord[] = (data.rankedCompanies || []).map(
      (r: { company: CompanyRecord }) => r.company
    );

    if (user && user.emailVerified) {
      await saveResearchProjectBundle({ project, companies: discoveredCompanies });
    }

    setProjects((prev) => [project, ...prev]);
    setCompaniesByProject((prev) => ({
      ...prev,
      [project.projectId]: discoveredCompanies,
    }));
    setActiveProjectId(project.projectId);
    if (discoveredCompanies[0]) {
      setSelectedCompanyId(discoveredCompanies[0].companyId);
    }
    pushNotification(
      'Discovery Completed',
      `Identified ${discoveredCompanies.length} private companies across ${data.groundingSourcesCount || 0} grounded web sources.`
    );
    setActiveSection('discover');
  };

  const handleApplyWeights = async (newWeights: ScoringWeights) => {
    if (!activeProject) return;
    const updatedRankings = rankCompanies(activeCompanies, newWeights);
    const avgScore =
      updatedRankings.length > 0
        ? Math.round(
            (updatedRankings.reduce((s, r) => s + r.score.overallScore, 0) /
              updatedRankings.length) *
              100
          ) / 100
        : 0;

    setProjects((prev) =>
      prev.map((p) =>
        p.projectId === activeProject.projectId
          ? { ...p, weights: newWeights, averageScore: avgScore }
          : p
      )
    );

    if (!activeProject.isDemo && user && user.emailVerified) {
      await updateProjectWeightsInFirestore({
        projectId: activeProject.projectId,
        weights: newWeights,
        averageScore: avgScore,
        companies: activeCompanies,
      });
    }

    pushNotification(
      'Scoring Weights Updated',
      `Recalculated rankings for ${activeProject.title}.`
    );
  };

  const handleRunDeepVerification = async (companyId: string) => {
    const company = activeCompanies.find((c) => c.companyId === companyId);
    if (!company) throw new Error('Company not found.');

    const idToken = user ? await user.getIdToken().catch(() => null) : null;
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (idToken) headers.Authorization = `Bearer ${idToken}`;

    const res = await fetch(`/api/company/${encodeURIComponent(companyId)}/research`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        companyName: company.companyName,
        country: company.country,
        industry: company.industry,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error || 'Verification failed.');
    return { briefing: data.briefing, sources: data.sources || [] };
  };

  const handleGenerateReport = async () => {
    if (!activeProject) throw new Error('No active project selected.');
    const res = await fetch('/api/reports/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        project: activeProject,
        companies: activeCompanies,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error || 'Failed to generate report.');

    const report: ResearchReportDocument = data.report;
    if (!activeProject.isDemo && user && user.emailVerified) {
      await saveReportInFirestore(report);
    }

    setReports((prev) => [report, ...prev]);
    setSelectedReportId(report.reportId);
    pushNotification('Research Report Compiled', report.title);
    return report;
  };

  const handleAskAssistant = async (question: string): Promise<string> => {
    if (geminiConfigured) {
      const idToken = user ? await user.getIdToken().catch(() => null) : null;
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (idToken) headers.Authorization = `Bearer ${idToken}`;

      const res = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          question,
          projectContext: {
            project: activeProject,
            rankedCompanies: rankedCompanies.map((r) => ({
              rank: r.rank,
              companyName: r.company.companyName,
              country: r.company.country,
              stage: r.company.profileData.stage,
              announcedFunding: r.company.profileData.announcedFunding,
              disclosedRevenue: r.company.profileData.disclosedRevenue,
              overallScore: r.score.overallScore,
              fitLabel: r.score.fitLabel,
              dataCompleteness: r.score.dataCompleteness,
              confidence: r.score.confidence,
              breakdown: r.score.breakdown,
              risks: r.company.profileData.riskDimensions,
              evidence: r.company.evidence,
            })),
          },
        }),
      });
      const data = await res.json();
      if (res.ok && data?.answer) return data.answer;
    }

    // Deterministic session-grounded fallback when GEMINI_API_KEY is not configured in Secrets
    if (!activeProject || rankedCompanies.length === 0) {
      return 'No active research project is loaded yet. Start a discovery run or load Demonstration Mode so I can answer questions using your project evidence and scores.';
    }

    const q = question.toLowerCase();
    const top1 = rankedCompanies[0];
    const comp = compareTopTwo(rankedCompanies);

    if (q.includes('compare') && comp) {
      return `Comparison Summary (Active Session Data):\n\n${comp.narrativeSummary}`;
    }
    if (q.includes('missing') || q.includes('unavailable')) {
      return rankedCompanies
        .slice(0, 5)
        .map((r) => {
          const missing = r.score.breakdown
            .filter((b) => b.usedNeutralBaseline)
            .map((b) => b.label);
          return `${r.company.companyName} (${r.score.dataCompleteness}% complete, ${r.score.confidence} confidence): ${
            missing.length > 0
              ? `Neutral baseline applied to ${missing.join(', ')}.`
              : 'All 7 criteria evaluated without baseline substitution; private P&L remains undisclosed.'
          }`;
        })
        .join('\n');
    }
    if (q.includes('weight') || q.includes('sensitivity')) {
      return `Active weights sum to 100%: Market ${(activeProject.weights.marketAttractiveness * 100).toFixed(0)}%, Product ${(activeProject.weights.productDifferentiation * 100).toFixed(0)}%, Traction ${(activeProject.weights.businessTraction * 100).toFixed(0)}%, Transparency ${(activeProject.weights.financialTransparency * 100).toFixed(0)}%, Team ${(activeProject.weights.teamLeadership * 100).toFixed(0)}%, Scalability ${(activeProject.weights.scalability * 100).toFixed(0)}%, Risk Profile ${(activeProject.weights.riskProfile * 100).toFixed(0)}%. Open Investment Analysis to adjust sliders and inspect exact rank shifts.`;
    }

    return `Verified Session Summary for ${top1.company.companyName} (#1 at ${top1.score.overallScore.toFixed(2)}/100, ${top1.score.fitLabel}):\n\n• Data Completeness: ${top1.score.dataCompleteness}% (${top1.score.confidence} Confidence)\n• Top Weighted Drivers: ${top1.score.breakdown
      .slice()
      .sort((a, b) => b.weightedContribution - a.weightedContribution)
      .slice(0, 3)
      .map((b) => `${b.label} (+${b.weightedContribution.toFixed(2)})`)
      .join(', ')}\n• Key Uncertainties: ${top1.company.profileData.majorUncertainties.join('; ')}\n\nNote: Configure GEMINI_API_KEY in Settings > Secrets for live open-ended Gemini Q&A.`;
  };

  const handleDeleteProject = async (projectId: string) => {
    const proj = projects.find((p) => p.projectId === projectId);
    const comps = companiesByProject[projectId] || [];
    if (proj && !proj.isDemo && user && user.emailVerified) {
      await deleteProjectFromFirestore(projectId, comps, reports);
    }
    setProjects((prev) => prev.filter((p) => p.projectId !== projectId));
    setReports((prev) => prev.filter((r) => r.projectId !== projectId));
    if (activeProjectId === projectId) {
      setActiveProjectId(null);
      setSelectedCompanyId(null);
    }
  };

  const handleDeleteReport = async (reportId: string) => {
    const rep = reports.find((r) => r.reportId === reportId);
    if (rep && !rep.isDemo && user && user.emailVerified) {
      await deleteReportFromFirestore(reportId);
    }
    setReports((prev) => prev.filter((r) => r.reportId !== reportId));
    if (selectedReportId === reportId) {
      setSelectedReportId(null);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#0B1220] text-slate-200 flex items-center justify-center text-sm">
        Initializing InvestIQ AI Workspace...
      </div>
    );
  }

  return (
    <LayoutShell
      activeSection={activeSection}
      onNavigate={setActiveSection}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      theme={theme}
      onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
      userEmail={user?.email || null}
      userName={user?.displayName || null}
      isDemoMode={Boolean(activeProject?.isDemo)}
      notifications={notifications}
      onClearNotifications={() => setNotifications([])}
      onToggleAssistant={() => setAssistantOpen((prev) => !prev)}
      assistantOpen={assistantOpen}
      activeProjectTitle={activeProject?.title || null}
    >
      {activeSection === 'dashboard' && (
        <DashboardView
          projects={projects}
          activeProject={activeProject}
          rankedCompanies={rankedCompanies}
          reports={reports}
          onNavigate={setActiveSection}
          onSelectProject={(id) => {
            setActiveProjectId(id);
            const first = (companiesByProject[id] || [])[0];
            if (first) setSelectedCompanyId(first.companyId);
          }}
          onSelectCompany={(id) => {
            setSelectedCompanyId(id);
            setActiveSection('profiles');
          }}
          onLoadDemo={loadDemoWorkspace}
        />
      )}

      {activeSection === 'new-research' && (
        <NewResearchView
          geminiConfigured={geminiConfigured}
          onStartDiscovery={handleStartDiscovery}
          onLoadDemo={loadDemoWorkspace}
        />
      )}

      {activeSection === 'discover' && (
        <DiscoverCompaniesView
          rankedCompanies={rankedCompanies}
          globalSearch={searchQuery}
          onSelectCompany={(id) => {
            setSelectedCompanyId(id);
            setActiveSection('profiles');
          }}
          onOpenComparison={() => setActiveSection('comparison')}
          onStartNewResearch={() => setActiveSection('new-research')}
        />
      )}

      {activeSection === 'profiles' && (
        <CompanyProfileView
          rankedCompanies={rankedCompanies}
          selectedCompanyId={selectedCompanyId}
          onSelectCompany={setSelectedCompanyId}
          geminiConfigured={geminiConfigured}
          onRunDeepVerification={handleRunDeepVerification}
        />
      )}

      {activeSection === 'comparison' && (
        <CompanyComparisonView
          rankedCompanies={rankedCompanies}
          onSelectCompany={(id) => {
            setSelectedCompanyId(id);
            setActiveSection('profiles');
          }}
        />
      )}

      {activeSection === 'analysis' && (
        <SensitivityAnalysisView
          companies={activeCompanies}
          baselineWeights={activeProject?.weights || DEFAULT_WEIGHTS}
          onApplyProjectWeights={handleApplyWeights}
        />
      )}

      {activeSection === 'reports' && (
        <ResearchReportsView
          activeProject={activeProject}
          companies={activeCompanies}
          activeReport={activeReport}
          onGenerateReport={handleGenerateReport}
        />
      )}

      {activeSection === 'history' && (
        <ResearchHistoryView
          projects={projects}
          reports={reports}
          activeProjectId={activeProjectId}
          onSelectProject={(id) => {
            setActiveProjectId(id);
            setActiveSection('discover');
          }}
          onDeleteProject={(id) => void handleDeleteProject(id)}
          onSelectReport={(id) => {
            setSelectedReportId(id);
            setActiveSection('reports');
          }}
          onDeleteReport={(id) => void handleDeleteReport(id)}
        />
      )}

      {activeSection === 'methodology' && <MethodologyView />}

      {activeSection === 'settings' && (
        <SettingsView
          user={user}
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          geminiConfigured={geminiConfigured}
          geminiModel={geminiModel}
          isDemoMode={Boolean(activeProject?.isDemo)}
          onToggleDemoMode={toggleDemoMode}
        />
      )}

      <ResearchAssistantDrawer
        open={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        activeProject={activeProject}
        rankedCompanies={rankedCompanies}
        geminiConfigured={geminiConfigured}
        onAskAssistant={handleAskAssistant}
      />
    </LayoutShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <WorkspaceApp />
    </ErrorBoundary>
  );
}
