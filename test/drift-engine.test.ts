import assert from "node:assert/strict";
import test from "node:test";
import {
  computeTermsHash,
  evaluateDrift,
  extractTermsFromConfluence,
} from "../src/domain/drift-engine";

const BASELINE_CONFLUENCE_HTML = `
  <p>Executive Overview: Standard enterprise onboarding agreement for Q4.</p>
  <table>
    <tr><th>Deal Amount</th><td>$80,000</td></tr>
    <tr><th>Vendor Scope</th><td>US-only SOC2</td></tr>
    <tr><th>Launch Date</th><td>Dec 22, 2026</td></tr>
  </table>
  <p>CLAUSE: Sub-processors restricted to US-East audited regions.</p>
`;

test("1. Extracts canonical terms and produces deterministic SHA-256 hash", () => {
  const terms = extractTermsFromConfluence(BASELINE_CONFLUENCE_HTML);
  assert.equal(terms.dealAmount, 80000);
  assert.equal(terms.dealAmountRaw, "$80,000");
  assert.equal(terms.vendorScope, "US-only SOC2");
  assert.equal(terms.launchDate, "2026-12-22");
  assert.equal(computeTermsHash(terms).length, 16);
});

test("2. Non-material prose and typo edits preserve VERIFIED status (zero alert fatigue)", () => {
  const sealed = extractTermsFromConfluence(BASELINE_CONFLUENCE_HTML);
  const typoFixedHtml = BASELINE_CONFLUENCE_HTML.replace(
    "Standard enterprise onboarding agreement for Q4.",
    "Updated executive narrative with typo fixes and formatting polish for Q4!"
  );

  const current = extractTermsFromConfluence(typoFixedHtml);
  const verdict = evaluateDrift(sealed, current);

  assert.equal(verdict.status, "VERIFIED");
  assert.equal(verdict.isMaterial, false);
  assert.equal(verdict.deltas.length, 0);
});

test("3. Material Deal Amount increase ($80,000 -> $165,000) triggers DRIFTED with percentage delta", () => {
  const sealed = extractTermsFromConfluence(BASELINE_CONFLUENCE_HTML);
  const mutatedHtml = BASELINE_CONFLUENCE_HTML.replace("$80,000", "$165,000");

  const current = extractTermsFromConfluence(mutatedHtml);
  const verdict = evaluateDrift(sealed, current);

  assert.equal(verdict.status, "DRIFTED");
  assert.equal(verdict.isMaterial, true);
  assert.equal(verdict.deltas.length, 1);
  assert.equal(verdict.deltas[0].field, "dealAmount");
  assert.equal(verdict.deltas[0].before, "$80,000");
  assert.equal(verdict.deltas[0].after, "$165,000");
  assert.match(verdict.deltas[0].deltaSummary, /\+\$85,000 \(\+106\.3%\)/);
});

test("4. Material Vendor Scope & Launch Date edits invalidate prior approval with exact diffs", () => {
  const sealed = extractTermsFromConfluence(BASELINE_CONFLUENCE_HTML);
  const mutatedHtml = BASELINE_CONFLUENCE_HTML.replace(
    "US-only SOC2",
    "EU PII + Sub-processor"
  ).replace("Dec 22, 2026", "Dec 15, 2026");

  const current = extractTermsFromConfluence(mutatedHtml);
  const verdict = evaluateDrift(sealed, current);

  assert.equal(verdict.status, "DRIFTED");
  assert.equal(verdict.deltas.length, 2);
  assert.equal(verdict.deltas[0].field, "vendorScope");
  assert.equal(verdict.deltas[1].field, "launchDate");
  assert.match(verdict.deltas[1].deltaSummary, /-7 days/);
});