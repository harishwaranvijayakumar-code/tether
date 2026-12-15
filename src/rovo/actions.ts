import { postDriftWarningComment } from "../services/atlassian-bridge";
import {
  getReadinessSummary,
  getSealByIssueKey,
  listAllSeals,
} from "../storage/seal-store";

export interface ActionInvocationPayload {
  actionKey?: string;
  key?: string;
  inputs?: Record<string, unknown>;
  issueKey?: string;
  pageId?: string;
  projectKey?: string;
}

export async function executeTetherAction(payload: ActionInvocationPayload) {
  const actionKey = payload.actionKey ?? payload.key ?? "check-signoff-binding";
  const inputs = payload.inputs ?? payload;

  if (actionKey === "list-drifted-gates") {
    const projectKey =
      typeof inputs.projectKey === "string" ? inputs.projectKey : undefined;
    const summary = await getReadinessSummary(projectKey);
    const drifted = summary.seals.filter((s) => s.status === "DRIFTED");

    return {
      overallVerdict: summary.overallVerdict,
      driftedCount: drifted.length,
      verifiedCount: summary.verifiedCount,
      driftedSeals: drifted.map((s) => ({
        issueKey: s.issueKey,
        department: s.department,
        approverName: s.approverName,
        pageTitle: s.pageTitle,
        driftSummary: s.driftSummary,
        deltas: s.deltas,
      })),
    };
  }

  if (actionKey === "flag-drifted-issue") {
    const issueKey =
      typeof inputs.issueKey === "string" ? inputs.issueKey.trim() : "";
    if (!issueKey) {
      return { ok: false, error: "issueKey is required." };
    }

    const seal = await getSealByIssueKey(issueKey);
    if (!seal) {
      return {
        ok: false,
        error: `No Tether approval seal found for ${issueKey}.`,
      };
    }

    const commentResult = await postDriftWarningComment(seal);
    return {
      ok: true,
      issueKey: seal.issueKey,
      status: seal.status,
      driftSummary: seal.driftSummary,
      jiraCommentPosted: commentResult.posted,
      note: commentResult.reason ?? "Drift audit alert posted to Jira issue.",
    };
  }

  // Default: check-signoff-binding (used by both Rovo Agent and Atlassian MCP)
  const issueKey =
    typeof inputs.issueKey === "string" ? inputs.issueKey.trim() : "";
  const pageId =
    typeof inputs.pageId === "string" ? inputs.pageId.trim() : "";

  if (issueKey) {
    const seal = await getSealByIssueKey(issueKey);
    if (!seal) {
      return {
        bound: false,
        status: "UNBOUND",
        issueKey,
        message: `No Confluence approval seal is bound to ${issueKey}.`,
      };
    }
    return {
      bound: true,
      clearedToProceed: seal.status === "VERIFIED",
      issueKey: seal.issueKey,
      department: seal.department,
      approverName: seal.approverName,
      status: seal.status,
      sealedHash: seal.sealedHash,
      currentHash: seal.currentHash,
      deltas: seal.deltas,
      summary: seal.driftSummary,
    };
  }

  if (pageId) {
    const allSeals = await listAllSeals();
    const pageSeals = allSeals.filter((s) => s.pageId === pageId);
    const allVerified =
      pageSeals.length > 0 && pageSeals.every((s) => s.status === "VERIFIED");

    return {
      bound: pageSeals.length > 0,
      clearedToProceed: allVerified,
      pageId,
      boundApprovalCount: pageSeals.length,
      seals: pageSeals.map((s) => ({
        issueKey: s.issueKey,
        department: s.department,
        status: s.status,
        deltas: s.deltas,
      })),
    };
  }

  return getReadinessSummary();
}