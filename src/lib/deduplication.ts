import type { CompanyRecord, EvidenceSource } from './types';

const LEGAL_SUFFIXES =
  /\b(inc|incorporated|llc|ltd|limited|corp|corporation|pvt|private|plc|gmbh|sa|co|technologies|technology)\b/gi;

export function normalizeCompanyName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, ' ')
    .replace(LEGAL_SUFFIXES, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeWebsiteHost(url: string): string {
  if (!url || url === 'Not publicly disclosed') return '';
  try {
    const withProto = /^https?:\/\//i.test(url) ? url : `https://${url}`;
    const parsed = new URL(withProto);
    return parsed.hostname.toLowerCase().replace(/^www\./, '').trim();
  } catch {
    return url
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .split('/')[0]
      .trim();
  }
}

function mergeEvidence(a: EvidenceSource[], b: EvidenceSource[]): EvidenceSource[] {
  const seen = new Set<string>();
  const merged: EvidenceSource[] = [];
  for (const item of [...a, ...b]) {
    const key = `${item.url.toLowerCase()}|${item.title.toLowerCase()}`;
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(item);
    }
  }
  return merged.slice(0, 30);
}

/**
 * Deduplicates private company records by normalized website domain or normalized company name,
 * merging evidence sources and retaining the richer profile record.
 */
export function deduplicateCompanies(companies: CompanyRecord[]): CompanyRecord[] {
  const byKey = new Map<string, CompanyRecord>();

  for (const company of companies) {
    const host = normalizeWebsiteHost(company.website);
    const normName = normalizeCompanyName(company.companyName);
    const dedupKey = host ? `host:${host}` : `name:${normName}|${company.country.toLowerCase().trim()}`;

    const existing = byKey.get(dedupKey) || (normName ? findByName(byKey, normName, company.country) : undefined);

    if (!existing) {
      byKey.set(dedupKey, {
        ...company,
        evidence: mergeEvidence(company.evidence || [], []),
      });
    } else {
      const mergedEvidence = mergeEvidence(existing.evidence || [], company.evidence || []);
      const keepNewWebsite =
        (!existing.website || existing.website === 'Not publicly disclosed') &&
        company.website &&
        company.website !== 'Not publicly disclosed';

      byKey.set(dedupKey, {
        ...existing,
        website: keepNewWebsite ? company.website : existing.website,
        evidence: mergedEvidence,
      });
    }
  }

  return Array.from(byKey.values());
}

function findByName(
  map: Map<string, CompanyRecord>,
  normName: string,
  country: string
): CompanyRecord | undefined {
  for (const value of map.values()) {
    if (
      normalizeCompanyName(value.companyName) === normName &&
      value.country.toLowerCase().trim() === country.toLowerCase().trim()
    ) {
      return value;
    }
  }
  return undefined;
}
