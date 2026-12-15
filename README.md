# Tether

[![Forge Runtime](https://img.shields.io/badge/Forge_Runtime-nodejs24.x-2ea44f?logo=github&logoColor=white)](https://github.com/harishwaranvijayakumar-code/tether)
[![Node.js CI/CD](https://github.com/harishwaranvijayakumar-code/tether/actions/workflows/ci.yml/badge.svg)](https://github.com/harishwaranvijayakumar-code/tether/actions/workflows/ci.yml)
[![Security](https://img.shields.io/badge/security-zero_egress-7b42bc?logo=snyk&logoColor=white)](https://github.com/harishwaranvijayakumar-code/tether#privacy-policy)
[![Term Sealing](https://img.shields.io/badge/crypto-SHA--256-4c1)](https://github.com/harishwaranvijayakumar-code/tether)
[![Runs on Atlassian](https://img.shields.io/badge/Runs_on_Atlassian-eligible-0052CC?logo=atlassian&logoColor=white)](https://github.com/harishwaranvijayakumar-code/tether)

[![Forge Lint](https://img.shields.io/badge/forge_lint-passing-2ea44f?logo=atlassian&logoColor=white)](https://github.com/harishwaranvijayakumar-code/tether)
[![External Egress](https://img.shields.io/badge/external_egress-0-2ea44f)](https://github.com/harishwaranvijayakumar-code/tether#privacy-policy)
[![Forge Modules](https://img.shields.io/badge/forge_modules-4_active-2ea44f)](https://github.com/harishwaranvijayakumar-code/tether)

![GitHub repo size](https://img.shields.io/github/repo-size/harishwaranvijayakumar-code/tether)

![Code size](https://img.shields.io/github/languages/code-size/harishwaranvijayakumar-code/tether?label=code%20size&color=2ea44f)
![Top language](https://img.shields.io/github/languages/top/harishwaranvijayakumar-code/tether?color=007ec6)
![Frontend](https://img.shields.io/badge/frontend-React_%2B_Vite-fe7d37)
![Backend](https://img.shields.io/badge/backend-%40forge%2Fkvs_%2B_Rovo-333333)

[![Codegeist 2026](https://img.shields.io/badge/Codegeist_2026-Atlassian_Forge-2ea44f)](https://github.com/harishwaranvijayakumar-code/tether)

Cryptographic cross-product sign-off governance and drift detection between Confluence specifications and Jira approvals. Bind Jira release sign-offs to structured Confluence commercial terms, eliminate alert fatigue from non-material prose edits, automatically invalidate drifted approvals upon material term mutations, and audit launch readiness using Atlassian Rovo. Built 100% natively on Atlassian Forge with Custom UI, @forge/kvs, node:crypto, and Rovo Agents.

Hackathon Submission

This project was engineered and submitted for Codegeist 2026 on Devpost.

Public Source Repository: https://github.com/harishwaranvijayakumar-code/tether

Public Installation Link: Available via Atlassian Developer Console Distribution (For Confluence, Jira)

About the Project

Inspiration

Enterprise software releases, vendor procurements, and compliance reviews rely on a fragile handshake between two Atlassian products: commercial specifications live in Confluence, while formal departmental approvals (Legal, Finance, Security, Engineering) are recorded in Jira.

In practice, once a Jira reviewer approves an issue, the underlying Confluence specification remains editable. A last-minute change to a contract value, data residency scope, or target launch date silently invalidates the basis of the Jira approval—yet the Jira issue remains marked "Approved" with no automated alert, audit trail, or release gate block. Conversely, naive webhook watchers that trigger alerts on every punctuation or formatting fix create severe alert fatigue, causing teams to ignore compliance notifications altogether.

Tether solves cross-product approval drift by establishing a deterministic cryptographic binding between structured Confluence terms and Jira sign-off seals:

Deterministic Term Extraction: Extracts and normalizes structured governance attributes (Deal Amount, Vendor Scope, and Launch Date) directly from Confluence storage format tables and key-value structures.

Cryptographic SHA-256 Sealing: Computes a canonical SHA-256 term digest at the moment of Jira sign-off and persists the immutable baseline seal in Forge Key-Value Storage (@forge/kvs).

Zero-Alert-Fatigue Typo Immunity: Re-evaluates Confluence page updates (avi:confluence:updated:page) by recomputing the canonical term hash. Non-material prose edits, typo fixes, and formatting adjustments produce an identical hash, preserving VERIFIED parity without generating noise.

Instant Material Drift Invalidation: When Deal Amount, Vendor Scope, or Launch Date changes after sign-off, the live hash diverges from the sealed hash, immediately flipping the Jira seal to DRIFTED, computing exact field-level deltas, updating the Confluence page byline, blocking the project release gate, and posting an automated [Tether Sign-Off Alert] audit comment to the Jira issue.

Conversational Rovo Auditing: Exposes live seal states and drift deltas to Tether Auditor (rovo:agent) and Tether Sign-Off MCP (rovo:mcp), allowing release managers to inspect parity and flag drifted issues using natural language.

Core Governance Features

Cross-Product Cryptographic Binding: Bind any Jira issue (jira:issuePanel) to any Confluence specification page using its numeric Page ID.

Canonical Term Hashing: Normalizes key names, whitespace, currency formatting, and casing before hashing via Node.js native node:crypto (createHash('sha256')).

Automated Event-Driven Re-Verification: Subscribes to avi:confluence:updated:page via a Forge trigger module to automatically re-verify every Jira seal bound to the modified Confluence page in real time.

Manual On-Demand Re-Verification: Allows reviewers and release leads to trigger synchronous parity checks directly from Jira at any time.

Automated Jira Audit Trail Comments: Posts structured, human-readable [Tether Sign-Off Alert] comments via the Jira REST API (/rest/api/3/issue/{issueKey}/comment) detailing the signed hash, live hash, and exact before/after field mutations.

Confluence Bi-Directional Visibility: Displays real-time approval parity directly beneath the Confluence page title via confluence:contentBylineItem so specification authors see which Jira sign-offs their edits impact.

Release Readiness Gate Ledger: Aggregates all bound seals across a Jira project (jira:projectPage) into an executive launch readiness view (READY FOR LAUNCH vs. BLOCKED — APPROVAL DRIFT), complete with a one-click Load Enterprise Launch Demo sandbox seeder.

Rovo AI Auditor & MCP Tools: Equips Tether Auditor with three typed Forge actions (check-signoff-binding, list-drifted-gates, and flag-drifted-issue) and exposes read-only tools via rovo:mcp.

User Interface Surfaces

Tether integrates natively across four Atlassian Cloud extension points using a unified React + Vite Custom UI bundle (main-ui):

Tether Sign-Off Seal (jira:issuePanel):

Embedded inside Jira issues for reviewers and approvers.

Displays binding status (UNBOUND, VERIFIED, or DRIFTED), bound Confluence page title and link, truncated signed and live SHA-256 hashes, captured term snapshot, exact drift deltas, and actions to Bind & Seal Current Spec Terms or Re-Verify.

Tether Readiness (jira:projectPage):

Project-level governance dashboard inside Jira spaces.

Summarizes total bound Jira approvals, verified parity count, invalidated drifted seals, and ignored non-material typo edits, alongside a full department sign-off ledger and demo data seeder.

Tether Bound Approvals (confluence:contentBylineItem):

Rendered directly in the Confluence page byline header.

Lists every Jira issue sealed against the current specification along with its real-time parity badge and term hash comparison.

Tether Auditor (rovo:agent & rovo:mcp):

Conversational compliance assistant accessible from Rovo Chat across Jira and Confluence.

Answers release-readiness queries, inspects individual Jira issues or Confluence pages, and posts structured drift alert comments upon request.

Technical Implementation

Architecture

Tether follows a zero-egress, single-bundle Forge architecture with strict separation between frontend presentation, backend resolver/trigger orchestration, and cryptographic governance logic:

Frontend: React + TypeScript + Vite (static/src/ compiled to static/dist/), served as Forge Custom UI (main-ui) with bundled vector branding (static/public/tether-icon.svg).

Backend Runtime: Atlassian Forge Node.js 24.x (nodejs24.x) executing three function entry points in src/index.ts:

tether-resolver: Handles Custom UI @forge/bridge invocations (bindSeal, reverifyIssue, getIssueSeal, getPageBindings, getProjectLedger, seedDemoLedger).

tether-trigger-fn: Processes avi:confluence:updated:page events asynchronously to evaluate all seals linked to the updated page.

tether-rovo-fn: Executes typed Rovo Agent and MCP actions (check-signoff-binding, list-drifted-gates, flag-drifted-issue).

Persistence: Site-scoped Forge Key-Value Storage (@forge/kvs) storing seal records, reverse page-to-issue index lists, and project ledger indexes with zero external database dependencies.

Cross-Product APIs: @forge/api (api.asApp()) communicating exclusively with first-party Jira Cloud REST v3 and Confluence Cloud REST v2 APIs.

End-to-End Cryptographic Flow

flowchart TD
    A["Confluence Specification<br/>(Deal Amount, Vendor Scope, Launch Date)"] -->|1. Read Spec Terms| B["Term Extractor & Normalizer<br/>(Canonical JSON Payload)"]
    B -->|2. Compute Digest| C["node:crypto SHA-256 Digest<br/>(f7ac198ec3929c24...)"]
    C -->|Persist Baseline Seal| D[("@forge/kvs Seal Storage<br/>seal:&lt;issueKey&gt; | page-index:&lt;pageId&gt;")]

    A -->|3. Edit Page<br/>avi:confluence:updated:page| E["Forge Event Trigger<br/>(tether-trigger-fn)"]
    E -->|4. Recompute Live Hash & Compare| D

    D -->|Hash Match: Typo / Prose Edit| F["Status: VERIFIED<br/>- Parity Maintained<br/>- Zero Alert Noise"]
    D -->|Hash Mismatch: Material Drift| G["Status: DRIFTED<br/>- Compute Field Deltas<br/>- Post Jira Audit Comment<br/>- Block Release Gate<br/>- Surface in Rovo Auditor"]


Forge Permissions & Scopes

Tether adheres to the principle of least privilege and declares no external network egress permissions in manifest.yml. Every scope is directly required for cross-product governance:

storage:app:

Purpose: Persist cryptographic sign-off seals, Confluence-to-Jira reverse lookup indexes, and project readiness ledgers inside site-isolated @forge/kvs.

read:jira-work:

Purpose: Fetch Jira issue summaries, project keys, and metadata when binding seals or assembling the project release ledger.

write:jira-work:

Purpose: Post structured [Tether Sign-Off Alert] audit comments to Jira issues when material drift is detected automatically or via Rovo's flag-drifted-issue action.

read:jira-user:

Purpose: Resolve authenticated reviewer account identifiers and display names when sealing approvals.

read:confluence-content.all, read:confluence-content.summary, read:confluence-props, read:page:confluence, read:space:confluence:

Purpose: Fetch Confluence page titles, versions, and storage-format XHTML bodies via Confluence REST API v2 (/wiki/api/v2/pages/{id}?body-format=storage) to extract structured commercial terms during initial sealing, manual re-verification, and background page-update triggers.

Security & Zero-Egress Design

100% Runs on Atlassian Architecture: Tether declares zero external domains (external.fetch is absent from manifest.yml). All computation, HTML table parsing, SHA-256 hashing, and state persistence occur strictly within Atlassian's Forge runtime boundary.

Tenant & Site Data Isolation: All @forge/kvs keys are partitioned per Atlassian Cloud site installation, preventing cross-tenant data leakage.

Immutable Baseline Snapshots: When a seal is created, both the canonical SHA-256 digest and the normalized term key-value map (Deal Amount, Vendor Scope, Launch Date) are persisted so reviewers and auditors can verify exact before-and-after mutations without relying on external logs.

Deterministic Canonicalization: Before hashing, extracted terms are sorted lexicographically by normalized key and serialized deterministically, preventing false-positive drift alerts caused by HTML attribute reordering or whitespace changes in Confluence's editor.

Logging & Privacy

Privacy Policy

Effective Date: December 2026

Tether is built natively on Atlassian Forge and operates with zero external data egress.

Data Processed & Stored:

Tether reads Jira issue metadata (issue key, summary, project key) and Confluence page content (page ID, title, version, and structured specification terms such as Deal Amount, Vendor Scope, and Launch Date) strictly to compute SHA-256 parity seals and detect approval drift.

All seal records, term hashes, and audit states are stored exclusively inside Atlassian-hosted Forge Key-Value Storage (@forge/kvs) scoped to your Atlassian Cloud site.

Zero External Sharing:

Tether makes no outbound HTTP requests to third-party servers, external databases, or external AI endpoints. All Rovo agent actions execute within Atlassian's trust boundary.

Data Retention & Deletion:

Stored governance seals remain in your site's @forge/kvs storage only while Tether is installed. Uninstalling the app from your Atlassian site removes access to app storage in accordance with Atlassian Forge data lifecycle policies.

Application Logs:

Forge runtime logs capture only operational execution metadata (function invocation status, drift evaluation outcomes, and error diagnostics) on Atlassian infrastructure and never transmit customer secrets externally.

Getting Started

Prerequisites

Node.js: v22.x or v24.x (matching Forge runtime nodejs24.x)

npm: v10 or higher

Atlassian Forge CLI: Installed globally (npm install -g @forge/cli) and authenticated (forge login)

Atlassian Cloud Site: A Jira Cloud and Confluence Cloud site (or a Rovo-enabled Enterprise demo site provisioned via forge site provision to test rovo:agent)

Installation & Deployment

Clone the repository:

git clone https://github.com/harishwaranvijayakumar-code/tether.git
cd tether


Install root and Custom UI dependencies:

npm install
npm --prefix static install


Register the app with your Atlassian developer account (if deploying your own instance):

forge register


Build the Custom UI bundle (static/dist/):

npm run build:ui


Deploy to production:

forge deploy -e production


Install onto both Jira and Confluence on your target site:

forge install -e production
forge install -e production


(Select Jira on the first prompt and Confluence on the second prompt.)

Local Development

Deploy to the development environment:

npm run build:ui
forge deploy -e development


Install in development mode on Jira and Confluence:

forge install -e development
forge install -e development


Start the local Forge tunnel for live debugging:

forge tunnel


Usage Guide

1. Creating a Structured Confluence Specification

Open Confluence and create or edit a specification page (for example, Q4 Vendor Governance Spec).

Add a 2-column table or structured key-value rows defining the material terms you want governed:

Deal Amount: $80,000

Vendor Scope: US-only SOC2

Launch Date: Dec 22, 2026

Publish the page and copy its numeric Page ID from the browser URL (/wiki/spaces/<SPACE>/pages/<PAGE_ID>/...).

2. Sealing a Jira Approval (Tether Sign-Off Seal)

Open the corresponding approval ticket in Jira (for example, LAUNCH-1 or LEGAL-14).

Open the Tether Sign-Off Seal issue panel.

Paste the Confluence Page ID into the binding input and click Bind & Seal Current Spec Terms.

Tether fetches the Confluence page, extracts the canonical terms, computes the SHA-256 digest, and displays VERIFIED PARITY alongside the sealed term snapshot.

Open the bound Confluence page and click Tether Bound Approvals in the page byline under the title to confirm the bi-directional binding badge.

3. Testing Non-Material Typo Immunity vs. Material Drift

Non-Material Prose Edit (Parity Preserved):

Edit descriptive paragraphs, headings, or typos on the Confluence page without altering Deal Amount, Vendor Scope, or Launch Date, then click Update.

Tether's avi:confluence:updated:page trigger re-hashes the canonical terms, confirms an identical SHA-256 digest, and preserves VERIFIED PARITY with zero alert noise.

Material Term Mutation (Automatic Drift Invalidation):

Edit a governed term in Confluence (for example, changing Deal Amount from $80,000 to $165,000 or Vendor Scope from US-only SOC2 to EU PII & Global) and click Update.

Tether immediately flips the Jira seal to DRIFTED — RE-APPROVAL NEEDED, highlights the exact field delta ($80,000 -> $165,000), updates the Confluence byline warning, and posts a structured [Tether Sign-Off Alert] comment on the Jira issue.

4. Auditing Release Readiness (Tether Readiness & Tether Auditor)

Project Release Ledger:

Open your Jira project and navigate to Tether Readiness in the project navigation bar.

Inspect the aggregate launch gate (READY FOR LAUNCH or BLOCKED — APPROVAL DRIFT), review all department seals, or click Load Enterprise Launch Demo to populate sample verified and drifted records for evaluation.

Conversational Rovo Auditing:

Click Ask Rovo in the top navigation bar and select Tether Auditor from the agent selector.

Query the agent in natural language:

"Are all Jira approvals still valid for our active Confluence specs?"

"Which sign-offs drifted after Confluence edits, and what changed?"

"Audit LAUNCH-1 and flag any drifted tickets with the exact Deal Amount diff."

Project Structure

tether/
├── manifest.yml                    # Forge modules, triggers, Rovo agent, MCP tools, scopes, and resources
├── package.json                    # Root build scripts and Forge backend dependencies
├── tsconfig.json                   # TypeScript compiler configuration for Forge backend
├── README.md                       # Project documentation, architecture, and privacy policy
├── src/
│   ├── index.ts                    # Entry points for Custom UI resolver, Confluence trigger, and Rovo actions
│   ├── governance/                 # Canonical term extraction, normalization, and SHA-256 hashing
│   ├── services/                   # Cross-product Jira/Confluence API clients and drift evaluation logic
│   └── storage/                    # @forge/kvs seal persistence and page/project index management
└── static/
    ├── package.json                # React + Vite frontend dependencies
    ├── vite.config.ts              # Custom UI Vite build configuration
    ├── public/
    │   └── tether-icon.svg         # Bundled SVG module icon referenced via resource:main-ui;tether-icon.svg
    └── src/
        ├── App.tsx                 # Module context router (Issue Panel, Project Page, Confluence Byline)
        └── components/             # UI views for Sign-Off Seal, Readiness Ledger, and Bound Approvals


Contributing

Fork the repository (https://github.com/harishwaranvijayakumar-code/tether).

Create a feature branch (git checkout -b feature/governance-enhancement).

Build and validate changes locally (npm run build:ui and forge lint).

Commit your changes (git commit -m "feat: add governance enhancement").

Push to your branch (git push origin feature/governance-enhancement) and open a Pull Request.

License & Support

License: Distributed for open inspection and evaluation under the Codegeist 2026 submission guidelines.

Support: For questions, bug reports, or evaluation assistance, open an issue in the GitHub repository.