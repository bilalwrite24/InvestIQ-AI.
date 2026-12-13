import { Router } from 'express';
import { compareTopTwo, runSensitivityAnalysis } from '../../../src/lib/comparison';
import { DEFAULT_WEIGHTS, rankCompanies } from '../../../src/lib/scoring';
import type { CompanyRecord, ResearchProject } from '../../../src/lib/types';
import { ENV, isGeminiConfigured, loadFirebaseAppletConfig } from '../config/env';
import { optionalFirebaseAuth, type AuthenticatedRequest } from '../middleware/auth';
import { aiRateLimiter } from '../middleware/rateLimit';
import { discoverPrivateCompanies } from '../services/companyDiscoveryService';
import { getGeminiClient, runSearchGroundedResearch } from '../services/geminiService';
import { buildResearchReport } from '../services/reportService';
import {
  sanitizeWeightsInput,
  validateInvestmentPreferences,
} from '../validators/researchValidators';

export const apiRouter = Router();

// In-memory session cache keyed by projectId for server-side endpoint retrieval during active sessions
const sessionProjectStore = new Map<string, { project: ResearchProject; companies: CompanyRecord[] }>();

apiRouter.get('/health', (_req, res) => {
  const fb = loadFirebaseAppletConfig();
  res.json({
    status: 'ok',
    geminiConfigured: isGeminiConfigured(),
    geminiModel: ENV.GEMINI_MODEL,
    firebaseConfigured: Boolean(fb.projectId),
    timestamp: new Date().toISOString(),
  });
});

apiRouter.post('/research/create', optionalFirebaseAuth, (req: AuthenticatedRequest, res) => {
  const validation = validateInvestmentPreferences(req.body?.investmentPreferences ?? req.body);
  if (!validation.valid) {
    return res.status(400).json({ error: validation.error });
  }

  const weights = sanitizeWeightsInput(req.body?.weights) || { ...DEFAULT_WEIGHTS };
  const now = new Date().toISOString();
  const projectId = `proj_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const prefs = validation.data;

  const project: ResearchProject = {
    projectId,
    userId: req.user?.uid || 'guest',
    title:
      typeof req.body?.title === 'string' && req.body.title.trim()
        ? req.body.title.trim().slice(0, 180)
        : `${prefs.industry} — ${prefs.country} (${prefs.stage})`,
    industry: prefs.industry,
    subIndustry: prefs.subIndustry,
    country: prefs.country,
    status: 'draft',
    investmentPreferences: prefs,
    weights,
    companyCount: 0,
    averageScore: 0,
    createdAt: now,
    updatedAt: now,
  };

  sessionProjectStore.set(projectId, { project, companies: [] });
  return res.status(201).json({ project });
});

apiRouter.get('/research/:id', optionalFirebaseAuth, (req: AuthenticatedRequest, res) => {
  const id = String(req.params.id || '');
  const entry = sessionProjectStore.get(id);
  if (!entry) {
    return res.status(404).json({ error: 'Research project not found in active server session.' });
  }
  if (entry.project.userId !== 'guest' && entry.project.userId !== req.user?.uid) {
    return res.status(403).json({ error: 'Forbidden: project belongs to another user.' });
  }
  return res.json(entry);
});

async function handleDiscovery(req: AuthenticatedRequest, res: import('express').Response) {
  if (!isGeminiConfigured()) {
    return res.status(503).json({
      code: 'GEMINI_NOT_CONFIGURED',
      error:
        'GEMINI_API_KEY is not configured. Add it in Settings > Secrets to run live Gemini discovery, or use Demonstration Mode to explore the full workflow.',
    });
  }

  const validation = validateInvestmentPreferences(req.body?.investmentPreferences ?? req.body);
  if (!validation.valid) {
    return res.status(400).json({ error: validation.error });
  }

  const projectId =
    typeof req.params.id === 'string' && req.params.id
      ? req.params.id
      : typeof req.body?.projectId === 'string' && req.body.projectId
        ? req.body.projectId
        : `proj_${Date.now().toString(36)}`;

  const weights = sanitizeWeightsInput(req.body?.weights) || { ...DEFAULT_WEIGHTS };
  const userId = req.user?.uid || 'guest';

  try {
    const result = await discoverPrivateCompanies({
      projectId,
      userId,
      preferences: validation.data,
      weights,
    });

    const companies = result.companies.map((r) => r.company);
    const avgScore =
      result.companies.length > 0
        ? Math.round(
            (result.companies.reduce((sum, r) => sum + r.score.overallScore, 0) /
              result.companies.length) *
              100
          ) / 100
        : 0;

    const now = new Date().toISOString();
    const project: ResearchProject = {
      projectId,
      userId,
      title:
        typeof req.body?.title === 'string' && req.body.title.trim()
          ? req.body.title.trim().slice(0, 180)
          : `${validation.data.industry} — ${validation.data.country} (${validation.data.stage})`,
      industry: validation.data.industry,
      subIndustry: validation.data.subIndustry,
      country: validation.data.country,
      status: 'completed',
      investmentPreferences: validation.data,
      weights,
      companyCount: companies.length,
      averageScore: avgScore,
      createdAt: now,
      updatedAt: now,
    };

    sessionProjectStore.set(projectId, { project, companies });

    return res.json({
      project,
      rankedCompanies: result.companies,
      groundingSourcesCount: result.groundingSourcesCount,
      researchSummary: result.researchSummary,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Discovery failed.';
    return res.status(502).json({ error: `Gemini discovery error: ${message}` });
  }
}

apiRouter.post('/research/discover', aiRateLimiter, optionalFirebaseAuth, handleDiscovery);
apiRouter.post('/research/:id/discover', aiRateLimiter, optionalFirebaseAuth, handleDiscovery);

apiRouter.post('/company/:id/research', aiRateLimiter, optionalFirebaseAuth, async (req, res) => {
  if (!isGeminiConfigured()) {
    return res.status(503).json({
      code: 'GEMINI_NOT_CONFIGURED',
      error: 'GEMINI_API_KEY is not configured for live deep-dive company verification.',
    });
  }

  const companyName = typeof req.body?.companyName === 'string' ? req.body.companyName.trim() : '';
  const country = typeof req.body?.country === 'string' ? req.body.country.trim() : '';
  const industry = typeof req.body?.industry === 'string' ? req.body.industry.trim() : '';

  if (!companyName) {
    return res.status(400).json({ error: 'companyName is required for deep-dive research.' });
  }

  try {
    const prompt = `Perform an evidence-based private company research verification for "${companyName}" (${industry || 'Technology'}, ${country || 'Global'}).
Verify:
1. Whether the company is private (or note if public/acquired).
2. Official website, products/services, target customers, revenue model, competitive landscape.
3. Publicly announced funding, disclosed revenue, employee count (explicitly write "Not publicly disclosed" if unverified).
4. Major risks across Market, Competitive, Execution, Financial Transparency, Regulatory, and Technology categories.
5. Cite exact web URLs for claims.`;

    const grounded = await runSearchGroundedResearch(
      prompt,
      'You are an institutional private-market research analyst. Never fabricate financial figures. Always cite real sources.'
    );

    return res.json({
      companyId: req.params.id,
      companyName,
      briefing: grounded.text,
      sources: grounded.sources,
      researchedAt: new Date().toISOString(),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Company deep-dive failed.';
    return res.status(502).json({ error: `Gemini company research error: ${message}` });
  }
});

apiRouter.post('/scoring/calculate', (req, res) => {
  const companies = Array.isArray(req.body?.companies) ? (req.body.companies as CompanyRecord[]) : null;
  if (!companies) {
    return res.status(400).json({ error: 'companies array is required.' });
  }
  const weights = sanitizeWeightsInput(req.body?.weights) || { ...DEFAULT_WEIGHTS };
  const ranked = rankCompanies(companies, weights);
  return res.json({ rankedCompanies: ranked, weights: ranked[0]?.score.weights || weights });
});

apiRouter.post('/comparison/create', (req, res) => {
  const companies = Array.isArray(req.body?.companies) ? (req.body.companies as CompanyRecord[]) : null;
  if (!companies || companies.length < 2) {
    return res.status(400).json({ error: 'At least two companies are required for comparison.' });
  }
  const weights = sanitizeWeightsInput(req.body?.weights) || { ...DEFAULT_WEIGHTS };
  const ranked = rankCompanies(companies, weights);
  const comparison = compareTopTwo(ranked);
  return res.json({ comparison });
});

apiRouter.post('/analysis/sensitivity', (req, res) => {
  const companies = Array.isArray(req.body?.companies) ? (req.body.companies as CompanyRecord[]) : null;
  if (!companies || companies.length === 0) {
    return res.status(400).json({ error: 'At least one company is required for sensitivity analysis.' });
  }
  const baselineWeights = sanitizeWeightsInput(req.body?.baselineWeights) || { ...DEFAULT_WEIGHTS };
  const adjustedWeights = sanitizeWeightsInput(req.body?.adjustedWeights) || { ...DEFAULT_WEIGHTS };
  const analysis = runSensitivityAnalysis(companies, baselineWeights, adjustedWeights);
  return res.json({ analysis });
});

apiRouter.post('/assistant/chat', aiRateLimiter, optionalFirebaseAuth, async (req, res) => {
  const question = typeof req.body?.question === 'string' ? req.body.question.trim().slice(0, 2000) : '';
  if (!question) {
    return res.status(400).json({ error: 'Please enter a research question.' });
  }

  const projectContext = req.body?.projectContext;
  if (!isGeminiConfigured()) {
    return res.status(503).json({
      code: 'GEMINI_NOT_CONFIGURED',
      error: 'GEMINI_API_KEY is not configured in Settings > Secrets.',
    });
  }

  try {
    const ai = getGeminiClient();
    const systemInstruction = `You are the InvestIQ AI Research Assistant.
RULES:
1. Answer strictly using the provided research project data and mathematical scoring context.
2. NEVER invent financial numbers, valuations, or unverified claims.
3. Explicitly distinguish Verified Facts, Reported Claims, and Analytical Interpretation.
4. If the provided project data lacks evidence to answer part of the question, state clearly what information is missing.
5. Never declare any private company a guaranteed investment.`;

    const contextString = JSON.stringify(projectContext || {}).slice(0, 28000);
    const response = await ai.models.generateContent({
      model: ENV.GEMINI_MODEL,
      contents: `Active Research Session Context:\n${contextString}\n\nInvestor Question:\n${question}`,
      config: { systemInstruction },
    });

    return res.json({
      answer: response.text || 'Unable to generate an answer from the current session context.',
      timestamp: new Date().toISOString(),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Assistant request failed.';
    return res.status(502).json({ error: `Gemini assistant error: ${message}` });
  }
});

apiRouter.post('/reports/generate', (req, res) => {
  const project = req.body?.project as ResearchProject | undefined;
  const companies = Array.isArray(req.body?.companies) ? (req.body.companies as CompanyRecord[]) : null;
  if (!project || !companies) {
    return res.status(400).json({ error: 'project and companies are required to generate a report.' });
  }
  const report = buildResearchReport({ project, companies });
  return res.json({ report });
});
