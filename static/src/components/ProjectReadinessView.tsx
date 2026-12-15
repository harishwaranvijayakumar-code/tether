import { invoke } from "@forge/bridge";
import { useCallback, useEffect, useState } from "react";
import type { ApprovalSeal, ProjectReadinessSummary } from "../types";

const TYPO_EDIT_SPEC = [
  "Executive Summary: Updated copy with typo fixes and formatting polish for Q4 enterprise review!",
  "| Deal Amount | $80,000 |",
  "| Vendor Scope | US-only SOC2 |",
  "| Launch Date | Dec 22, 2026 |",
  "CLAUSE: Sub-processors restricted to US-East audited regions.",
].join("\n");

const MATERIAL_DRIFT_SPEC = [
  "Executive Summary: Expanded multi-region enterprise rollout.",
  "| Deal Amount | $165,000 |",
  "| Vendor Scope | EU PII + Sub-processor |",
  "| Launch Date | Dec 15, 2026 |",
  "CLAUSE: Sub-processors expanded to EU-Central and US-East regions.",
].join("\n");

export function ProjectReadinessView() {
  const [summary, setSummary] = useState<ProjectReadinessSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [specDraft, setSpecDraft] = useState(MATERIAL_DRIFT_SPEC);
  const [lastEventNote, setLastEventNote] = useState<string>("");

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await invoke<ProjectReadinessSummary>("getReadinessDashboard", {});
      setSummary(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const handleSeedWorkspace = async () => {
    setBusy(true);
    try {
      const seeded = await invoke<ProjectReadinessSummary>("seedDemoWorkspace", {});
      setSummary(seeded);
      setLastEventNote(
        "Seeded Q4 Enterprise Launch scenario: LEGAL-14, FIN-29, and SEC-07 bound to Confluence spec v1 ($80,000 | US-only SOC2 | Dec 22, 2026)."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSimulateEdit = async (rawBody: string, label: string) => {
    setBusy(true);
    try {
      const currentVersion = summary?.specs[0]?.version ?? 1;
      const pageId = summary?.specs[0]?.pageId ?? "conf-spec-901";
      const pageTitle =
        summary?.specs[0]?.pageTitle ?? "Q4 Enterprise Cloud Vendor & Launch Terms";

      const result = await invoke<{
        materialDriftTriggered: boolean;
        affectedSeals: ApprovalSeal[];
      }>("simulateSpecMutation", {
        pageId,
        pageTitle,
        version: currentVersion + 1,
        rawBody,
        updatedBy: "Sales Deal Desk",
      });

      await refresh();
      setLastEventNote(
        result.materialDriftTriggered
          ? `${label}: Material drift detected! Invalidated ${result.affectedSeals.length} bound Jira sign-offs.`
          : `${label}: Non-material edit ignored—SHA-256 term hash unchanged, all approvals remain VERIFIED.`
      );
    } finally {
      setBusy(false);
    }
  };

  const handleReverify = async (seal: ApprovalSeal) => {
    setBusy(true);
    try {
      await invoke("sealApproval", {
        issueKey: seal.issueKey,
        projectKey: seal.projectKey,
        issueSummary: seal.issueSummary,
        department: seal.department,
        approverName: seal.approverName,
        approverAccountId: seal.approverAccountId,
        pageId: seal.pageId,
      });
      await refresh();
      setLastEventNote(
        `Re-verified ${seal.issueKey} (${seal.department}) against live Confluence spec v${seal.currentPageVersion}.`
      );
    } finally {
      setBusy(false);
    }
  };

  if (loading && !summary) {
    return <div className="app-shell muted">Loading Tether Cross-Silo Readiness...</div>;
  }

  const isCleared = summary?.overallVerdict === "CLEARED";

  return (
    <div className="app-shell">
      <div className="card">
        <div className="header-row">
          <div>
            <div className="brand-title">
              <span className="brand-mark">T</span>
              <span>Tether — Cross-App Sign-Off & Drift Ledger</span>
            </div>
            <div className="muted" style={{ marginTop: 4 }}>
              Cryptographic state binding between Confluence specifications and Jira
              approvals.
            </div>
          </div>

          <div className="btn-row" style={{ marginTop: 0 }}>
            <span
              className={`badge ${isCleared ? "badge-verified" : "badge-drifted"}`}
            >
              {summary && summary.totalSeals > 0
                ? isCleared
                  ? "Cleared to Ship"
                  : "Blocked — Approval Drift"
                : "Awaiting Bound Seals"}
            </span>
            <button
              className="btn btn-primary"
              disabled={busy}
              onClick={() => void handleSeedWorkspace()}
            >
              {busy ? "Working..." : "Load Enterprise Launch Demo"}
            </button>
          </div>
        </div>

        {lastEventNote && (
          <div
            className={`alert-banner ${
              lastEventNote.includes("Invalidated")
                ? "alert-drifted"
                : "alert-verified"
            }`}
          >
            {lastEventNote}
          </div>
        )}
      </div>

      <div className="metrics-grid">
        <div className="metric-tile">
          <div className="metric-label">Bound Jira Approvals</div>
          <div className="metric-value">{summary?.totalSeals ?? 0}</div>
        </div>
        <div className="metric-tile">
          <div className="metric-label">Verified Parity</div>
          <div className="metric-value" style={{ color: "#164b35" }}>
            {summary?.verifiedCount ?? 0}
          </div>
        </div>
        <div className="metric-tile">
          <div className="metric-label">Drifted (Invalidated)</div>
          <div className="metric-value" style={{ color: "#ae2e24" }}>
            {summary?.driftedCount ?? 0}
          </div>
        </div>
        <div className="metric-tile">
          <div className="metric-label">Typo Edits Ignored</div>
          <div className="metric-value">{summary?.nonMaterialEditsIgnored ?? 0}</div>
        </div>
      </div>

      <div className="card">
        <div className="header-row">
          <strong>Department Sign-Off Seals</strong>
          <span className="muted">
            Ask Rovo: <em>"Which sign-offs drifted after Confluence edits?"</em>
          </span>
        </div>

        {!summary || summary.seals.length === 0 ? (
          <p className="muted" style={{ marginTop: 10 }}>
            No approval seals indexed yet. Click{" "}
            <strong>Load Enterprise Launch Demo</strong> above to populate Legal, Finance,
            and InfoSec seals bound to a Confluence specification.
          </p>
        ) : (
          <table className="terms-table">
            <thead>
              <tr>
                <th>Jira Issue</th>
                <th>Department & Approver</th>
                <th>Confluence Spec</th>
                <th>Term Hash (Signed → Live)</th>
                <th>Status & Drift Diff</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {summary.seals.map((seal) => {
                const drifted = seal.status === "DRIFTED";
                return (
                  <tr key={seal.sealId} className={drifted ? "row-drifted" : ""}>
                    <td>
                      <strong>{seal.issueKey}</strong>
                      <div className="muted">{seal.issueSummary}</div>
                    </td>
                    <td>
                      <span className="badge badge-dept">{seal.department}</span>
                      <div style={{ marginTop: 4 }}>{seal.approverName}</div>
                    </td>
                    <td>
                      <strong>{seal.pageTitle}</strong>
                      <div className="muted">
                        Signed v{seal.pageVersionAtSignOff} · Live v
                        {seal.currentPageVersion}
                      </div>
                    </td>
                    <td>
                      <span className="hash-pill">{seal.sealedHash}</span>
                      <div style={{ marginTop: 4 }}>
                        <span className="hash-pill">{seal.currentHash}</span>
                      </div>
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          drifted ? "badge-drifted" : "badge-verified"
                        }`}
                      >
                        {seal.status}
                      </span>
                      <div style={{ marginTop: 4 }}>{seal.driftSummary}</div>
                      {seal.deltas.map((d) => (
                        <div key={d.field}>
                          <span className="delta-tag">
                            {d.label}: {d.before} → {d.after} ({d.deltaSummary})
                          </span>
                        </div>
                      ))}
                    </td>
                    <td>
                      <button
                        className={`btn ${drifted ? "btn-primary" : ""}`}
                        disabled={busy}
                        onClick={() => void handleReverify(seal)}
                      >
                        {drifted ? "Re-Verify" : "Confirm"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <div className="card">
        <div className="header-row">
          <strong>Confluence Spec Edit Simulator (Live Drift Proof)</strong>
          <span className="muted">
            Tests the same deterministic trigger used by{" "}
            <code>avi:confluence:updated:page</code>
          </span>
        </div>

        <div className="btn-row">
          <button
            className="btn"
            disabled={busy}
            onClick={() =>
              void handleSimulateEdit(TYPO_EDIT_SPEC, "Harmless Typo & Copy Edit")
            }
          >
            1. Simulate Typo / Copy Edit (Stays VERIFIED)
          </button>
          <button
            className="btn btn-danger"
            disabled={busy}
            onClick={() =>
              void handleSimulateEdit(
                MATERIAL_DRIFT_SPEC,
                "Material Term Edit ($80K → $165K, EU PII, -7d)"
              )
            }
          >
            2. Simulate Material Drift ($80K → $165K + EU PII)
          </button>
        </div>

        <div style={{ marginTop: 10 }}>
          <label className="metric-label">Custom Confluence Spec Payload</label>
          <textarea
            className="textarea"
            value={specDraft}
            onChange={(e) => setSpecDraft(e.target.value)}
          />
          <div className="btn-row">
            <button
              className="btn btn-primary"
              disabled={busy}
              onClick={() =>
                void handleSimulateEdit(specDraft, "Custom Confluence Publish")
              }
            >
              Publish Custom Spec Revision
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}