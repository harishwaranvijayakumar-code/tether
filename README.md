# Tether — Cryptographic Cross-Product Sign-Off Governance for Confluence, Jira & Rovo

[![Codegeist 2026](https://img.shields.io/badge/Codegeist_2026-Atlassian_Forge-0052CC?style=for-the-badge&logo=atlassian&logoColor=white)](https://github.com/harishwaranvijayakumar-code/tether)
[![Runs on Atlassian](https://img.shields.io/badge/Runs_on_Atlassian-Eligible_(Zero_Egress)-2ea44f?style=for-the-badge&logo=atlassian&logoColor=white)](https://github.com/harishwaranvijayakumar-code/tether#security--zero-egress-architecture)
[![Forge Runtime](https://img.shields.io/badge/Forge_Runtime-nodejs24.x-2ea44f?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://github.com/harishwaranvijayakumar-code/tether)
[![Forge Lint](https://img.shields.io/badge/Forge_Lint-Passing-2ea44f?style=for-the-badge&logo=atlassian&logoColor=white)](https://github.com/harishwaranvijayakumar-code/tether)
![Frontend](https://img.shields.io/badge/Frontend-React_%2B_Vite_Custom_UI-fe7d37)
![Backend](https://img.shields.io/badge/Backend-%40forge%2Fkvs_%2B_node%3Acrypto-333333)
![AI & MCP](https://img.shields.io/badge/Rovo-Agent_%2B_MCP_Server-0052CC)
![Top Language](https://img.shields.io/github/languages/top/harishwaranvijayakumar-code/tether?color=007ec6)
![Code Size](https://img.shields.io/github/languages/code-size/harishwaranvijayakumar-code/tether?label=code%20size&color=2ea44f)

**Build with context. Ship with confidence.** **Tether** establishes a cryptographic handshake between Confluence specifications and Jira departmental sign-offs—binding Legal, Finance, Security, and Engineering approvals to structured commercial terms via `SHA-256` parity seals, ignoring non-material prose edits to eliminate alert fatigue, automatically invalidating drifted approvals upon material mutations, and auditing launch readiness through **Atlassian Rovo** and **MCP**.

---

## Codegeist 2026 Submission Overview

| Submission Dimension | Tether Implementation |
| :--- | :--- |
| **Hackathon Track** | **Apps for Business Teams** (Cross-Functional Legal, Finance, Security & Release Sign-Off Governance) |
| **Bonus Track: Best Rovo Agent** | **`Tether Auditor` (`rovo:agent`)** equipped with three typed Forge actions (`check-signoff-binding`, `list-drifted-gates`, `flag-drifted-issue`) |
| **Bonus Track: Best Atlassian MCP** | **`Tether Sign-Off MCP` (`rovo:mcp`)** exposing read-only cross-product sign-off parity tools over Atlassian MCP |
| **Runs on Atlassian Eligibility** | **100% Native Forge (`nodejs24.x`)** — zero external network egress (`external.fetch` omitted), site-isolated `@forge/kvs` storage |
| **Atlassian Extension Surfaces** | `jira:issuePanel` · `jira:projectPage` · `confluence:contentBylineItem` · `rovo:agent` · `rovo:mcp` · `avi:confluence:updated:page` |
| **Source & Installation** | [GitHub Repository](https://github.com/harishwaranvijayakumar-code/tether) · Distribution link available via Atlassian Developer Console (Confluence & Jira) |

---

## 1. Problem Statement: Silent Approval Drift vs. Webhook Alert Fatigue

Enterprise product launches, vendor procurements, and compliance sign-offs depend on a fragile cross-product boundary:

1. **Specifications Live in Confluence:** Commercial terms (**Deal Amount**, **Vendor Scope**, **Launch Date**) are authored and updated collaboratively in Confluence pages.
2. **Approvals Live in Jira:** Formal department sign-offs (Legal, Finance, Security, Engineering) are recorded in Jira issues.

Once a Jira reviewer signs off, the underlying Confluence specification remains mutable. A post-approval change to contract value, data-residency scope, or target launch date silently invalidates the basis of the Jira approval—while the Jira ticket still displays **"Approved"** with no automated alert, audit trail, or release gate block. Conversely, naive page-update watchers that fire alerts on every punctuation, whitespace, or typo fix create severe alert fatigue, training teams to ignore compliance notifications altogether.

---

## 2. How Tether Works: Cryptographic Term Sealing

Tether resolves cross-product approval drift through four deterministic guarantees:

1. **Canonical Term Extraction & Normalization:** Parses structured specification tables and key-value rows directly from Confluence Storage Format XHTML (`/wiki/api/v2/pages/{id}?body-format=storage`), normalizing key names, whitespace, currency formatting, and casing before sorting keys lexicographically.
2. **Deterministic `SHA-256` Sign-Off Sealing:** Computes a canonical digest via Node.js native `node:crypto` (`createHash('sha256')`) at the moment of Jira sign-off and persists the immutable baseline seal and captured term snapshot in Forge Key-Value Storage (`@forge/kvs`).
3. **Zero-Alert-Fatigue Typo Immunity:** Subscribes to `avi:confluence:updated:page`. Non-material prose edits, typo fixes, and formatting adjustments produce an identical canonical `SHA-256` digest—preserving **`VERIFIED`** parity with zero notification noise.
4. **Instant Material Drift Invalidation:** When **Deal Amount**, **Vendor Scope**, or **Launch Date** changes after sign-off, the live digest diverges from the sealed digest—immediately flipping the seal to **`DRIFTED`**, computing exact before/after field deltas, updating the Confluence page byline, blocking the Jira project release gate, and posting an automated `[Tether Sign-Off Alert]` audit comment to the Jira issue.

---

## 3. Cross-Product Atlassian Cloud Surfaces

Tether delivers native, bi-directional context across four Atlassian Cloud extension points from a unified React + Vite Custom UI bundle (`main-ui`):

| Extension Module | Surface Name | Target Persona | Key Capabilities |
| :--- | :--- | :--- | :--- |
| **`jira:issuePanel`** | **Tether Sign-Off Seal** | Issue Reviewers & Approvers | Displays `UNBOUND` / `VERIFIED` / `DRIFTED` status, linked Confluence spec, truncated signed vs. live `SHA-256` digests, captured term snapshot, exact field-level drift deltas, and **Bind & Seal** / **Re-Verify** actions. |
| **`jira:projectPage`** | **Tether Readiness** | Release & Program Leads | Executive launch gate (`READY FOR LAUNCH` vs. `BLOCKED — APPROVAL DRIFT`), aggregate KPIs (bound seals, verified parity, drifted seals, ignored typo edits), department sign-off ledger, and one-click **Load Enterprise Launch Demo** seeder. |
| **`confluence:contentBylineItem`** | **Tether Bound Approvals** | Specification Authors | Surfaces every Jira approval bound to the active Confluence page directly beneath the page title with real-time parity badges and hash comparisons so editors see downstream approval impact before/after editing. |
| **`rovo:agent` & `rovo:mcp`** | **Tether Auditor & MCP** | Release Managers & AI Workflows | Conversational compliance auditing in Rovo Chat (`check-signoff-binding`, `list-drifted-gates`, `flag-drifted-issue`) plus read-only MCP tool exposure via `rovo:mcp`. |

---

## 4. Technical Architecture & Data Flow

Tether enforces a strict zero-egress, single-bundle Forge architecture with clean separation between Custom UI presentation, backend resolver/trigger/Rovo orchestration, and cryptographic governance logic:

```mermaid
flowchart TD
    Spec["Confluence Specification Page<br/>(Deal Amount · Vendor Scope · Launch Date)"] -->|"1. Fetch Storage XHTML (REST v2)"| Norm["Term Extractor & Canonicalizer<br/>(Sorted Key-Value JSON)"]
    Norm -->|"2. Compute Digest"| Hash["node:crypto SHA-256 Seal<br/>(f7ac198ec3929c24...)"]
    Hash -->|"Persist Immutable Baseline"| KVS[("@forge/kvs Site Storage<br/>seal:&lt;issueKey&gt; · page-index:&lt;pageId&gt;")]

    Spec -->|"3. Page Edited (avi:confluence:updated:page)"| Trigger["Forge Event Trigger<br/>(tether-trigger-fn)"]
    Trigger -->|"4. Recompute Live Digest & Compare"| KVS

    KVS -->|"Digest Match (Typo / Prose Edit)"| Verified["Status: VERIFIED<br/>Parity Maintained · Zero Alert Noise"]
    KVS -->|"Digest Mismatch (Material Mutation)"| Drifted["Status: DRIFTED<br/>Field Deltas · Jira Audit Comment · Release Gate Blocked"]
    Drifted --> Rovo["Tether Auditor (rovo:agent & rovo:mcp)<br/>Conversational Audit & Flagging"]
```

### Runtime Entry Points (`src/index.ts`)
* **`tether-resolver`:** Handles `@forge/bridge` Custom UI invocations (`bindSeal`, `reverifyIssue`, `getIssueSeal`, `getPageBindings`, `getProjectLedger`, `seedDemoLedger`).
* **`tether-trigger-fn`:** Processes `avi:confluence:updated:page` events asynchronously, resolving reverse page-to-issue indexes (`page-index:<pageId>`) to re-verify every Jira seal bound to the modified page.
* **`tether-rovo-fn`:** Executes typed Rovo Agent and MCP actions (`check-signoff-binding`, `list-drifted-gates`, `flag-drifted-issue`).

---

## 5. 2-Minute Judge Evaluation Walkthrough

Judges can validate the complete end-to-end cross-product workflow in under two minutes:

1. **Instant Executive Sandbox (`Tether Readiness`):**
   * Open any Jira project and select **Tether Readiness** in the left navigation bar.
   * Click **Load Enterprise Launch Demo** to populate realistic multi-department sign-offs across `VERIFIED` and `DRIFTED` states and observe the executive launch gate (`BLOCKED — APPROVAL DRIFT`).
2. **Bind a Live Confluence Spec to a Jira Issue (`Tether Sign-Off Seal`):**
   * Create a Confluence page with a 2-column table defining `Deal Amount: $80,000`, `Vendor Scope: US-only SOC2`, and `Launch Date: Dec 22, 2026`, then copy the numeric Page ID from its URL.
   * Open a Jira issue, expand **Tether Sign-Off Seal**, paste the Page ID, and click **Bind & Seal Current Spec Terms**. Confirm **`VERIFIED PARITY`** in both Jira and the Confluence **Tether Bound Approvals** page byline.
3. **Verify Typo Immunity vs. Material Drift Detection:**
   * **Non-Material Edit:** Fix a typo or edit body prose on the Confluence page and publish. Tether re-hashes the canonical terms, confirms an identical `SHA-256` digest, and preserves **`VERIFIED`** status with zero alert noise.
   * **Material Mutation:** Change `Deal Amount` from `$80,000` to `$165,000` and publish. Tether immediately flips the Jira seal to **`DRIFTED — RE-APPROVAL NEEDED`**, updates the Confluence byline warning, and posts a `[Tether Sign-Off Alert]` comment with exact before/after field diffs on the Jira ticket.
4. **Audit via Rovo (`Tether Auditor`):**
   * Open **Ask Rovo**, select **Tether Auditor**, and ask: *"Which sign-offs drifted after Confluence edits, and what changed?"* or *"Audit LAUNCH-1 and flag any drifted tickets with the exact Deal Amount diff."*

---

## 6. Security, Least-Privilege Scopes & Privacy Policy

### Least-Privilege `manifest.yml` Scopes

Tether declares zero external domains (`external.fetch` is absent from `manifest.yml`) and requests only the minimum scopes required for first-party Jira and Confluence governance:

| Forge Scope | Governance Purpose |
| :--- | :--- |
| `storage:app` | Persist cryptographic sign-off seals, Confluence-to-Jira reverse indexes, and project readiness ledgers inside site-isolated `@forge/kvs`. |
| `read:jira-work` | Fetch Jira issue summaries, project keys, and metadata when binding seals or assembling the project release ledger. |
| `write:jira-work` | Post structured `[Tether Sign-Off Alert]` audit comments via `/rest/api/3/issue/{issueKey}/comment` when drift is detected automatically or via Rovo. |
| `read:jira-user` | Resolve authenticated reviewer account identifiers and display names when sealing approvals. |
| `read:confluence-content.all`, `read:confluence-content.summary`, `read:confluence-props`, `read:page:confluence`, `read:space:confluence` | Fetch Confluence page titles, versions, and storage-format XHTML bodies via `/wiki/api/v2/pages/{id}?body-format=storage` to extract commercial terms during sealing, re-verification, and background page-update triggers. |

### Zero-Egress Privacy Policy (Effective December 2026)
* **100% Runs on Atlassian Architecture:** All HTML parsing, canonicalization, `SHA-256` hashing, and state persistence execute strictly inside Atlassian's Forge runtime boundary. Tether makes zero outbound HTTP requests to third-party servers, external databases, or external AI endpoints.
* **Tenant & Site Isolation:** All `@forge/kvs` keys (`seal:<issueKey>`, `page-index:<pageId>`) are partitioned per Atlassian Cloud site installation.
* **Data Retention & Deletion:** Stored governance seals persist in site-scoped `@forge/kvs` only while Tether is installed; uninstalling the app removes access to app storage under Atlassian Forge data lifecycle policies.
* **Operational Logging:** Forge runtime logs capture only operational execution metadata (invocation status, drift outcomes, error diagnostics) on Atlassian infrastructure and never transmit customer data externally.

---

## 7. Installation & Local Development

### Prerequisites
* **Node.js:** `v22.x` or `v24.x` (matching Forge runtime `nodejs24.x`)
* **npm:** `v10+`
* **Atlassian Forge CLI:** `npm install -g @forge/cli` authenticated via `forge login`
* **Atlassian Cloud Site:** Jira Cloud + Confluence Cloud site (or a Rovo-enabled Enterprise developer site via `forge site provision`)

### Production Build & Install

```bash
# 1. Clone the repository
git clone [https://github.com/harishwaranvijayakumar-code/tether.git](https://github.com/harishwaranvijayakumar-code/tether.git)
cd tether

# 2. Install root and Custom UI dependencies
npm install
npm --prefix static install

# 3. Register app (if deploying to your own Atlassian Developer Console)
forge register

# 4. Build the Custom UI bundle (static/dist/) and validate manifest/code
npm run build:ui
forge lint

# 5. Deploy to production
forge deploy -e production

# 6. Install onto Jira and Confluence (select Jira first, then Confluence)
forge install -e production
forge install -e production
```

### Local Tunnel Development

```bash
npm run build:ui
forge deploy -e development
forge install -e development
forge tunnel
```

---

## 8. Repository Structure

```text
tether/
├── manifest.yml                    # Forge modules, triggers, Rovo agent, MCP tools, scopes & resources
├── package.json                    # Root build scripts and Forge backend dependencies
├── tsconfig.json                   # TypeScript compiler configuration for Forge backend
├── README.md                       # Codegeist 2026 documentation, architecture & privacy policy
├── src/
│   ├── index.ts                    # Entry points for Custom UI resolver, Confluence trigger & Rovo actions
│   ├── governance/                 # Canonical term extraction, normalization & SHA-256 hashing
│   ├── services/                   # Cross-product Jira/Confluence REST clients & drift evaluation
│   └── storage/                    # @forge/kvs seal persistence & page/project reverse indexes
└── static/
    ├── package.json                # React + Vite frontend dependencies
    ├── vite.config.ts              # Custom UI Vite build configuration
    ├── public/
    │   └── tether-icon.svg         # Bundled SVG module icon (resource:main-ui;tether-icon.svg)
    └── src/
        ├── App.tsx                 # Module context router (Issue Panel, Project Page, Byline)
        └── components/             # UI views for Sign-Off Seal, Readiness Ledger & Bound Approvals
```

---

## Contributing & License

* **Contributing:** Fork the repository, create a feature branch (`git checkout -b feature/governance-enhancement`), verify with `npm run build:ui` and `forge lint`, and open a Pull Request.
* **License:** Distributed for open inspection and evaluation under the **Codegeist 2026** submission guidelines.
