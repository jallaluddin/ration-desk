/**
 * Ration Desk: the monthly report as a CSV file (R26).
 *
 * Pure functions only: no React, no browser APIs, no storage.
 * The file has four parts, always in this order:
 *   1. Report heading (title, month, families served)
 *   2. Families served by area
 *   3. Stock used
 *   4. Eligible families not served
 */

import {
  AREAS,
  ITEMS,
  maskCnic,
  type Family,
  type Item,
  type MonthlyReport,
} from "./ration-desk";

/** The unit shown for each item (R24). */
const UNITS: Record<Item, string> = {
  flour: "kg",
  rice: "kg",
  sugar: "kg",
  oil: "litres",
  daal: "kg",
};

/**
 * One CSV cell (R26):
 * - text starting with =, +, - or @ gets a leading apostrophe so Excel shows it as text, not a formula
 * - a value with a comma, quote or line break is wrapped in quotes, doubled quotes inside
 */
export function csvCell(value: string | number): string {
  let text = String(value);

  if (/^[=+\-@]/.test(text)) {
    text = `'${text}`;
  }

  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }

  return text;
}

/** One CSV line from its cells. */
function csvLine(cells: Array<string | number>): string {
  return cells.map(csvCell).join(",");
}

/**
 * Builds the downloadable CSV for one month (R26).
 * The file name is ration-report-YYYY-MM.csv and the content matches the screen:
 * the same figures and the same not-served list (masked CNICs only).
 */
export function buildReportCsv(
  month: string,
  report: MonthlyReport,
  families: Record<string, Family>
): { filename: string; content: string } {
  const lines: string[] = [];

  // 1. Report heading
  lines.push(csvCell("Ration Desk monthly report"));
  lines.push(csvLine(["Month", month]));
  lines.push(csvLine(["Families served", report.familiesServed]));

  // 2. Families served by area: all five areas, zeros included
  lines.push(csvCell("Families served by area"));
  lines.push(csvLine(["Area", "Families served"]));
  for (const area of AREAS) {
    lines.push(csvLine([area, report.byArea[area]]));
  }

  // 3. Stock used: all five items with their unit, zeros included
  lines.push(csvCell("Stock used"));
  lines.push(csvLine(["Item", "Unit", "Quantity used"]));
  for (const item of ITEMS) {
    lines.push(csvLine([item, UNITS[item], report.stockUsed[item]]));
  }

  // 4. Eligible families not served: registration order, masked CNIC only
  lines.push(csvCell("Eligible families not served"));
  lines.push(csvLine(["Name", "CNIC"]));
  for (const cnic of report.notServed) {
    const family = families[cnic];
    if (!family) {
      continue;
    }
    lines.push(csvLine([family.name, maskCnic(cnic)]));
  }

  return {
    filename: `ration-report-${month}.csv`,
    content: `${lines.join("\r\n")}\r\n`,
  };
}
