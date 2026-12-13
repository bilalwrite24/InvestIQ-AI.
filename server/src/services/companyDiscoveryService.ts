import { deduplicateCompanies } from '../../../src/lib/deduplication';
import { DEFAULT_WEIGHTS, rankCompanies } from '../../../src/lib/scoring';
import type {
  CompanyRecord,
  CriterionScoreMap,
  EvidenceSource,
  InvestmentPreferences,
  RankedCompany,
  ScoringWeights,
} from '../../../src/lib/types';
import { isSafeHttpUrl } from '../validators/researchValidators';
import {
  extractStructuredJson,
  runSearchGroundedResearch,
  Type,
} from './geminiService';

const DISCOVERY_SYSTEM_INSTRUCTION = `You are InvestIQ AI's Senior Private-Markets Discovery Analyst.
CRITICAL EVIDENCE RULES:
1. Identify ONLY real, verifiable PRIVATE companies (not publicly traded companies on NASDAQ/NYSE/PSX/LSE unless explicitly private).
2. NEVER fabricate companies, funding rounds, revenue, valuation, profitability, or employee counts.
3. If revenue, valuation, funding, founding year, or employee count is not verified in search results, explicitly state "Not publicly disclosed".
4. Distinguish Verified Facts, Reported Claims, and AI Analysis clearly.
5. Prioritize official company websites, reputable business press, and verified company directories.
6. Return up to 20 qualifying companies; if fewer than 20 can be verified from search evidence, return fewer rather than inventing entries.`;

interface RawDiscoveredPayload {
  companies: Array<{
    companyName: string;
    website: string;
    country: string;
    industry: string;
    subIndustry: string;
    businessModel: string;
    description: string;
    foundingYear: string;
    stage: string;
    announcedFunding: string;
    disclosedRevenue: string;
    employeeCount: string;
    productsServices: string[];
    targetCustomers: string;
    revenueModel: string;
    competitivePositioning: string;
    distributionStrategy: string;
    growthOpportunities: string[];
    marketTrends: string[];
    marketSizeEvidence: string;
    industryGrowthFactors: string[];
    competitiveLandscape: string;
    financialTransparencyNote: string;
    riskDimensions: Array<{
      category:
        | 'Market Risk'
        | 'Competitive Risk'
        | 'Execution Risk'
        | 'Financial Transparency Risk'
        | 'Regulatory Risk'
        | 'Technology Risk';
      severity: 'Low' | 'Moderate' | 'Elevated' | 'High' | 'Unknown';
      summary: string;
    }>;
    keyStrengths: string[];
    keyWeaknesses: string[];
    majorUncertainties: string[];
    suitabilitySummary: string;
    verifiedFacts: string[];
    reportedClaims: string[];
    aiAnalysis: string[];
    sourceUrls: Array<{
      title: string;
      url: string;
      publisher: string;
      publicationDate: string;
      claimSupported: string;
      factType: 'Verified Fact' | 'Reported Claim' | 'AI Analysis';
    }>;
    criterionScores: {
      marketAttractiveness: { rawScore: number | null; status: 'verified' | 'reported' | 'estimated' | 'unavailable'; rationale: string };
      productDifferentiation: { rawScore: number | null; status: 'verified' | 'reported' | 'estimated' | 'unavailable'; rationale: string };
      businessTraction: { rawScore: number | null; status: 'verified' | 'reported' | 'estimated' | 'unavailable'; rationale: string };
      financialTransparency: { rawScore: number | null; status: 'verified' | 'reported' | 'estimated' | 'unavailable'; rationale: string };
      teamLeadership: { rawScore: number | null; status: 'verified' | 'reported' | 'estimated' | 'unavailable'; rationale: string };
      scalability: { rawScore: number | null; status: 'verified' | 'reported' | 'estimated' | 'unavailable'; rationale: string };
      riskProfile: { rawScore: number | null; status: 'verified' | 'reported' | 'estimated' | 'unavailable'; rationale: string };
    };
  }>;
}

const CRITERION_ITEM_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    rawScore: { type: Type.NUMBER, nullable: true },
    status: { type: Type.STRING, enum: ['verified', 'reported', 'estimated', 'unavailable'] },
    rationale: { type: Type.STRING },
  },
  required: ['status', 'rationale'],
};

const DISCOVERY_JSON_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    companies: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          companyName: { type: Type.STRING },
          website: { type: Type.STRING },
          country: { type: Type.STRING },
          industry: { type: Type.STRING },
          subIndustry: { type: Type.STRING },
          businessModel: { type: Type.STRING },
          description: { type: Type.STRING },
          foundingYear: { type: Type.STRING },
          stage: { type: Type.STRING },
          announcedFunding: { type: Type.STRING },
          disclosedRevenue: { type: Type.STRING },
          employeeCount: { type: Type.STRING },
          productsServices: { type: Type.ARRAY, items: { type: Type.STRING } },
          targetCustomers: { type: Type.STRING },
          revenueModel: { type: Type.STRING },
          competitivePositioning: { type: Type.STRING },
          distributionStrategy: { type: Type.STRING },
          growthOpportunities: { type: Type.ARRAY, items: { type: Type.STRING } },
          marketTrends: { type: Type.ARRAY, items: { type: Type.STRING } },
          marketSizeEvidence: { type: Type.STRING },
          industryGrowthFactors: { type: Type.ARRAY, items: { type: Type.STRING } },
          competitiveLandscape: { type: Type.STRING },
          financialTransparencyNote: { type: Type.STRING },
          riskDimensions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                category: {
                  type: Type.STRING,
                  enum: [
                    'Market Risk',
                    'Competitive Risk',
                    'Execution Risk',
                    'Financial Transparency Risk',
                    'Regulatory Risk',
                    'Technology Risk',
                  ],
                },
                severity: {
                  type: Type.STRING,
                  enum: ['Low', 'Moderate', 'Elevated', 'High', 'Unknown'],
                },
                summary: { type: Type.STRING },
              },
              required: ['category', 'severity', 'summary'],
            },
          },
          keyStrengths: { type: Type.ARRAY, items: { type: Type.STRING } },
          keyWeaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
          majorUncertainties: { type: Type.ARRAY, items: { type: Type.STRING } },
          suitabilitySummary: { type: Type.STRING },
          verifiedFacts: { type: Type.ARRAY, items: { type: Type.STRING } },
          reportedClaims: { type: Type.ARRAY, items: { type: Type.STRING } },
          aiAnalysis: { type: Type.ARRAY, items: { type: Type.STRING } },
          sourceUrls: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                url: { type: Type.STRING },
                publisher: { type: Type.STRING },
                publicationDate: { type: Type.STRING },
                claimSupported: { type: Type.STRING },
                factType: {
                  type: Type.STRING,
                  enum: ['Verified Fact', 'Reported Claim', 'AI Analysis'],
                },
              },
              required: ['title', 'url', 'publisher', 'claimSupported', 'factType'],
            },
          },
          criterionScores: {
            type: Type.OBJECT,
            properties: {
              marketAttractiveness: CRITERION_ITEM_SCHEMA,
              productDifferentiation: CRITERION_ITEM_SCHEMA,
              businessTraction: CRITERION_ITEM_SCHEMA,
              financialTransparency: CRITERION_ITEM_SCHEMA,
              teamLeadership: CRITERION_ITEM_SCHEMA,
              scalability: CRITERION_ITEM_SCHEMA,
              riskProfile: CRITERION_ITEM_SCHEMA,
            },
            required: [
              'marketAttractiveness',
              'productDifferentiation',
              'businessTraction',
              'financialTransparency',
              'teamLeadership',
              'scalability',
              'riskProfile',
            ],
          },
        },
        required: [
          'companyName',
          'website',
          'country',
          'industry',
          'description',
          'foundingYear',
          'stage',
          'announcedFunding',
          'disclosedRevenue',
          'employeeCount',
          'criterionScores',
        ],
      },
    },
  },
  required: ['companies'],
};

export async function discoverPrivateCompanies(params: {
  projectId: string;
  userId: string;
  preferences: InvestmentPreferences;
  weights?: ScoringWeights;
}): Promise<{
  companies: RankedCompany[];
  groundingSourcesCount: number;
  researchSummary: string;
}> {
  const { projectId, userId, preferences, weights = DEFAULT_WEIGHTS } = params;

  const searchPrompt = `Conduct live web research to identify up to 12–20 real PRIVATE companies matching these investor criteria:
- Target Industry: ${preferences.industry}${preferences.subIndustry ? ` (${preferences.subIndustry})` : ''}
- Target Country / Region: ${preferences.country}
- Preferred Stage: ${preferences.stage}
- Business Model: ${preferences.businessModel}
- Investment Budget: ${preferences.budget.toLocaleString()} ${preferences.currency} (Ticket size: ${preferences.minInvestment.toLocaleString()}–${preferences.maxInvestment.toLocaleString()} ${preferences.currency})
- Risk Tolerance: ${preferences.riskTolerance}
- Horizon: ${preferences.horizon}
- Additional Interests: ${preferences.interests || 'None specified'}
- Exclusion Criteria: ${preferences.exclusions || 'Exclude publicly listed stocks'}

For every qualifying private company you find:
1. Verify it is privately held (not publicly listed).
2. Capture its official website, founding year (or "Not publicly disclosed"), stage, publicly announced funding (or "Not publicly disclosed"), disclosed revenue (or "Not publicly disclosed"), employee count (or "Not publicly disclosed"), products, target customers, competitive landscape, risks across 6 categories, and exact source URLs.
3. Evaluate all 7 criteria (0–100) honestly, marking status as 'unavailable' with null score whenever evidence is missing rather than inventing numbers.`;

  // Step 1: Google Search Grounded Discovery
  const grounded = await runSearchGroundedResearch(searchPrompt, DISCOVERY_SYSTEM_INSTRUCTION);

  const sourceListText = grounded.sources
    .slice(0, 35)
    .map((s, idx) => `[${idx + 1}] ${s.title} — ${s.url}`)
    .join('\n');

  // Step 2: Structured JSON Schema Synthesis strictly constrained to Step 1 findings & grounded URLs
  const structurePrompt = `Convert the following search-grounded private company research into strict structured JSON.
RULES:
- Include ONLY companies found in the research notes below. Do NOT invent extra companies.
- Use ONLY verified URLs from the research notes or the Grounded Source List below.
- If a financial metric, funding amount, employee count, or founding year is missing, set it to "Not publicly disclosed".
- If a criterion cannot be evidenced from the research notes, set rawScore to null and status to "unavailable".
- Risk Profile score MUST be higher when risk is lower (e.g., Low risk = 80-90, High risk = 20-35).

Grounded Research Notes:
${grounded.text}

Grounded Source URLs:
${sourceListText || 'No external grounding URLs returned.'}`;

  const parsed = await extractStructuredJson<RawDiscoveredPayload>(
    structurePrompt,
    DISCOVERY_SYSTEM_INSTRUCTION,
    DISCOVERY_JSON_SCHEMA
  );

  const now = new Date().toISOString();
  const researchDate = now.slice(0, 10);

  const rawRecords: CompanyRecord[] = (parsed.companies || []).slice(0, 20).map((c, idx) => {
    const cleanId = `co_${projectId.slice(0, 12)}_${idx}_${Date.now().toString(36)}`.replace(
      /[^a-zA-Z0-9_-]/g,
      '_'
    );
    const website = isSafeHttpUrl(c.website) ? c.website : 'Not publicly disclosed';

    const evidence: EvidenceSource[] = (c.sourceUrls || [])
      .filter((s) => isSafeHttpUrl(s.url))
      .slice(0, 15)
      .map((s) => ({
        title: s.title || c.companyName,
        url: s.url,
        publisher: s.publisher || 'Web Source',
        publicationDate: s.publicationDate || 'N/A',
        claimSupported: s.claimSupported || 'Referenced during discovery research.',
        factType: s.factType || 'Reported Claim',
      }));

    if (evidence.length === 0 && website !== 'Not publicly disclosed') {
      evidence.push({
        title: `${c.companyName} Official Website`,
        url: website,
        publisher: c.companyName,
        publicationDate: researchDate.slice(0, 4),
        claimSupported: c.description || 'Official company overview.',
        factType: 'Verified Fact',
      });
    }

    const criterionScores: CriterionScoreMap = {
      marketAttractiveness: {
        rawScore: c.criterionScores?.marketAttractiveness?.rawScore ?? null,
        status: c.criterionScores?.marketAttractiveness?.status || 'unavailable',
        rationale: c.criterionScores?.marketAttractiveness?.rationale || 'No rationale recorded.',
      },
      productDifferentiation: {
        rawScore: c.criterionScores?.productDifferentiation?.rawScore ?? null,
        status: c.criterionScores?.productDifferentiation?.status || 'unavailable',
        rationale: c.criterionScores?.productDifferentiation?.rationale || 'No rationale recorded.',
      },
      businessTraction: {
        rawScore: c.criterionScores?.businessTraction?.rawScore ?? null,
        status: c.criterionScores?.businessTraction?.status || 'unavailable',
        rationale: c.criterionScores?.businessTraction?.rationale || 'No rationale recorded.',
      },
      financialTransparency: {
        rawScore: c.criterionScores?.financialTransparency?.rawScore ?? null,
        status: c.criterionScores?.financialTransparency?.status || 'unavailable',
        rationale: c.criterionScores?.financialTransparency?.rationale || 'No rationale recorded.',
      },
      teamLeadership: {
        rawScore: c.criterionScores?.teamLeadership?.rawScore ?? null,
        status: c.criterionScores?.teamLeadership?.status || 'unavailable',
        rationale: c.criterionScores?.teamLeadership?.rationale || 'No rationale recorded.',
      },
      scalability: {
        rawScore: c.criterionScores?.scalability?.rawScore ?? null,
        status: c.criterionScores?.scalability?.status || 'unavailable',
        rationale: c.criterionScores?.scalability?.rationale || 'No rationale recorded.',
      },
      riskProfile: {
        rawScore: c.criterionScores?.riskProfile?.rawScore ?? null,
        status: c.criterionScores?.riskProfile?.status || 'unavailable',
        rationale: c.criterionScores?.riskProfile?.rationale || 'No rationale recorded.',
      },
    };

    return {
      companyId: cleanId,
      projectId,
      userId,
      companyName: c.companyName,
      website,
      country: c.country || preferences.country,
      industry: c.industry || preferences.industry,
      evidence,
      criterionScores,
      createdAt: now,
      updatedAt: now,
      profileData: {
        subIndustry: c.subIndustry || preferences.subIndustry || 'Not publicly disclosed',
        businessModel: c.businessModel || preferences.businessModel,
        description: c.description || 'Not publicly disclosed',
        foundingYear: c.foundingYear || 'Not publicly disclosed',
        stage: c.stage || 'Other / Unknown',
        announcedFunding: c.announcedFunding || 'Not publicly disclosed',
        disclosedRevenue: c.disclosedRevenue || 'Not publicly disclosed',
        employeeCount: c.employeeCount || 'Not publicly disclosed',
        productsServices: c.productsServices || [],
        targetCustomers: c.targetCustomers || 'Not publicly disclosed',
        revenueModel: c.revenueModel || 'Not publicly disclosed',
        competitivePositioning: c.competitivePositioning || 'Not publicly disclosed',
        distributionStrategy: c.distributionStrategy || 'Not publicly disclosed',
        growthOpportunities: c.growthOpportunities || [],
        marketTrends: c.marketTrends || [],
        marketSizeEvidence: c.marketSizeEvidence || 'Not publicly disclosed',
        industryGrowthFactors: c.industryGrowthFactors || [],
        competitiveLandscape: c.competitiveLandscape || 'Not publicly disclosed',
        financialTransparencyNote:
          c.financialTransparencyNote ||
          'Private entity; unaudited or undisclosed metrics are explicitly marked.',
        riskDimensions:
          c.riskDimensions && c.riskDimensions.length > 0
            ? c.riskDimensions
            : [
                {
                  category: 'Financial Transparency Risk',
                  severity: 'Unknown',
                  summary: 'Private financial disclosures limited.',
                },
              ],
        keyStrengths: c.keyStrengths || [],
        keyWeaknesses: c.keyWeaknesses || [],
        majorUncertainties: c.majorUncertainties || [],
        suitabilitySummary:
          c.suitabilitySummary ||
          'Requires analyst review against target portfolio criteria.',
        researchDate,
        factSummary: {
          verifiedFacts: c.verifiedFacts || [],
          reportedClaims: c.reportedClaims || [],
          aiAnalysis: c.aiAnalysis || [],
        },
      },
    };
  });

  const deduplicated = deduplicateCompanies(rawRecords);
  const ranked = rankCompanies(deduplicated, weights);

  return {
    companies: ranked,
    groundingSourcesCount: grounded.sources.length,
    researchSummary: `Identified ${ranked.length} deduplicated private companies across ${grounded.sources.length} search-grounded web sources.`,
  };
}
