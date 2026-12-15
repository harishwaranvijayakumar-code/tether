# Tether

**Cryptographic cross-product state binding and automated drift detection between Confluence specifications and Jira approval sign-offs.**

Built on **Atlassian Forge** (`Runs on Atlassian` eligible — zero external data egress), Tether prevents silent post-approval scope, budget, and timeline drift across teams. When Legal, Finance, or Security approves a Jira ticket bound to a Confluence specification, Tether computes a deterministic SHA-256 seal over the canonical contract terms and monitors subsequent Confluence edits in real time.

---

## Architecture

```mermaid
flowchart LR
    subgraph Confluence["Confluence Cloud"]
        Page["Confluence Page / Live Doc<br/>(Deal Amount, Vendor Scope, Launch Date)"]
        Byline["confluence:contentBylineItem<br/>Tether Bound Approvals"]
        Event["avi:confluence:updated:page<br/>Real-Time Edit Trigger"]
    end

    subgraph Forge["Atlassian Forge Runtime (Zero External Egress)"]
        Engine["Deterministic Drift Engine<br/>Canonical Parser + SHA-256 (node:crypto)"]
        KVS["@forge/kvs<br/>Encrypted App Storage"]
        Rovo["rovo:agent<br/>Tether Auditor"]
    end

    subgraph Jira["Jira Cloud"]
        Panel["jira:issuePanel<br/>Tether Sign-Off Seal"]
        Ledger["jira:projectPage<br/>Tether Readiness Ledger"]
        Comment["Automated Audit Comment<br/>[Tether Sign-Off Alert]"]
    end

    Page --> Byline
    Page -->|On Publish / Save| Event
    Event --> Engine
    Engine <--> KVS
    Engine -->|Material Drift Detected| Comment
    KVS --> Panel
    KVS --> Ledger
    KVS --> Rovo
```

---

## Key Capabilities

* **Cryptographic Term Sealing (`node:crypto` SHA-256):** Extracts structured parameters (`Deal Amount`, `Vendor Scope`, `Launch Date`, and `Binding Clauses`) from Confluence storage XHTML tables, date lozenges, and key-value blocks, generating a deterministic SHA-256 fingerprint at sign-off.
* **Zero Alert Fatigue (Typo & Prose Immunity):** Non-material copy edits, formatting tweaks, and narrative updates outside bound parameters preserve the `VERIFIED` seal state without pinging approvers.
* **Real-Time Cross-Product Drift Invalidation:** Listening to `avi:confluence:updated:page`, Tether automatically evaluates every Confluence update, flips affected Jira approvals to `DRIFTED`, computes exact dollar, percentage, scope, and day-shift deltas, and posts an audit alert comment on the Jira issue.
* **Four Integrated Forge Surfaces:**
  * **Tether Readiness (`jira:projectPage`):** Project-level release gate ledger showing bound approvals, parity status, ignored typo edits, and an interactive drift simulator.
  * **Tether Sign-Off Seal (`jira:issuePanel`):** In-ticket governance card displaying signed vs. live SHA-256 hashes, field-level diffs, and one-click re-verification.
  * **Tether Bound Approvals (`confluence:contentBylineItem`):** Page-level indicator showing which Jira approvals depend on the current Confluence specification.
  * **Tether Auditor (`rovo:agent`):** Conversational Rovo agent that queries drifted release gates and summarizes exact term changes across Jira and Confluence.

---

## Project Structure

```text
tether/
├── manifest.yml                 # Forge modules, triggers, Rovo agent, and minimal scopes
├── src/
│   ├── index.ts                 # Forge resolvers, Confluence update trigger, and Rovo handler
│   ├── domain/
│   │   ├── types.ts             # Canonical term, seal, and drift delta models
│   │   └── drift-engine.ts      # XHTML parser, SHA-256 hasher, and material drift evaluator
│   ├── services/
│   │   └── atlassian-bridge.ts  # Confluence REST v2 & Jira REST v3 API helpers
│   ├── storage/
│   │   └── seal-store.ts        # @forge/kvs persistence and demo workspace seeding
│   └── rovo/
│       └── actions.ts           # Rovo Auditor agent actions
├── static/                      # React + Vite Custom UI bundle
└── test/
    └── drift-engine.test.ts     # Automated unit tests for parity and drift scenarios
```

---

## Local Validation & Deployment

### Prerequisites
* Node.js 20+
* Atlassian Forge CLI (`npm install -g @forge/cli`) logged into an Atlassian developer account

### Install, Typecheck, and Run Tests
```bash
npm install
npm --prefix static install
npm run typecheck
npm test
npm run build:ui
```

### Deploy and Install on Jira & Confluence
```bash
forge deploy -e production
forge install -e production   # Select Jira
forge install -e production   # Select Confluence
```

---

## Privacy

Tether is built natively on **Atlassian Forge** (`Runs on Atlassian`) and processes all Jira and Confluence data strictly within Atlassian's cloud boundary:

* **Zero External Data Egress:** Tether makes no outbound network calls to third-party servers, external databases, or external AI endpoints.
* **Atlassian-Hosted Storage:** Approval seals, term hashes, and drift audit metadata are stored exclusively inside Atlassian-managed Forge Key-Value Storage (`@forge/kvs`) scoped to the customer's Atlassian site.
* **Minimal Scopes:** Tether requests only the read/write Jira, Confluence, and Forge storage scopes required to verify bound specifications and post drift alerts.