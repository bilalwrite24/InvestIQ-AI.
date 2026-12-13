import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { calculateCompanyScore } from './scoring';
import type {
  CompanyRecord,
  ResearchProject,
  ResearchReportDocument,
  ScoringWeights,
} from './types';

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export async function upsertUserProfile(params: {
  uid: string;
  name: string;
  email: string;
  organization?: string;
}) {
  if (!db || !auth?.currentUser) return;
  const path = `users/${params.uid}`;
  try {
    const ref = doc(db, 'users', params.uid);
    const existingSnap = await getDocs(
      query(collection(db, 'users'), where('userId', '==', params.uid), limit(1))
    ).catch(() => null);

    if (existingSnap && !existingSnap.empty) {
      await updateDoc(ref, {
        name: params.name.slice(0, 120),
        organization: (params.organization || '').slice(0, 120),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        userId: params.uid,
        name: params.name.slice(0, 120) || 'InvestIQ Analyst',
        email: params.email.slice(0, 200),
        organization: (params.organization || '').slice(0, 120),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveResearchProjectBundle(params: {
  project: ResearchProject;
  companies: CompanyRecord[];
}) {
  if (!db || !auth?.currentUser) return;
  const uid = auth.currentUser.uid;
  const { project, companies } = params;
  const projectPath = `researchProjects/${project.projectId}`;

  try {
    const projectRef = doc(db, 'researchProjects', project.projectId);
    await setDoc(projectRef, {
      projectId: project.projectId,
      userId: uid,
      title: project.title.slice(0, 180),
      industry: project.industry.slice(0, 100),
      subIndustry: (project.subIndustry || '').slice(0, 120),
      country: project.country.slice(0, 100),
      status: project.status,
      investmentPreferences: project.investmentPreferences,
      weights: project.weights,
      companyCount: companies.length,
      averageScore: project.averageScore,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const batch = writeBatch(db);
    for (const company of companies.slice(0, 20)) {
      const companyRef = doc(db, 'companies', company.companyId);
      batch.set(companyRef, {
        companyId: company.companyId,
        projectId: project.projectId,
        userId: uid,
        companyName: company.companyName.slice(0, 160),
        website: (company.website || '').slice(0, 400),
        country: company.country.slice(0, 100),
        industry: company.industry.slice(0, 100),
        profileData: company.profileData,
        evidence: (company.evidence || []).slice(0, 30),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const computed = calculateCompanyScore(company.criterionScores, project.weights);
      const scoreId = `sc_${company.companyId}`;
      const scoreRef = doc(db, 'companyScores', scoreId);
      batch.set(scoreRef, {
        scoreId,
        projectId: project.projectId,
        companyId: company.companyId,
        userId: uid,
        criterionScores: company.criterionScores,
        weights: computed.weights,
        overallScore: computed.overallScore,
        dataCompleteness: computed.dataCompleteness,
        confidence: computed.confidence,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, projectPath);
  }
}

export async function updateProjectWeightsInFirestore(params: {
  projectId: string;
  weights: ScoringWeights;
  averageScore: number;
  companies: CompanyRecord[];
}) {
  if (!db || !auth?.currentUser) return;
  const path = `researchProjects/${params.projectId}`;
  try {
    const projectRef = doc(db, 'researchProjects', params.projectId);
    await updateDoc(projectRef, {
      weights: params.weights,
      averageScore: params.averageScore,
      updatedAt: serverTimestamp(),
    });

    const batch = writeBatch(db);
    for (const c of params.companies.slice(0, 20)) {
      const score = calculateCompanyScore(c.criterionScores, params.weights);
      const scoreRef = doc(db, 'companyScores', `sc_${c.companyId}`);
      batch.update(scoreRef, {
        weights: score.weights,
        overallScore: score.overallScore,
        dataCompleteness: score.dataCompleteness,
        confidence: score.confidence,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveReportInFirestore(report: ResearchReportDocument) {
  if (!db || !auth?.currentUser) return;
  const uid = auth.currentUser.uid;
  const path = `researchReports/${report.reportId}`;
  try {
    await setDoc(doc(db, 'researchReports', report.reportId), {
      reportId: report.reportId,
      userId: uid,
      projectId: report.projectId,
      title: report.title.slice(0, 200),
      reportContent: report.sections,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchUserWorkspaceFromFirestore(uid: string): Promise<{
  projects: ResearchProject[];
  companiesByProject: Record<string, CompanyRecord[]>;
  reports: ResearchReportDocument[];
}> {
  if (!db) {
    return { projects: [], companiesByProject: {}, reports: [] };
  }

  let projects: ResearchProject[] = [];
  const companiesByProject: Record<string, CompanyRecord[]> = {};
  let reports: ResearchReportDocument[] = [];

  try {
    const pSnap = await getDocs(
      query(collection(db, 'researchProjects'), where('userId', '==', uid), limit(30))
    );
    projects = pSnap.docs.map((d) => {
      const data = d.data();
      return {
        projectId: data.projectId,
        userId: data.userId,
        title: data.title,
        industry: data.industry,
        subIndustry: data.subIndustry || '',
        country: data.country,
        status: data.status,
        investmentPreferences: data.investmentPreferences,
        weights: data.weights,
        companyCount: Number(data.companyCount || 0),
        averageScore: Number(data.averageScore || 0),
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'researchProjects');
  }

  let scoreByCompanyId = new Map<string, Record<string, unknown>>();
  try {
    const sSnap = await getDocs(
      query(collection(db, 'companyScores'), where('userId', '==', uid), limit(100))
    );
    sSnap.docs.forEach((d) => {
      const data = d.data();
      scoreByCompanyId.set(String(data.companyId), data);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'companyScores');
  }

  try {
    const cSnap = await getDocs(
      query(collection(db, 'companies'), where('userId', '==', uid), limit(100))
    );
    for (const d of cSnap.docs) {
      const data = d.data();
      const scoreDoc = scoreByCompanyId.get(String(data.companyId));
      const record: CompanyRecord = {
        companyId: data.companyId,
        projectId: data.projectId,
        userId: data.userId,
        companyName: data.companyName,
        website: data.website || 'Not publicly disclosed',
        country: data.country,
        industry: data.industry,
        profileData: data.profileData,
        evidence: data.evidence || [],
        criterionScores: (scoreDoc?.criterionScores as CompanyRecord['criterionScores']) || {
          marketAttractiveness: { rawScore: null, status: 'unavailable', rationale: '' },
          productDifferentiation: { rawScore: null, status: 'unavailable', rationale: '' },
          businessTraction: { rawScore: null, status: 'unavailable', rationale: '' },
          financialTransparency: { rawScore: null, status: 'unavailable', rationale: '' },
          teamLeadership: { rawScore: null, status: 'unavailable', rationale: '' },
          scalability: { rawScore: null, status: 'unavailable', rationale: '' },
          riskProfile: { rawScore: null, status: 'unavailable', rationale: '' },
        },
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
      if (!companiesByProject[record.projectId]) {
        companiesByProject[record.projectId] = [];
      }
      companiesByProject[record.projectId].push(record);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'companies');
  }

  try {
    const rSnap = await getDocs(
      query(collection(db, 'researchReports'), where('userId', '==', uid), limit(30))
    );
    reports = rSnap.docs.map((d) => {
      const data = d.data();
      return {
        reportId: data.reportId,
        userId: data.userId,
        projectId: data.projectId,
        title: data.title,
        generatedAt: toIsoString(data.createdAt),
        sections: data.reportContent,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'researchReports');
  }

  projects.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  reports.sort((a, b) => b.generatedAt.localeCompare(a.generatedAt));

  return { projects, companiesByProject, reports };
}

export async function deleteProjectFromFirestore(
  projectId: string,
  companies: CompanyRecord[],
  reports: ResearchReportDocument[]
) {
  if (!db || !auth?.currentUser) return;
  const path = `researchProjects/${projectId}`;
  try {
    const batch = writeBatch(db);
    for (const c of companies) {
      batch.delete(doc(db, 'companies', c.companyId));
      batch.delete(doc(db, 'companyScores', `sc_${c.companyId}`));
    }
    for (const r of reports) {
      if (r.projectId === projectId) {
        batch.delete(doc(db, 'researchReports', r.reportId));
      }
    }
    batch.delete(doc(db, 'researchProjects', projectId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteReportFromFirestore(reportId: string) {
  if (!db || !auth?.currentUser) return;
  try {
    await deleteDoc(doc(db, 'researchReports', reportId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `researchReports/${reportId}`);
  }
}
