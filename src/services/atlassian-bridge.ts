import api, { route } from "@forge/api";
import type { ApprovalSeal } from "../domain/types";

export interface LiveConfluencePage {
  pageId: string;
  title: string;
  spaceKey: string;
  version: number;
  storageValue: string;
}

export async function fetchConfluencePage(
  pageId: string
): Promise<LiveConfluencePage | null> {
  try {
    const res = await api
      .asApp()
      .requestConfluence(
        route`/wiki/api/v2/pages/${pageId}?body-format=storage`,
        {
          headers: { Accept: "application/json" },
        }
      );

    if (!res.ok) return null;
    const data = (await res.json()) as {
      id: string;
      title: string;
      spaceId?: string;
      version?: { number?: number };
      body?: { storage?: { value?: string } };
    };

    return {
      pageId: data.id,
      title: data.title,
      spaceKey: data.spaceId ?? "CONFLUENCE",
      version: data.version?.number ?? 1,
      storageValue: data.body?.storage?.value ?? "",
    };
  } catch {
    return null;
  }
}

export async function postDriftWarningComment(
  seal: ApprovalSeal
): Promise<{ posted: boolean; reason?: string }> {
  if (seal.status !== "DRIFTED") {
    return { posted: false, reason: "Seal is currently VERIFIED." };
  }

  const deltaLines = seal.deltas.map(
    (d) => `• ${d.label}: "${d.before}" → "${d.after}" (${d.deltaSummary})`
  );

  const commentText = [
    `[Tether Sign-Off Alert] Prior ${seal.department} approval by ${seal.approverName} is now DRIFTED due to material edits on Confluence page "${seal.pageTitle}" (v${seal.pageVersionAtSignOff} → v${seal.currentPageVersion}):`,
    ...deltaLines,
    `Sealed Hash: ${seal.sealedHash} | Live Hash: ${seal.currentHash}. Re-verification required before launch/execution.`,
  ].join("\n");

  try {
    const res = await api
      .asApp()
      .requestJira(route`/rest/api/3/issue/${seal.issueKey}/comment`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          body: {
            type: "doc",
            version: 1,
            content: [
              {
                type: "paragraph",
                content: [{ type: "text", text: commentText }],
              },
            ],
          },
        }),
      });

    if (!res.ok) {
      return {
        posted: false,
        reason: `Jira API returned status ${res.status}`,
      };
    }

    return { posted: true };
  } catch (err) {
    return {
      posted: false,
      reason: err instanceof Error ? err.message : "Jira comment call failed",
    };
  }
}