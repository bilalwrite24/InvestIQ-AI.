import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { validateInvestmentPreferences } from '../server/src/validators/researchValidators';

test('11. Investment preferences validator accepts valid inputs and rejects invalid budgets/ranges', () => {
  const valid = validateInvestmentPreferences({
    budget: 500000,
    currency: 'USD',
    minInvestment: 25000,
    maxInvestment: 150000,
    industry: 'Artificial Intelligence',
    subIndustry: 'Enterprise Security',
    country: 'United States',
    stage: 'Series A',
    riskTolerance: 'Moderate',
    horizon: 'Long-term',
    businessModel: 'SaaS',
  });
  assert.equal(valid.valid, true);

  const invalidBudget = validateInvestmentPreferences({
    budget: -100,
    currency: 'USD',
    minInvestment: 10,
    maxInvestment: 20,
    industry: 'AI',
    country: 'US',
    stage: 'Seed',
    riskTolerance: 'Moderate',
    horizon: 'Short-term',
    businessModel: 'SaaS',
  });
  assert.equal(invalidBudget.valid, false);

  const invalidRange = validateInvestmentPreferences({
    budget: 100000,
    currency: 'PKR',
    minInvestment: 80000,
    maxInvestment: 20000,
    industry: 'FinTech',
    country: 'Pakistan',
    stage: 'Seed',
    riskTolerance: 'Moderate',
    horizon: 'Medium-term',
    businessModel: 'B2B',
  });
  assert.equal(invalidRange.valid, false);
});

test('12. Firestore security rules enforce default-deny, owner isolation, and strict validation helpers', () => {
  const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
  const rules = fs.readFileSync(rulesPath, 'utf-8');

  assert.ok(rules.includes('match /{document=**} {\n      allow read, write: if false;\n    }'));
  assert.ok(rules.includes('function isValidId(id)'));
  assert.ok(rules.includes('function isValidResearchProject(data, projectId)'));
  assert.ok(rules.includes('function isValidCompany(data, companyId)'));
  assert.ok(rules.includes('function isValidCompanyScore(data, scoreId)'));
  assert.ok(rules.includes('function isValidResearchReport(data, reportId)'));
  assert.ok(rules.includes('allow list: if isVerifiedUser() && resource.data.userId == request.auth.uid;'));
  assert.ok(rules.includes('request.auth.token.email_verified == true'));
});
