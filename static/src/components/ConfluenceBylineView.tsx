import { invoke } from "@forge/bridge";
import { useEffect, useState } from "react";
import type { ApprovalSeal } from "../types";

interface ConfluenceBylineViewProps {
  pageId: string;
}

export function ConfluenceBylineView({ pageId }: ConfluenceBylineViewProps) {
  const activePageId = pageId || "conf-spec-901";
  const [seals, setSeals] = useState<ApprovalSeal[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    invoke<{ pageId: string; boundSeals: ApprovalSeal[] }>("getPageBindings", {
      pageId: activePageId,
    })
      .then((res) => {
        if (mounted) setSeals(res.boundSeals ?? []);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [activePageId]);

  if (loading) {
    return <div className="compact-shell muted">Loading bound Jira approvals...</div>;
  }

  const driftedCount = seals.filter((s) => s.status === "DRIFTED").length;

  return (
    <div className="compact-shell">
      <div className="card">
        <div className="header-row">
          <span className="brand-title">
            <span className="brand-mark">T</span> Tether Bound Jira Approvals
          </span>
          <span
            className={`badge ${
              seals.length === 0
                ? "badge-unbound"
                : driftedCount > 0
                ? "badge-drifted"
                : "badge-verified"
            }`}
          >
            {seals.length === 0
              ? "0 Bound Approvals"
              : driftedCount > 0
              ? `${driftedCount} Drifted`
              : `${seals.length} Verified`}
          </span>
        </div>

        <div className="alert-banner alert-warn">
          Editing <strong>Deal Amount</strong>, <strong>Vendor Scope</strong>, or{" "}
          <strong>Launch Date</strong> on this page will automatically invalidate bound
          Jira sign-offs. Typo and narrative edits are ignored.
        </div>

        {seals.length === 0 ? (
          <p className="muted" style={{ marginTop: 10 }}>
            No Jira sign-offs are currently bound to page <code>{activePageId}</code>.
          </p>
        ) : (
          <table className="terms-table">
            <thead>
              <tr>
                <th>Jira Ticket</th>
                <th>Department</th>
                <th>Approver</th>
                <th>Seal Status</th>
              </tr>
            </thead>
            <tbody>
              {seals.map((seal) => (
                <tr
                  key={seal.sealId}
                  className={seal.status === "DRIFTED" ? "row-drifted" : ""}
                >
                  <td>
                    <strong>{seal.issueKey}</strong>
                  </td>
                  <td>{seal.department}</td>
                  <td>{seal.approverName}</td>
                  <td>
                    <span
                      className={`badge ${
                        seal.status === "DRIFTED"
                          ? "badge-drifted"
                          : "badge-verified"
                      }`}
                    >
                      {seal.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}