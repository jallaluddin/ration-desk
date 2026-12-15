"use client";

import { useEffect, useState } from "react";
import { AREAS, ITEMS, maskCnic, type Family, type Item } from "@/lib/ration-desk";
import { buildReportCsv } from "@/lib/report-csv";
import { useDesk } from "@/components/use-desk";

/** The unit shown for each item (R24). */
const UNITS: Record<Item, string> = {
  flour: "kg",
  rice: "kg",
  sugar: "kg",
  oil: "litres",
  daal: "kg",
};

function capitalise(item: string): string {
  return item.charAt(0).toUpperCase() + item.slice(1);
}

/** The current month in Karachi time (PKT) as YYYY-MM (R22: picker default). */
function currentMonthInPkt(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
  }).format(now);
}

export default function ReportPage() {
  const { desk, ready } = useDesk();
  // The month is set on the client so the server render has no stale month.
  const [month, setMonth] = useState("");

  useEffect(() => {
    setMonth(currentMonthInPkt());
  }, []);

  const report = desk.getMonthlyReport(month);

  // The not-served list holds CNICs; the screen shows the name and masked CNIC (R25).
  const notServed = report.notServed.map((cnic) => ({
    cnic,
    name: desk.getFamily(cnic)?.name ?? "Unknown family",
  }));

  function downloadCsv(): void {
    const families: Record<string, Family> = {};
    for (const cnic of report.notServed) {
      const family = desk.getFamily(cnic);
      if (family) {
        families[cnic] = family;
      }
    }

    const { filename, content } = buildReportCsv(month, report, families);
    const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <main>
      <h1>Ration Desk - Monthly Report</h1>

      {/* Month picker: every part of the page recalculates when it changes (R22). */}
      <section>
        <label htmlFor="month">Month</label>
        <input
          id="month"
          type="month"
          value={month}
          onChange={(event) => setMonth(event.target.value)}
        />
      </section>

      <section>
        <h2>Families served</h2>
        <p style={{ fontSize: "1.5rem", fontWeight: "bold", margin: 0 }}>{report.familiesServed}</p>
      </section>

      {/* Five areas in the fixed order, a zero area still shown (R23). */}
      <section>
        <h2>Families served by area</h2>
        <table>
          <thead>
            <tr>
              <th>Area</th>
              <th>Families served</th>
            </tr>
          </thead>
          <tbody>
            {AREAS.map((area) => (
              <tr key={area}>
                <td>{area}</td>
                <td>{report.byArea[area]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Five items in the fixed order with their unit, a zero item still shown (R24). */}
      <section>
        <h2>Stock used</h2>
        <table>
          <thead>
            <tr>
              <th>Item</th>
              <th>Quantity used</th>
              <th>Unit</th>
            </tr>
          </thead>
          <tbody>
            {ITEMS.map((item) => (
              <tr key={item}>
                <td>{capitalise(item)}</td>
                <td>{report.stockUsed[item]}</td>
                <td>{UNITS[item]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Eligible families not served, with name and masked CNIC (R25). */}
      <section>
        <h2>Eligible families not served</h2>
        {notServed.length === 0 ? (
          <p>Every eligible family was served this month.</p>
        ) : (
          <ul>
            {notServed.map(({ cnic, name }) => (
              <li key={cnic} style={{ marginBottom: "0.5rem" }}>
                <span style={{ fontWeight: "bold" }}>{name}</span> •{" "}
                <span>{maskCnic(cnic)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <button type="button" onClick={downloadCsv} disabled={!ready}>
          Download CSV
        </button>
      </section>
    </main>
  );
}
