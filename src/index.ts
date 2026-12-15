import Resolver from "@forge/resolver";
import type { DepartmentRole } from "./domain/types";
import { executeTetherAction } from "./rovo/actions";
import {
  fetchConfluencePage,
  postDriftWarningComment,
} from "./services/atlassian-bridge";
import {
  createOrVerifySeal,
  getReadinessSummary,
  getSealByIssueKey,
  listAllSeals,
  seedEnterpriseLaunchScenario,
  upsertConfluenceSpec,
} from "./storage/seal-store";

const resolver = new Resolver();

async function syncLiveConfluencePage(
  pageId: string,
  actor = "Confluence Live Sync"
) {
  if (!/^\d+$/.test(pageId)) return null;
  const livePage = await fetchConfluencePage(pageId);
  if (!livePage) return null;

  await upsertConfluenceSpec({
    pageId: livePage.pageId,
    pageTitle: livePage.title,
    spaceKey: livePage.spaceKey,
    version: livePage.version,
    rawBody: livePage.storageValue,
    updatedBy: actor,
  });

  return livePage;
}

resolver.define("getReadinessDashboard", async ({ payload }) => {
  const projectKey =
    typeof payload?.projectKey === "string" ? payload.projectKey : undefined;
  return getReadinessSummary(projectKey);
});

resolver.define("getIssueSeal", async ({ payload, context }) => {
  const ctxIssueKey = (
    context?.extension as { issue?: { key?: string } } | undefined
  )?.issue?.key;
  const issueKey =
    typeof payload?.issueKey === "string" ? payload.issueKey : ctxIssueKey ?? "";
  const existing = await getSealByIssueKey(issueKey);
  if (existing) {
    await syncLiveConfluencePage(existing.pageId);
  }
  const seal = await getSealByIssueKey(issueKey);
  return { issueKey, seal };
});

resolver.define("getPageBindings", async ({ payload, context }) => {
  const ctxPageId = (
    context?.extension as { content?: { id?: string } } | undefined
  )?.content?.id;
  const pageId =
    typeof payload?.pageId === "string" ? payload.pageId : ctxPageId ?? "";
  if (pageId) {
    await syncLiveConfluencePage(pageId);
  }
  const seals = await listAllSeals();
  return {
    pageId,
    boundSeals: seals.filter((s) => s.pageId === pageId),
  };
});

resolver.define("sealApproval", async ({ payload }) => {
  const department = (payload?.department as DepartmentRole) ?? "Legal";
  const pageId = String(payload?.pageId ?? "conf-spec-901").trim();
  const approverName = String(payload?.approverName ?? "Meera Nair (Legal)");
  const livePage = await syncLiveConfluencePage(pageId, approverName);

  const seal = await createOrVerifySeal({
    issueKey: String(payload?.issueKey ?? "LEGAL-14"),
    projectKey: String(payload?.projectKey ?? "LAUNCH"),
    issueSummary: String(
      payload?.issueSummary ?? "Cross-Silo Governance Sign-Off"
    ),
    department,
    approverName,
    approverAccountId: String(payload?.approverAccountId ?? "acc-approver"),
    pageId,
    pageTitle:
      livePage?.title ??
      (typeof payload?.pageTitle === "string" ? payload.pageTitle : undefined),
    rawBody:
      livePage?.storageValue ??
      (typeof payload?.rawBody === "string" ? payload.rawBody : undefined),
  });
  return { ok: true, seal };
});

resolver.define("simulateSpecMutation", async ({ payload }) => {
  const pageId = String(payload?.pageId ?? "conf-spec-901");
  const version = Number(payload?.version ?? 2);
  const rawBody = String(payload?.rawBody ?? "");
  const pageTitle = String(
    payload?.pageTitle ?? "Q4 Enterprise Cloud Vendor & Launch Terms"
  );
  const updatedBy = String(payload?.updatedBy ?? "Sales Deal Desk");

  return upsertConfluenceSpec({
    pageId,
    pageTitle,
    spaceKey: "LEGAL",
    version,
    rawBody,
    updatedBy,
  });
});

resolver.define("seedDemoWorkspace", async () => {
  return seedEnterpriseLaunchScenario();
});

export const resolverHandler = resolver.getDefinitions();

export async function triggerHandler(event: {
  content?: { id?: string; title?: string; version?: { number?: number } };
  updatedBy?: { accountId?: string };
}) {
  const pageId = event.content?.id;
  if (!pageId) return;

  const livePage = await fetchConfluencePage(pageId);
  if (!livePage) return;

  const result = await upsertConfluenceSpec({
    pageId: livePage.pageId,
    pageTitle: livePage.title,
    spaceKey: livePage.spaceKey,
    version: livePage.version,
    rawBody: livePage.storageValue,
    updatedBy: event.updatedBy?.accountId ?? "Confluence Editor",
  });

  if (result.materialDriftTriggered) {
    for (const seal of result.affectedSeals) {
      if (seal.status === "DRIFTED") {
        await postDriftWarningComment(seal);
      }
    }
  }
}

export async function rovoActionHandler(payload: Record<string, unknown>) {
  return executeTetherAction(payload);
}