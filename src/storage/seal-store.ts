import { kvs } from "@forge/kvs";
import {
  computeTermsHash,
  evaluateDrift,
  extractTermsFromConfluence,
} from "../domain/drift-engine";
import type {
  ApprovalSeal,
  ConfluenceSpecRecord,
  DepartmentRole,
  ProjectReadinessSummary,
} from "../domain/types";

const SEALS_INDEX_KEY = "tether:seals:index";
const SPECS_INDEX_KEY = "tether:specs:index";

function sealKey(issueKey: string): string {
  return `tether:seal:${issueKey.toUpperCase()}`;
}

function specKey(pageId: string): string {
  return `tether:spec:${pageId}`;
}

async function getStringList(key: string): Promise<string[]> {
  const existing = await kvs.get<string[]>(key);
  return Array.isArray(existing) ? existing : [];
}

async function addToIndex(key: string, value: string): Promise<void> {
  const list = await getStringList(key);
  if (!list.includes(value)) {
    list.push(value);
    await kvs.set(key, list);
  }
}

export async function getSealByIssueKey(
  issueKey: string
): Promise<ApprovalSeal | null> {
  const normalized = issueKey.trim().toUpperCase();
  if (!normalized) return null;
  const seal = await kvs.get<ApprovalSeal>(sealKey(normalized));
  return seal ?? null;
}

export async function getSpecByPageId(
  pageId: string
): Promise<ConfluenceSpecRecord | null> {
  const trimmed = pageId.trim();
  if (!trimmed) return null;
  const spec = await kvs.get<ConfluenceSpecRecord>(specKey(trimmed));
  return spec ?? null;
}

export async function listAllSeals(): Promise<ApprovalSeal[]> {
  const keys = await getStringList(SEALS_INDEX_KEY);
  const results: ApprovalSeal[] = [];
  for (const issueKey of keys) {
    const seal = await getSealByIssueKey(issueKey);
    if (seal) results.push(seal);
  }
  return results;
}

export async function listAllSpecs(): Promise<ConfluenceSpecRecord[]> {
  const ids = await getStringList(SPECS_INDEX_KEY);
  const results: ConfluenceSpecRecord[] = [];
  for (const id of ids) {
    const spec = await getSpecByPageId(id);
    if (spec) results.push(spec);
  }
  return results;
}

export async function upsertConfluenceSpec(params: {
  pageId: string;
  pageTitle: string;
  spaceKey: string;
  version: number;
  rawBody: string;
  updatedBy: string;
}): Promise<{
  spec: ConfluenceSpecRecord;
  affectedSeals: ApprovalSeal[];
  materialDriftTriggered: boolean;
}> {
  const extractedTerms = extractTermsFromConfluence(params.rawBody);
  const termsHash = computeTermsHash(extractedTerms);
  const now = new Date().toISOString();

  const spec: ConfluenceSpecRecord = {
    pageId: params.pageId,
    pageTitle: params.pageTitle,
    spaceKey: params.spaceKey,
    version: params.version,
    rawBody: params.rawBody,
    extractedTerms,
    termsHash,
    updatedAtIso: now,
    updatedBy: params.updatedBy,
  };

  await kvs.set(specKey(params.pageId), spec);
  await addToIndex(SPECS_INDEX_KEY, params.pageId);

  const allSeals = await listAllSeals();
  const affectedSeals: ApprovalSeal[] = [];
  let materialDriftTriggered = false;

  for (const seal of allSeals) {
    if (seal.pageId !== params.pageId) continue;

    const evaluation = evaluateDrift(seal.sealedTerms, extractedTerms);
    const updatedSeal: ApprovalSeal = {
      ...seal,
      pageTitle: params.pageTitle,
      currentPageVersion: params.version,
      lastCheckedAtIso: now,
      currentTerms: extractedTerms,
      currentHash: evaluation.currentHash,
      status: evaluation.status,
      deltas: evaluation.deltas,
      driftSummary: evaluation.summary,
      nonMaterialEditCount: evaluation.isMaterial
        ? seal.nonMaterialEditCount
        : seal.nonMaterialEditCount + 1,
    };

    if (evaluation.isMaterial) {
      materialDriftTriggered = true;
    }

    await kvs.set(sealKey(updatedSeal.issueKey), updatedSeal);
    affectedSeals.push(updatedSeal);
  }

  return { spec, affectedSeals, materialDriftTriggered };
}

export async function createOrVerifySeal(params: {
  issueKey: string;
  projectKey: string;
  issueSummary: string;
  department: DepartmentRole;
  approverName: string;
  approverAccountId: string;
  pageId: string;
  pageTitle?: string;
  rawBody?: string;
}): Promise<ApprovalSeal> {
  const normalizedIssue = params.issueKey.trim().toUpperCase();
  const now = new Date().toISOString();

  let spec = await getSpecByPageId(params.pageId);
  if (!spec && params.rawBody) {
    const upserted = await upsertConfluenceSpec({
      pageId: params.pageId,
      pageTitle: params.pageTitle ?? "Vendor & Launch Governance Spec",
      spaceKey: "REVOPS",
      version: 1,
      rawBody: params.rawBody,
      updatedBy: params.approverName,
    });
    spec = upserted.spec;
  }

  if (!spec) {
    throw new Error(
      `No Confluence spec indexed for pageId=${params.pageId}. Provide spec content or seed workspace first.`
    );
  }

  const seal: ApprovalSeal = {
    sealId: `seal_${normalizedIssue}_${Date.now()}`,
    issueKey: normalizedIssue,
    projectKey: params.projectKey.trim().toUpperCase(),
    issueSummary: params.issueSummary,
    department: params.department,
    approverName: params.approverName,
    approverAccountId: params.approverAccountId,
    pageId: spec.pageId,
    pageTitle: spec.pageTitle,
    pageVersionAtSignOff: spec.version,
    currentPageVersion: spec.version,
    sealedAtIso: now,
    lastCheckedAtIso: now,
    sealedTerms: spec.extractedTerms,
    sealedHash: spec.termsHash,
    currentTerms: spec.extractedTerms,
    currentHash: spec.termsHash,
    status: "VERIFIED",
    deltas: [],
    driftSummary:
      "Signed terms match the live Confluence specification.",
    nonMaterialEditCount: 0,
  };

  await kvs.set(sealKey(normalizedIssue), seal);
  await addToIndex(SEALS_INDEX_KEY, normalizedIssue);
  return seal;
}

export async function getReadinessSummary(
  projectKey?: string
): Promise<ProjectReadinessSummary> {
  const allSeals = await listAllSeals();
  const filter = projectKey?.trim().toUpperCase();
  const seals = filter
    ? allSeals.filter((s) => s.projectKey === filter)
    : allSeals;
  const specs = await listAllSpecs();

  const verifiedCount = seals.filter((s) => s.status === "VERIFIED").length;
  const driftedCount = seals.filter((s) => s.status === "DRIFTED").length;
  const nonMaterialEditsIgnored = seals.reduce(
    (acc, s) => acc + s.nonMaterialEditCount,
    0
  );

  return {
    overallVerdict:
      seals.length > 0 && driftedCount === 0 ? "CLEARED" : "BLOCKED",
    totalSeals: seals.length,
    verifiedCount,
    driftedCount,
    nonMaterialEditsIgnored,
    seals,
    specs,
  };
}

/**
 * Seeds a realistic Q4 Enterprise Vendor & Launch workspace so judges and developers
 * can test harmless typo edits vs. material Deal Amount / Scope / Date drift in 10 seconds.
 */
export async function seedEnterpriseLaunchScenario(): Promise<ProjectReadinessSummary> {
  const pageId = "conf-spec-901";
  const pageTitle = "Q4 Enterprise Cloud Vendor & Launch Terms";
  const initialBody = [
    "Executive Summary: Standard Q4 enterprise procurement and launch terms.",
    "| Deal Amount | $80,000 |",
    "| Vendor Scope | US-only SOC2 |",
    "| Launch Date | Dec 22, 2026 |",
    "CLAUSE: Sub-processors restricted to US-East audited regions.",
  ].join("\n");

  await upsertConfluenceSpec({
    pageId,
    pageTitle,
    spaceKey: "LEGAL",
    version: 1,
    rawBody: initialBody,
    updatedBy: "Ananya Rao (RevOps)",
  });

  await createOrVerifySeal({
    issueKey: "LEGAL-14",
    projectKey: "LAUNCH",
    issueSummary: "DPA & MSA Sign-Off — Northstar Cloud",
    department: "Legal",
    approverName: "Meera Nair (Senior Counsel)",
    approverAccountId: "acc-legal-01",
    pageId,
  });

  await createOrVerifySeal({
    issueKey: "FIN-29",
    projectKey: "LAUNCH",
    issueSummary: "Q4 Spend & Margin Approval — Northstar Cloud",
    department: "Finance",
    approverName: "Rohan Kulkarni (VP Finance)",
    approverAccountId: "acc-fin-02",
    pageId,
  });

  await createOrVerifySeal({
    issueKey: "SEC-07",
    projectKey: "LAUNCH",
    issueSummary: "Vendor Security & Data Residency Review",
    department: "InfoSec",
    approverName: "Vikram Menon (InfoSec Lead)",
    approverAccountId: "acc-sec-03",
    pageId,
  });

  return getReadinessSummary();
}