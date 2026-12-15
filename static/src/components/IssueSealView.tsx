import { invoke } from "@forge/bridge";
import { useCallback, useEffect, useState } from "react";
import type { ApprovalSeal, DepartmentRole } from "../types";

interface IssueSealViewProps {
  issueKey: string;
}

export function IssueSealView({ issueKey }: IssueSealViewProps) {
  const activeKey = issueKey || "LEGAL-14";
  const [seal, setSeal] = useState<ApprovalSeal | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [department, setDepartment] = useState<DepartmentRole>("Legal");
  const [approverName, setApproverName] = useState("Meera Nair (Senior Counsel)");
  const [pageId, setPageId] = useState("conf-spec-901");

  const loadSeal = useCallback(async () => {
    setLoading(true);
    try {
      const res = await invoke<{ issueKey: string; seal: ApprovalSeal | null }>(
        "getIssueSeal",
        { issueKey: activeKey }
      );
      setSeal(res.seal);
    } finally {
      setLoading(false);
    }
  }, [activeKey]);

  useEffect(() => {
    void loadSeal();
  }, [loadSeal]);

  const handleSealOrReverify = async () => {
    setBusy(true);
    try {
      const projectKey = activeKey.split("-")[0] || "LAUNCH";
      const res = await invoke<{ ok: boolean; seal: ApprovalSeal }>(
        "sealApproval",
        {
          issueKey: activeKey,
          projectKey,
          issueSummary: seal?.issueSummary ?? `${department} Sign-Off (${activeKey})`,
          department: seal?.department ?? department,
          approverName: seal?.approverName ?? approverName,
          pageId: seal?.pageId ?? pageId,
          rawBody:
            "| Deal Amount | $80,000 |\n| Vendor Scope | US-only SOC2 |\n| Launch Date | Dec 22, 2026 |\nCLAUSE: Sub-processors restricted to US-East audited regions.",
        }
      );
      setSeal(res.seal);
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <div className="compact-shell muted">Checking Tether sign-off seal...</div>;
  }

  if (!seal) {
    return (
      <div className="compact-shell">
        <div className="card">
          <div className="header-row">
            <span className="brand-title">
              <span className="brand-mark">T</span> Tether Seal ({activeKey})
            </span>
            <span className="badge badge-unbound">Unbound</span>
          </div>
          <p className="muted" style={{ marginTop: 8 }}>
            Bind this Jira approval to a Confluence specification so any post-approval edit to{" "}
            <strong>Deal Amount</strong>, <strong>Vendor Scope</strong>, or{" "}
            <strong>Launch Date</strong> invalidates the seal automatically.
          </p>
          <div className="form-grid">
            <div>
              <label className="metric-label">Department</label>
              <select
                className="select"
                value={department}
                onChange={(e) => setDepartment(e.target.value as DepartmentRole)}
              >
                <option value="Legal">Legal</option>
                <option value="Finance">Finance</option>
                <option value="InfoSec">InfoSec</option>
                <option value="GTM Ops">GTM Ops</option>
                <option value="Procurement">Procurement</option>
              </select>
            </div>
            <div>
              <label className="metric-label">Approver</label>
              <input
                className="input"
                value={approverName}
                onChange={(e) => setApproverName(e.target.value)}
              />
            </div>
            <div>
              <label className="metric-label">Confluence Page ID</label>
              <input
                className="input"
                value={pageId}
                onChange={(e) => setPageId(e.target.value)}
              />
            </div>
          </div>
          <div className="btn-row">
            <button
              className="btn btn-primary"
              disabled={busy}
              onClick={() => void handleSealOrReverify()}
            >
              {busy ? "Sealing..." : "Bind & Seal Current Spec Terms"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isDrifted = seal.status === "DRIFTED";
  const amountChanged = seal.deltas.find((d) => d.field === "dealAmount");
  const scopeChanged = seal.deltas.find((d) => d.field === "vendorScope");
  const dateChanged = seal.deltas.find((d) => d.field === "launchDate");

  return (
    <div className="compact-shell">
      <div className="card">
        <div className="header-row">
          <div className="brand-title">
            <span className="brand-mark">T</span>
            <span>{seal.issueKey}</span>
            <span className="badge badge-dept">{seal.department}</span>
          </div>
          <span
            className={`badge ${
              isDrifted ? "badge-drifted" : "badge-verified"
            }`}
          >
            {isDrifted ? "Drifted — Re-Approval Needed" : "Verified Parity"}
          </span>
        </div>

        <div className="muted" style={{ marginTop: 6 }}>
          Bound to <strong>{seal.pageTitle}</strong> (v{seal.pageVersionAtSignOff} → v
          {seal.currentPageVersion}) · Signed by <strong>{seal.approverName}</strong>
        </div>

        <div className="btn-row" style={{ alignItems: "center" }}>
          <span className="hash-pill">Signed SHA: {seal.sealedHash}</span>
          <span className="hash-pill">Live SHA: {seal.currentHash}</span>
          <span className="muted">
            Non-material edits ignored: <strong>{seal.nonMaterialEditCount}</strong>
          </span>
        </div>

        <div
          className={`alert-banner ${
            isDrifted ? "alert-drifted" : "alert-verified"
          }`}
        >
          {seal.driftSummary}
        </div>

        <table className="terms-table">
          <thead>
            <tr>
              <th>Bound Term</th>
              <th>Signed Snapshot</th>
              <th>Live Confluence Spec</th>
            </tr>
          </thead>
          <tbody>
            <tr className={amountChanged ? "row-drifted" : ""}>
              <td>
                <strong>Deal Amount</strong>
              </td>
              <td>{seal.sealedTerms.dealAmountRaw}</td>
              <td>
                {seal.currentTerms.dealAmountRaw}
                {amountChanged && (
                  <div>
                    <span className="delta-tag">{amountChanged.deltaSummary}</span>
                  </div>
                )}
              </td>
            </tr>
            <tr className={scopeChanged ? "row-drifted" : ""}>
              <td>
                <strong>Vendor Scope</strong>
              </td>
              <td>{seal.sealedTerms.vendorScope}</td>
              <td>
                {seal.currentTerms.vendorScope}
                {scopeChanged && (
                  <div>
                    <span className="delta-tag">{scopeChanged.deltaSummary}</span>
                  </div>
                )}
              </td>
            </tr>
            <tr className={dateChanged ? "row-drifted" : ""}>
              <td>
                <strong>Launch Date</strong>
              </td>
              <td>{seal.sealedTerms.launchDateRaw}</td>
              <td>
                {seal.currentTerms.launchDateRaw}
                {dateChanged && (
                  <div>
                    <span className="delta-tag">{dateChanged.deltaSummary}</span>
                  </div>
                )}
              </td>
            </tr>
          </tbody>
        </table>

        <div className="btn-row">
          <button
            className="btn btn-primary"
            disabled={busy}
            onClick={() => void handleSealOrReverify()}
          >
            {busy
              ? "Updating Seal..."
              : isDrifted
              ? "Re-Verify & Re-Seal Live Terms"
              : "Refresh & Confirm Seal"}
          </button>
          <button className="btn" disabled={busy} onClick={() => void loadSeal()}>
            Reload State
          </button>
        </div>
      </div>
    </div>
  );
}