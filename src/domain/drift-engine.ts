import { createHash } from "node:crypto";
import type {
  DriftEvaluation,
  TermDelta,
  TetherTerms,
} from "./types";

const MONTHS: Record<string, string> = {
  jan: "01",
  january: "01",
  feb: "02",
  february: "02",
  mar: "03",
  march: "03",
  apr: "04",
  april: "04",
  may: "05",
  jun: "06",
  june: "06",
  jul: "07",
  july: "07",
  aug: "08",
  august: "08",
  sep: "09",
  sept: "09",
  september: "09",
  oct: "10",
  october: "10",
  nov: "11",
  november: "11",
  dec: "12",
  december: "12",
};

function stripHtmlTags(input: string): string {
  return input
    .replace(/<time[^>]*datetime="([^"]+)"[^>]*\/?>/gi, " $1 ")
    .replace(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi, (_match, cellHtml: string) => {
      const flatCell = cellHtml
        .replace(/<br\s*\/?>/gi, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      return `${flatCell} | `;
    })
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|tr|li|h[1-6])>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"');
}

export function parseDealAmount(raw: string): {
  amount: number | null;
  display: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { amount: null, display: "Unspecified" };
  }

  const match = trimmed.match(/\$?\s*([0-9][0-9,]*(?:\.[0-9]+)?)\s*([kKmM])?/);
  if (!match) {
    return { amount: null, display: trimmed };
  }

  const base = Number(match[1].replace(/,/g, ""));
  if (Number.isNaN(base)) {
    return { amount: null, display: trimmed };
  }

  const suffix = match[2]?.toLowerCase();
  const multiplier = suffix === "m" ? 1_000_000 : suffix === "k" ? 1_000 : 1;
  const amount = Math.round(base * multiplier * 100) / 100;

  return {
    amount,
    display: `$${amount.toLocaleString("en-US")}`,
  };
}

export function parseLaunchDate(raw: string): {
  isoDate: string | null;
  display: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { isoDate: null, display: "Unspecified" };
  }

  // ISO format: YYYY-MM-DD
  const isoMatch = trimmed.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (isoMatch) {
    const iso = `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
    return { isoDate: iso, display: formatIsoDateDisplay(iso) };
  }

  // Named month format: Dec 22, 2026 or December 22 2026
  const namedMatch = trimmed.match(
    /\b([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})\b/
  );
  if (namedMatch) {
    const monthNum = MONTHS[namedMatch[1].toLowerCase()];
    if (monthNum) {
      const day = namedMatch[2].padStart(2, "0");
      const iso = `${namedMatch[3]}-${monthNum}-${day}`;
      return { isoDate: iso, display: formatIsoDateDisplay(iso) };
    }
  }

  // Slash format: MM/DD/YYYY
  const slashMatch = trimmed.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/);
  if (slashMatch) {
    const month = slashMatch[1].padStart(2, "0");
    const day = slashMatch[2].padStart(2, "0");
    const iso = `${slashMatch[3]}-${month}-${day}`;
    return { isoDate: iso, display: formatIsoDateDisplay(iso) };
  }

  return { isoDate: null, display: trimmed };
}

function formatIsoDateDisplay(iso: string): string {
  const parsed = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

function normalizeScope(raw: string): string {
  return raw.replace(/\s+/g, " ").trim();
}

function normalizeClauseToken(clause: string): string {
  return clause
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Extracts structured contract/launch parameters from Confluence storage XHTML or Markdown-like text.
 * Prose/narrative edits outside the bound fields & binding clauses are intentionally excluded so
 * typo fixes and copy polishing never trigger false-positive approval drift.
 */
export function extractTermsFromConfluence(body: string): TetherTerms {
  const plain = stripHtmlTags(body);
  const lines = plain
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  let rawAmount = "";
  let rawScope = "";
  let rawDate = "";
  const bindingClauses: string[] = [];

  for (const line of lines) {
    const tableCells = line
      .split("|")
      .map((c) => c.trim())
      .filter(Boolean);

    if (tableCells.length >= 2) {
      const key = tableCells[0].toLowerCase();
      const val = tableCells[1];
      if (key.includes("deal amount") || key.includes("budget")) {
        rawAmount = val;
        continue;
      }
      if (key.includes("vendor scope") || key.includes("data scope")) {
        rawScope = val;
        continue;
      }
      if (key.includes("launch date") || key.includes("effective date")) {
        rawDate = val;
        continue;
      }
    }

    const kvMatch = line.match(
      /^(Deal Amount|Budget|Vendor Scope|Data Scope|Launch Date|Effective Date)\s*:\s*(.+)$/i
    );
    if (kvMatch) {
      const key = kvMatch[1].toLowerCase();
      const val = kvMatch[2].trim();
      if (key.includes("deal amount") || key.includes("budget")) {
        rawAmount = val;
      } else if (key.includes("vendor scope") || key.includes("data scope")) {
        rawScope = val;
      } else if (key.includes("launch date") || key.includes("effective date")) {
        rawDate = val;
      }
      continue;
    }

    const clauseMatch = line.match(/^(?:CLAUSE|TERM)\s*:\s*(.+)$/i);
    if (clauseMatch) {
      bindingClauses.push(clauseMatch[1].trim());
    }
  }

  const parsedAmount = parseDealAmount(rawAmount);
  const parsedDate = parseLaunchDate(rawDate);
  const vendorScope = normalizeScope(rawScope) || "Unspecified";

  return {
    dealAmount: parsedAmount.amount,
    dealAmountRaw: parsedAmount.display,
    vendorScope,
    launchDate: parsedDate.isoDate,
    launchDateRaw: parsedDate.display,
    bindingClauses,
  };
}

export function computeTermsHash(terms: TetherTerms): string {
  const canonicalPayload = {
    dealAmount: terms.dealAmount,
    vendorScope: terms.vendorScope.toLowerCase(),
    launchDate: terms.launchDate ?? terms.launchDateRaw.toLowerCase(),
    clauses: terms.bindingClauses.map(normalizeClauseToken).filter(Boolean),
  };

  return createHash("sha256")
    .update(JSON.stringify(canonicalPayload))
    .digest("hex")
    .slice(0, 16);
}

export function evaluateDrift(
  sealedTerms: TetherTerms,
  currentTerms: TetherTerms
): DriftEvaluation {
  const sealedHash = computeTermsHash(sealedTerms);
  const currentHash = computeTermsHash(currentTerms);

  if (sealedHash === currentHash) {
    return {
      status: "VERIFIED",
      isMaterial: false,
      sealedHash,
      currentHash,
      deltas: [],
      summary:
        "All bound Confluence terms match the signed approval seal. Non-material edits ignored.",
    };
  }

  const deltas: TermDelta[] = [];

  // 1. Deal Amount delta
  if (sealedTerms.dealAmount !== currentTerms.dealAmount) {
    let deltaSummary = "Deal amount modified";
    if (
      sealedTerms.dealAmount !== null &&
      currentTerms.dealAmount !== null &&
      sealedTerms.dealAmount > 0
    ) {
      const diff = currentTerms.dealAmount - sealedTerms.dealAmount;
      const pct = ((diff / sealedTerms.dealAmount) * 100).toFixed(1);
      const sign = diff >= 0 ? "+" : "-";
      deltaSummary = `${sign}$${Math.abs(diff).toLocaleString("en-US")} (${
        diff >= 0 ? "+" : ""
      }${pct}%)`;
    }
    deltas.push({
      field: "dealAmount",
      label: "Deal Amount",
      before: sealedTerms.dealAmountRaw,
      after: currentTerms.dealAmountRaw,
      deltaSummary,
    });
  }

  // 2. Vendor Scope delta
  if (
    sealedTerms.vendorScope.toLowerCase() !==
    currentTerms.vendorScope.toLowerCase()
  ) {
    deltas.push({
      field: "vendorScope",
      label: "Vendor Scope",
      before: sealedTerms.vendorScope,
      after: currentTerms.vendorScope,
      deltaSummary: "Vendor or data-processing scope changed",
    });
  }

  // 3. Launch Date delta
  const sealedDateKey =
    sealedTerms.launchDate ?? sealedTerms.launchDateRaw.toLowerCase();
  const currentDateKey =
    currentTerms.launchDate ?? currentTerms.launchDateRaw.toLowerCase();

  if (sealedDateKey !== currentDateKey) {
    let deltaSummary = "Target launch date shifted";
    if (sealedTerms.launchDate && currentTerms.launchDate) {
      const msBefore = Date.parse(`${sealedTerms.launchDate}T00:00:00Z`);
      const msAfter = Date.parse(`${currentTerms.launchDate}T00:00:00Z`);
      const dayDiff = Math.round((msAfter - msBefore) / 86_400_000);
      if (!Number.isNaN(dayDiff) && dayDiff !== 0) {
        deltaSummary =
          dayDiff < 0
            ? `${dayDiff} days (timeline compressed)`
            : `+${dayDiff} days (timeline extended)`;
      }
    }
    deltas.push({
      field: "launchDate",
      label: "Launch Date",
      before: sealedTerms.launchDateRaw,
      after: currentTerms.launchDateRaw,
      deltaSummary,
    });
  }

  // 4. Binding Clauses delta
  const beforeClauses = sealedTerms.bindingClauses
    .map(normalizeClauseToken)
    .join(" | ");
  const afterClauses = currentTerms.bindingClauses
    .map(normalizeClauseToken)
    .join(" | ");

  if (beforeClauses !== afterClauses) {
    deltas.push({
      field: "bindingClauses",
      label: "Binding Clauses",
      before: sealedTerms.bindingClauses.join("; ") || "None",
      after: currentTerms.bindingClauses.join("; ") || "None",
      deltaSummary: "Contractual clause wording modified",
    });
  }

  const changedLabels = deltas.map((d) => `${d.label} (${d.deltaSummary})`);

  return {
    status: "DRIFTED",
    isMaterial: true,
    sealedHash,
    currentHash,
    deltas,
    summary: `Material drift detected after sign-off: ${changedLabels.join(
      "; "
    )}.`,
  };
}