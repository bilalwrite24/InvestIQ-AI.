export type CurrencyCode = 'USD' | 'PKR' | 'EUR' | 'GBP';

export type CompanyStage =
  | 'Pre-seed'
  | 'Seed'
  | 'Series A'
  | 'Series B'
  | 'Series C+'
  | 'Bootstrapped'
  | 'Other / Unknown';

export type RiskTolerance = 'Conservative' | 'Moderate' | 'Aggressive';

export type InvestmentHorizon = 'Short-term' | 'Medium-term' | 'Long-term';

export type BusinessModelType =
  | 'SaaS'
  | 'B2B'
  | 'B2C'
  | 'Marketplace'
  | 'Subscription'
  | 'Other';

export type CriterionKey =
  | 'marketAttractiveness'
  | 'productDifferentiation'
  | 'businessTraction'
  | 'financialTransparency'
  | 'teamLeadership'
  | 'scalability'
  | 'riskProfile';

export type EvidenceStatus = 'verified' | 'reported' | 'estimated' | 'unavailable';

export type ConfidenceLevel = 'High' | 'Medium' | 'Low';

export type FitLabel =
  | 'Strong research fit'
  | 'Promising research fit'
  | 'Moderate research fit'
  | 'Weak research fit';

export type RiskSeverity = 'Low' | 'Moderate' | 'Elevated' | 'High' | 'Unknown';

export interface ScoringWeights {
  marketAttractiveness: number;
  productDifferentiation: number;
  businessTraction: number;
  financialTransparency: number;
  teamLeadership: number;
  scalability: number;
  riskProfile: number;
}

export interface CriterionInput {
  rawScore: number | null;
  status: EvidenceStatus;
  rationale: string;
}

export type CriterionScoreMap = Record<CriterionKey, CriterionInput>;

export interface CriterionBreakdown {
  key: CriterionKey;
  label: string;
  weight: number;
  rawScore: number | null;
  appliedScore: number;
  usedNeutralBaseline: boolean;
  weightedContribution: number;
  status: EvidenceStatus;
  rationale: string;
}

export interface ScoreResult {
  overallScore: number;
  fitLabel: FitLabel;
  dataCompleteness: number;
  confidence: ConfidenceLevel;
  missingCriteriaCount: number;
  estimatedCriteriaCount: number;
  verifiedCriteriaCount: number;
  breakdown: CriterionBreakdown[];
  weights: ScoringWeights;
  methodologyNote: string;
}

export interface EvidenceSource {
  title: string;
  url: string;
  publisher: string;
  publicationDate: string;
  claimSupported: string;
  factType: 'Verified Fact' | 'Reported Claim' | 'AI Analysis';
}

export interface RiskDimension {
  category:
    | 'Market Risk'
    | 'Competitive Risk'
    | 'Execution Risk'
    | 'Financial Transparency Risk'
    | 'Regulatory Risk'
    | 'Technology Risk';
  severity: RiskSeverity;
  summary: string;
}

export interface CompanyProfileData {
  subIndustry: string;
  businessModel: BusinessModelType | string;
  description: string;
  foundingYear: string;
  stage: CompanyStage | string;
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
  riskDimensions: RiskDimension[];
  keyStrengths: string[];
  keyWeaknesses: string[];
  majorUncertainties: string[];
  suitabilitySummary: string;
  researchDate: string;
  factSummary: {
    verifiedFacts: string[];
    reportedClaims: string[];
    aiAnalysis: string[];
  };
}

export interface CompanyRecord {
  companyId: string;
  projectId: string;
  userId: string;
  companyName: string;
  website: string;
  country: string;
  industry: string;
  profileData: CompanyProfileData;
  evidence: EvidenceSource[];
  criterionScores: CriterionScoreMap;
  scoreResult?: ScoreResult;
  createdAt: string;
  updatedAt: string;
}

export interface InvestmentPreferences {
  budget: number;
  currency: CurrencyCode;
  minInvestment: number;
  maxInvestment: number;
  industry: string;
  subIndustry: string;
  country: string;
  stage: CompanyStage;
  riskTolerance: RiskTolerance;
  horizon: InvestmentHorizon;
  businessModel: BusinessModelType;
  minCompanyAge?: number;
  maxCompanyAge?: number;
  interests: string;
  exclusions: string;
}

export interface ResearchProject {
  projectId: string;
  userId: string;
  title: string;
  industry: string;
  subIndustry: string;
  country: string;
  status: 'draft' | 'discovering' | 'completed' | 'failed';
  investmentPreferences: InvestmentPreferences;
  weights: ScoringWeights;
  companyCount: number;
  averageScore: number;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RankedCompany {
  rank: number;
  company: CompanyRecord;
  score: ScoreResult;
}

export interface ComparisonDimension {
  criterion: CriterionKey;
  label: string;
  companyAScore: number;
  companyBScore: number;
  companyAContribution: number;
  companyBContribution: number;
  leader: 'A' | 'B' | 'Tie';
  delta: number;
}

export interface TopTwoComparisonResult {
  companyA: RankedCompany;
  companyB: RankedCompany;
  dimensions: ComparisonDimension[];
  scoreGap: number;
  completenessGap: number;
  higherScoringCompany: string;
  strongerEvidenceCompany: string;
  keyDifferences: string[];
  narrativeSummary: string;
}

export interface SensitivityRankRow {
  companyId: string;
  companyName: string;
  baselineRank: number;
  adjustedRank: number;
  rankDelta: number;
  baselineScore: number;
  adjustedScore: number;
  scoreDelta: number;
}

export interface SensitivityAnalysisResult {
  baselineWeights: ScoringWeights;
  adjustedWeights: ScoringWeights;
  rows: SensitivityRankRow[];
  rankStabilityPercent: number;
  topTwoChanged: boolean;
  topLeaderFlipped: boolean;
  interpretation: string;
}

export interface ResearchReportDocument {
  reportId: string;
  userId: string;
  projectId: string;
  title: string;
  generatedAt: string;
  isDemo?: boolean;
  sections: {
    executiveSummary: string;
    investorRequirements: string;
    researchMethodology: string;
    companyDiscoveryProcess: string;
    discoveredCompaniesList: Array<{
      name: string;
      country: string;
      industry: string;
      stage: string;
      website: string;
      confidence: ConfidenceLevel;
    }>;
    companyProfilesSummary: Array<{
      name: string;
      overview: string;
      strengths: string[];
      risks: string[];
      financials: string;
    }>;
    mathematicalScoringMethod: string;
    companyRankingTable: Array<{
      rank: number;
      name: string;
      overallScore: number;
      fitLabel: FitLabel;
      dataCompleteness: number;
      confidence: ConfidenceLevel;
    }>;
    topTwoComparisonSummary: string;
    riskAssessmentSummary: string;
    sensitivityAnalysisSummary: string;
    evidenceAndSources: Array<{
      companyName: string;
      title: string;
      publisher: string;
      url: string;
      claimSupported: string;
    }>;
    limitationsAndDisclaimers: string[];
    finalResearchSummary: string;
  };
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: Array<{ title: string; url: string }>;
  timestamp: string;
}
