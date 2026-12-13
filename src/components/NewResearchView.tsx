import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, FolderPlus, Layers, Loader2 } from 'lucide-react';
import type {
  BusinessModelType,
  CompanyStage,
  CurrencyCode,
  InvestmentHorizon,
  InvestmentPreferences,
  RiskTolerance,
} from '../lib/types';

interface NewResearchViewProps {
  geminiConfigured: boolean;
  onStartDiscovery: (title: string, preferences: InvestmentPreferences) => Promise<void>;
  onLoadDemo: () => void;
}

const CURRENCIES: CurrencyCode[] = ['USD', 'PKR', 'EUR', 'GBP'];
const STAGES: CompanyStage[] = [
  'Pre-seed',
  'Seed',
  'Series A',
  'Series B',
  'Series C+',
  'Bootstrapped',
  'Other / Unknown',
];
const RISKS: RiskTolerance[] = ['Conservative', 'Moderate', 'Aggressive'];
const HORIZONS: InvestmentHorizon[] = ['Short-term', 'Medium-term', 'Long-term'];
const MODELS: BusinessModelType[] = [
  'SaaS',
  'B2B',
  'B2C',
  'Marketplace',
  'Subscription',
  'Other',
];

export const NewResearchView: React.FC<NewResearchViewProps> = ({
  geminiConfigured,
  onStartDiscovery,
  onLoadDemo,
}) => {
  const [title, setTitle] = useState('');
  const [budget, setBudget] = useState('250000');
  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const [minInvestment, setMinInvestment] = useState('25000');
  const [maxInvestment, setMaxInvestment] = useState('150000');
  const [industry, setIndustry] = useState('Artificial Intelligence');
  const [subIndustry, setSubIndustry] = useState('Enterprise SaaS & Developer Tooling');
  const [country, setCountry] = useState('United States');
  const [stage, setStage] = useState<CompanyStage>('Series A');
  const [riskTolerance, setRiskTolerance] = useState<RiskTolerance>('Moderate');
  const [horizon, setHorizon] = useState<InvestmentHorizon>('Long-term');
  const [businessModel, setBusinessModel] = useState<BusinessModelType>('SaaS');
  const [minAge, setMinAge] = useState('');
  const [maxAge, setMaxAge] = useState('');
  const [interests, setInterests] = useState('');
  const [exclusions, setExclusions] = useState('');

  const [validationError, setValidationError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [loadingStep, setLoadingStep] = useState<number>(0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    setApiError(null);

    const parsedBudget = Number(budget);
    const parsedMin = Number(minInvestment);
    const parsedMax = Number(maxInvestment);

    if (!Number.isFinite(parsedBudget) || parsedBudget <= 0) {
      setValidationError('Investment budget must be a positive number.');
      return;
    }
    if (!Number.isFinite(parsedMin) || parsedMin < 0) {
      setValidationError('Minimum investment must be zero or greater.');
      return;
    }
    if (!Number.isFinite(parsedMax) || parsedMax <= 0 || parsedMax < parsedMin) {
      setValidationError('Maximum investment must be greater than or equal to minimum investment.');
      return;
    }
    if (industry.trim().length < 2) {
      setValidationError('Please enter a target industry.');
      return;
    }
    if (country.trim().length < 2) {
      setValidationError('Please enter a target country or region.');
      return;
    }

    const parsedMinAge = minAge.trim() ? Number(minAge) : undefined;
    const parsedMaxAge = maxAge.trim() ? Number(maxAge) : undefined;
    if (parsedMinAge !== undefined && (!Number.isFinite(parsedMinAge) || parsedMinAge < 0)) {
      setValidationError('Minimum company age must be a valid non-negative number.');
      return;
    }
    if (parsedMaxAge !== undefined && (!Number.isFinite(parsedMaxAge) || parsedMaxAge < 0)) {
      setValidationError('Maximum company age must be a valid non-negative number.');
      return;
    }
    if (
      parsedMinAge !== undefined &&
      parsedMaxAge !== undefined &&
      parsedMaxAge < parsedMinAge
    ) {
      setValidationError('Maximum company age cannot be less than minimum company age.');
      return;
    }

    const preferences: InvestmentPreferences = {
      budget: parsedBudget,
      currency,
      minInvestment: parsedMin,
      maxInvestment: parsedMax,
      industry: industry.trim(),
      subIndustry: subIndustry.trim(),
      country: country.trim(),
      stage,
      riskTolerance,
      horizon,
      businessModel,
      minCompanyAge: parsedMinAge,
      maxCompanyAge: parsedMaxAge,
      interests: interests.trim(),
      exclusions: exclusions.trim(),
    };

    const projectTitle =
      title.trim() || `${preferences.industry} — ${preferences.country} (${preferences.stage})`;

    setLoadingStep(1);
    const timer1 = setTimeout(() => setLoadingStep(2), 1800);
    const timer2 = setTimeout(() => setLoadingStep(3), 4500);

    try {
      await onStartDiscovery(projectTitle, preferences);
    } catch (err: unknown) {
      setApiError(err instanceof Error ? err.message : 'Unable to complete discovery.');
    } finally {
      clearTimeout(timer1);
      clearTimeout(timer2);
      setLoadingStep(0);
    }
  };

  const isRunning = loadingStep > 0;

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold font-display tracking-tight">
          New Private Company Research
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Configure investor parameters to discover, verify, and mathematically score up to 20 qualifying private companies.
        </p>
      </div>

      {!geminiConfigured && (
        <div className="p-4 rounded-xl border border-amber-500/40 bg-amber-500/10 flex flex-wrap items-center justify-between gap-4 text-sm">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-amber-900 dark:text-amber-200">
                Live Gemini API Key Not Configured
              </div>
              <p className="text-xs text-amber-800 dark:text-amber-300 mt-0.5">
                Configure <code className="font-mono">GEMINI_API_KEY</code> in Settings &gt; Secrets to execute live Google Search Grounded discovery, or explore the clearly labeled Demonstration Mode.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onLoadDemo}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-medium whitespace-nowrap"
          >
            <Layers className="w-4 h-4" />
            Load Demo Discovery
          </button>
        </div>
      )}

      {validationError && (
        <div
          role="alert"
          className="p-4 rounded-xl border border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300 text-sm flex items-center gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{validationError}</span>
        </div>
      )}

      {apiError && (
        <div
          role="alert"
          className="p-4 rounded-xl border border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300 text-sm space-y-2"
        >
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>Discovery Request Halted</span>
          </div>
          <p className="text-xs">{apiError}</p>
        </div>
      )}

      {isRunning && (
        <div className="p-5 rounded-xl border border-blue-500/40 bg-blue-500/10 space-y-3">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-blue-700 dark:text-cyan-300">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Running Private Company Discovery Pipeline...</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            {[
              { step: 1, label: '01. Structuring search queries' },
              { step: 2, label: '02. Search-grounded web verification' },
              { step: 3, label: '03. Deduplication & MCDM scoring' },
            ].map((s) => (
              <div
                key={s.step}
                className={`flex items-center gap-2 p-2.5 rounded-lg border ${
                  loadingStep >= s.step
                    ? 'border-blue-500/50 bg-blue-500/10 text-slate-900 dark:text-white'
                    : 'border-slate-200 dark:border-slate-800 text-slate-400'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {/* Project Title */}
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="font-display font-semibold text-base">Mandate Title</h2>
          <div>
            <label htmlFor="research-title" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Project Name (optional — auto-generated from sector &amp; country if blank)
            </label>
            <input
              id="research-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Q1 2026 Enterprise AI Security Mandate"
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Section A: Investment Information */}
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="font-display font-semibold text-base">A. Investment Information</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="budget-input" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Investment Budget *
              </label>
              <input
                id="budget-input"
                type="number"
                min="1"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label htmlFor="currency-select" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Currency *
              </label>
              <select
                id="currency-select"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="min-inv-input" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Minimum Investment *
              </label>
              <input
                id="min-inv-input"
                type="number"
                min="0"
                value={minInvestment}
                onChange={(e) => setMinInvestment(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label htmlFor="max-inv-input" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Maximum Investment *
              </label>
              <input
                id="max-inv-input"
                type="number"
                min="1"
                value={maxInvestment}
                onChange={(e) => setMaxInvestment(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Section B: Business Preferences */}
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="font-display font-semibold text-base">B. Business Preferences</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="industry-input" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Industry *
              </label>
              <input
                id="industry-input"
                type="text"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                placeholder="e.g., Cybersecurity, FinTech, Healthcare AI"
                required
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label htmlFor="subindustry-input" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Sub-Industry
              </label>
              <input
                id="subindustry-input"
                type="text"
                value={subIndustry}
                onChange={(e) => setSubIndustry(e.target.value)}
                placeholder="e.g., Cloud Security, Clinical Workflow"
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label htmlFor="country-input" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Target Country *
              </label>
              <input
                id="country-input"
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="e.g., United States, Pakistan, United Kingdom, Germany"
                required
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label htmlFor="stage-select" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Preferred Company Stage *
              </label>
              <select
                id="stage-select"
                value={stage}
                onChange={(e) => setStage(e.target.value as CompanyStage)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {STAGES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Section C: Investment Preferences */}
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="font-display font-semibold text-base">C. Investment Preferences</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="risk-select" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Risk Tolerance *
              </label>
              <select
                id="risk-select"
                value={riskTolerance}
                onChange={(e) => setRiskTolerance(e.target.value as RiskTolerance)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {RISKS.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="horizon-select" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Investment Horizon *
              </label>
              <select
                id="horizon-select"
                value={horizon}
                onChange={(e) => setHorizon(e.target.value as InvestmentHorizon)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {HORIZONS.map((h) => (
                  <option key={h} value={h}>{h}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="model-select" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Preferred Business Model *
              </label>
              <select
                id="model-select"
                value={businessModel}
                onChange={(e) => setBusinessModel(e.target.value as BusinessModelType)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {MODELS.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Section D: Additional Preferences */}
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="font-display font-semibold text-base">D. Additional Preferences</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="min-age-input" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Minimum Company Age (Years, optional)
              </label>
              <input
                id="min-age-input"
                type="number"
                min="0"
                max="200"
                value={minAge}
                onChange={(e) => setMinAge(e.target.value)}
                placeholder="e.g., 2"
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label htmlFor="max-age-input" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Maximum Company Age (Years, optional)
              </label>
              <input
                id="max-age-input"
                type="number"
                min="0"
                max="200"
                value={maxAge}
                onChange={(e) => setMaxAge(e.target.value)}
                placeholder="e.g., 10"
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          <div>
            <label htmlFor="interests-input" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Description of Investment Interests
            </label>
            <textarea
              id="interests-input"
              rows={2}
              value={interests}
              onChange={(e) => setInterests(e.target.value)}
              placeholder="Describe target customer profiles, technical moats, or strategic focus..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label htmlFor="exclusions-input" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Exclusion Criteria
            </label>
            <textarea
              id="exclusions-input"
              rows={2}
              value={exclusions}
              onChange={(e) => setExclusions(e.target.value)}
              placeholder="List sectors, business models, or entity types to exclude..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Discovery targets private entities only and enforces strict evidence attribution.
          </p>
          <button
            type="submit"
            disabled={isRunning}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-sm font-semibold transition-colors whitespace-nowrap"
          >
            {isRunning ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Researching Private Companies...
              </>
            ) : (
              <>
                <FolderPlus className="w-4 h-4" />
                Start Research
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
