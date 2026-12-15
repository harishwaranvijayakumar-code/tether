export type SealStatus = "VERIFIED" | "DRIFTED" | "UNBOUND";

export type DepartmentRole =
  | "Legal"
  | "Finance"
  | "InfoSec"
  | "GTM Ops"
  | "Procurement";

export interface TetherTerms {
  dealAmount: number | null;
  dealAmountRaw: string;
  vendorScope: string;
  launchDate: string | null;
  launchDateRaw: string;
  bindingClauses: string[];
}

export interface TermDelta {
  field: "dealAmount" | "vendorScope" | "launchDate" | "bindingClauses";
  label: string;
  before: string;
  after: string;
  deltaSummary: string;
}

export interface DriftEvaluation {
  status: Exclude<SealStatus, "UNBOUND">;
  isMaterial: boolean;
  sealedHash: string;
  currentHash: string;
  deltas: TermDelta[];
  summary: string;
}

export interface ApprovalSeal {
  sealId: string;
  issueKey: string;
  projectKey: string;
  issueSummary: string;
  department: DepartmentRole;
  approverName: string;
  approverAccountId: string;
  pageId: string;
  pageTitle: string;
  pageVersionAtSignOff: number;
  currentPageVersion: number;
  sealedAtIso: string;
  lastCheckedAtIso: string;
  sealedTerms: TetherTerms;
  sealedHash: string;
  currentTerms: TetherTerms;
  currentHash: string;
  status: Exclude<SealStatus, "UNBOUND">;
  deltas: TermDelta[];
  driftSummary: string;
  nonMaterialEditCount: number;
}

export interface ConfluenceSpecRecord {
  pageId: string;
  pageTitle: string;
  spaceKey: string;
  version: number;
  rawBody: string;
  extractedTerms: TetherTerms;
  termsHash: string;
  updatedAtIso: string;
  updatedBy: string;
}

export interface ProjectReadinessSummary {
  overallVerdict: "CLEARED" | "BLOCKED";
  totalSeals: number;
  verifiedCount: number;
  driftedCount: number;
  nonMaterialEditsIgnored: number;
  seals: ApprovalSeal[];
  specs: ConfluenceSpecRecord[];
}