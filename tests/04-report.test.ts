import { describe, expect, it } from "vitest";
import {
  AREAS,
  createRationDesk,
  ITEMS,
  maskCnic,
  type Family,
  type Item,
  type MonthlyReport,
  type RationDesk,
} from "@/lib/ration-desk";

/**
 * Acceptance tests for Feature 4: Monthly report (R22 to R26).
 *
 * All families, CNICs and phone numbers below are made up.
 * One test per acceptance criterion in specs/04-report/spec.md.
 *
 * The report is read from the saved desk data: the families record (kept in
 * registration order) and the successful distributions only. A refused attempt
 * saves no distribution, so it can never appear in a report.
 *
 * The CSV tests import lib/report-csv.ts lazily: that module is created in
 * task 13 of specs/04-report/tasks.md, and a lazy import keeps the R22-R25
 * tests running until then.
 */

const DEFAULT_STOCK: Record<Item, number> = { flour: 100, rice: 50, sugar: 20, oil: 20, daal: 20 };
const SMALL: Record<Item, number> = { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 };
const LARGE: Record<Item, number> = { flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 };
const EMPTY_STOCK_USED: Record<Item, number> = { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 };

// Six fictional families, in the order they were registered.
const AHMED: Family = {
  name: "Ahmed Khan",
  cnic: "42101-1234567-1",
  phone: "03001234567",
  area: "Naya Nazimabad",
  members: 3,
  income: 21000,
  status: "eligible",
};

const BILAL: Family = {
  name: "Bilal Ahmed",
  cnic: "42101-7654321-3",
  phone: "03011234567",
  area: "Orangi",
  members: 6,
  income: 54000,
  status: "eligible", // a supervisor approved this review family on 2026-12-12
};

const SANA: Family = {
  name: "Sana Malik",
  cnic: "42201-1111111-9",
  phone: "03021234567",
  area: "Korangi",
  members: 2,
  income: 30000,
  status: "not_eligible",
};

const FATIMA: Family = {
  name: "Fatima Noor",
  cnic: "42101-2222222-2",
  phone: "03031234567",
  area: "Lyari",
  members: 4,
  income: 24000,
  status: "eligible",
};

const IMRAN: Family = {
  name: "Imran Sheikh",
  cnic: "42101-3333333-7",
  phone: "03041234567",
  area: "Malir",
  members: 5,
  income: 30000,
  status: "eligible",
};

const ZAINAB: Family = {
  name: "Zainab Bibi",
  cnic: "42101-4444444-4",
  phone: "03051234567",
  area: "Naya Nazimabad",
  members: 1,
  income: 6000,
  status: "eligible",
};

const ALL_FAMILIES: Family[] = [AHMED, BILAL, SANA, FATIMA, IMRAN, ZAINAB];
const FAMILIES_BY_CNIC: Record<string, Family> = Object.fromEntries(
  ALL_FAMILIES.map((family) => [family.cnic, family])
);

type DistributionRecord = {
  slip: string;
  cnic: string;
  package: Record<Item, number>;
  date: string;
};

/** One successful ration, as the desk saves it. */
function ration(slip: string, cnic: string, pkg: Record<Item, number>, date: string): DistributionRecord {
  return { slip, cnic, package: pkg, date };
}

const NOV_AHMED = ration("RD-202611-0001", AHMED.cnic, SMALL, "2026-11-30");
const DEC_AHMED = ration("RD-202612-0001", AHMED.cnic, SMALL, "2026-12-05");
const DEC_FATIMA = ration("RD-202612-0002", FATIMA.cnic, SMALL, "2026-12-10");
const DEC_BILAL = ration("RD-202612-0003", BILAL.cnic, LARGE, "2026-12-12");
const JAN_IMRAN = ration("RD-202701-0001", IMRAN.cnic, LARGE, "2027-01-08");
const ALL_DISTRIBUTIONS: DistributionRecord[] = [NOV_AHMED, DEC_AHMED, DEC_FATIMA, DEC_BILAL, JAN_IMRAN];

/** Creates a desk with fictional families, stock and earlier rations. */
function makeDesk(
  options: {
    families?: Family[];
    distributions?: DistributionRecord[];
    stock?: Partial<Record<Item, number>>;
  } = {}
): RationDesk {
  const families = Object.fromEntries(
    (options.families ?? ALL_FAMILIES).map((family) => [family.cnic, family])
  );

  return createRationDesk({
    families,
    stock: { ...DEFAULT_STOCK, ...options.stock },
    distributions: options.distributions ?? ALL_DISTRIBUTIONS,
    slipCounters: {},
  });
}

/** The six families with one family's status changed (a supervisor decision). */
function familiesWithStatus(cnic: string, status: Family["status"]): Family[] {
  return ALL_FAMILIES.map((family) => (family.cnic === cnic ? { ...family, status } : family));
}

/** Expects a refusal and returns its message. */
function refusalMessage(result: ReturnType<RationDesk["distribute"]>): string {
  if (result.ok) {
    throw new Error("Expected the ration to be refused, but it was given");
  }
  return result.error;
}

describe("R22: Families served in the selected month", () => {
  it("R22-a: Given the December rations, when December 2026 is picked, then families served is 3", () => {
    expect(makeDesk().getMonthlyReport("2026-12").familiesServed).toBe(3);
  });

  it("R22-b: Given the December rations, when November 2026 is picked, then families served is 1 and no December ration is counted", () => {
    expect(makeDesk().getMonthlyReport("2026-11").familiesServed).toBe(1);
  });

  it("R22-c: Given refused attempts for not-eligible Sana and stock-short Imran, when December is shown, then families served stays 3", () => {
    const desk = makeDesk({ stock: { daal: 0 } });

    expect(refusalMessage(desk.distribute(SANA.cnic, "2026-12-06"))).toContain("not eligible");
    expect(refusalMessage(desk.distribute(IMRAN.cnic, "2026-12-07")).toLowerCase()).toContain("daal");

    expect(desk.getMonthlyReport("2026-12").familiesServed).toBe(3);
  });

  it("R22-d: Given the picker shows 2026-12, when it changes to 2026-11, then only November figures are shown", () => {
    const desk = makeDesk();

    expect(desk.getMonthlyReport("2026-12").familiesServed).toBe(3);
    expect(desk.getMonthlyReport("2026-11").familiesServed).toBe(1);

    // The default month (current PKT month) is the picker's own setting and is
    // checked by hand on /report; the figures for each month are checked here.
  });

  it("R22-e (limit, just below the month): Given a ration on 2026-11-30, when December is shown, then it is not counted", () => {
    const desk = makeDesk({
      families: [AHMED],
      distributions: [ration("RD-202611-0001", AHMED.cnic, SMALL, "2026-11-30")],
    });

    expect(desk.getMonthlyReport("2026-11").familiesServed).toBe(1);
    expect(desk.getMonthlyReport("2026-12").familiesServed).toBe(0);
  });

  it("R22-f (limit, at the start of the month): Given a ration on 2026-12-01, when December is shown, then it is counted", () => {
    const desk = makeDesk({
      families: [AHMED],
      distributions: [ration("RD-202612-0001", AHMED.cnic, SMALL, "2026-12-01")],
    });

    expect(desk.getMonthlyReport("2026-12").familiesServed).toBe(1);
  });

  it("R22-g (limit, at the end of the month): Given a ration on 2026-12-31, when December is shown, then it is counted", () => {
    const desk = makeDesk({
      families: [AHMED],
      distributions: [ration("RD-202612-0001", AHMED.cnic, SMALL, "2026-12-31")],
    });

    expect(desk.getMonthlyReport("2026-12").familiesServed).toBe(1);
  });

  it("R22-h (limit, just above the month): Given a ration on 2027-01-01, when December is shown, then it is not counted", () => {
    const desk = makeDesk({
      families: [AHMED],
      distributions: [ration("RD-202701-0001", AHMED.cnic, SMALL, "2027-01-01")],
    });

    expect(desk.getMonthlyReport("2026-12").familiesServed).toBe(0);
    expect(desk.getMonthlyReport("2027-01").familiesServed).toBe(1);
  });

  it("R22-i (limit, at zero): Given October has no rations, when it is shown, then families served is 0", () => {
    expect(makeDesk().getMonthlyReport("2026-10").familiesServed).toBe(0);
  });
});

describe("R23: Families served in each area", () => {
  it("R23-a: Given the December rations, when the area table is shown, then all five areas are in order with 1, 1, 0, 1, 0", () => {
    const report = makeDesk().getMonthlyReport("2026-12");

    expect(Object.keys(report.byArea)).toEqual([...AREAS]);
    expect(report.byArea).toEqual({
      "Naya Nazimabad": 1,
      Orangi: 1,
      Korangi: 0,
      Lyari: 1,
      Malir: 0,
    });
  });

  it("R23-b: Given Imran in Malir got no December ration, when the table is shown, then Malir is 0 but still shown", () => {
    const report = makeDesk().getMonthlyReport("2026-12");

    expect(report.byArea.Malir).toBe(0);
    expect(Object.keys(report.byArea)).toContain("Malir");
  });

  it("R23-c: Given the December area table, when the numbers are added, then the total is 3 and equals families served", () => {
    const report = makeDesk().getMonthlyReport("2026-12");
    const total = AREAS.reduce((sum, area) => sum + report.byArea[area], 0);

    expect(total).toBe(3);
    expect(total).toBe(report.familiesServed);
  });

  it("R23-d: Given October has no rations, when the area table is shown, then all five areas are 0", () => {
    const report = makeDesk().getMonthlyReport("2026-10");

    expect(Object.keys(report.byArea)).toEqual([...AREAS]);
    for (const area of AREAS) {
      expect(report.byArea[area]).toBe(0);
    }
  });

  it("R23-e (limit, at 0 and just above): Given Orangi has one family served and Korangi has none, then Orangi is 1 and Korangi is 0", () => {
    const report = makeDesk().getMonthlyReport("2026-12");

    expect(report.byArea.Orangi).toBe(1);
    expect(report.byArea.Korangi).toBe(0);
  });
});

describe("R24: Stock used in the month", () => {
  it("R24-a: Given the December rations, when stock used is shown, then all five items are 40/20/8/8/8", () => {
    const report = makeDesk().getMonthlyReport("2026-12");

    expect(Object.keys(report.stockUsed)).toEqual([...ITEMS]);
    expect(report.stockUsed).toEqual({ flour: 40, rice: 20, sugar: 8, oil: 8, daal: 8 });
  });

  it("R24-b: Given only Imran's Large January ration, when January 2027 is shown, then it is 20/10/4/4/4", () => {
    expect(makeDesk().getMonthlyReport("2027-01").stockUsed).toEqual({
      flour: 20,
      rice: 10,
      sugar: 4,
      oil: 4,
      daal: 4,
    });
  });

  it("R24-c: Given 100 kg flour added in the month and one Small ration, when November is shown, then flour used is 10 because added stock is not used", () => {
    const desk = makeDesk();

    expect(desk.addStock("flour", 100).ok).toBe(true);

    expect(desk.getMonthlyReport("2026-11").stockUsed.flour).toBe(10);
  });

  it("R24-d: Given a November ration, when December is shown, then November's 10/5/2/2/2 is not included", () => {
    expect(makeDesk().getMonthlyReport("2026-12").stockUsed).toEqual({
      flour: 40,
      rice: 20,
      sugar: 8,
      oil: 8,
      daal: 8,
    });
  });

  it("R24-e: Given October has no rations, when stock used is shown, then all five items are 0", () => {
    const report = makeDesk().getMonthlyReport("2026-10");

    expect(Object.keys(report.stockUsed)).toEqual([...ITEMS]);
    for (const item of ITEMS) {
      expect(report.stockUsed[item]).toBe(0);
    }
    // The units (kg, kg, kg, litres, kg) are shown on the screen and in the CSV unit column.
  });

  it("R24-f (limit, at one package): Given exactly one Small package, when stock used is shown, then it is 10/5/2/2/2", () => {
    const desk = makeDesk({
      distributions: [ration("RD-202609-0001", AHMED.cnic, SMALL, "2026-09-05")],
    });

    expect(desk.getMonthlyReport("2026-09").stockUsed).toEqual(SMALL);
  });

  it("R24-g (limit, just below one package): Given no ration in the month, when stock used is shown, then it is 0/0/0/0/0", () => {
    const desk = makeDesk({ distributions: [] });

    expect(desk.getMonthlyReport("2026-09").stockUsed).toEqual(EMPTY_STOCK_USED);
  });

  it("R24-h (limit, just above one package): Given exactly two Small packages, when stock used is shown, then it is 20/10/4/4/4", () => {
    const desk = makeDesk({
      distributions: [
        ration("RD-202609-0001", AHMED.cnic, SMALL, "2026-09-05"),
        ration("RD-202609-0002", FATIMA.cnic, SMALL, "2026-09-06"),
      ],
    });

    expect(desk.getMonthlyReport("2026-09").stockUsed).toEqual({
      flour: 20,
      rice: 10,
      sugar: 4,
      oil: 4,
      daal: 4,
    });
  });

  it("R24-i (limit, mixed packages): Given one Small and one Large package, when stock used is shown, then it is 30/15/6/6/6", () => {
    const desk = makeDesk({
      distributions: [
        ration("RD-202609-0001", AHMED.cnic, SMALL, "2026-09-05"),
        ration("RD-202609-0002", IMRAN.cnic, LARGE, "2026-09-06"),
      ],
    });

    expect(desk.getMonthlyReport("2026-09").stockUsed).toEqual({
      flour: 30,
      rice: 15,
      sugar: 6,
      oil: 6,
      daal: 6,
    });
  });
});

describe("R25: Eligible families not served", () => {
  it("R25-a: Given the December rations, when the not-served list is shown, then it is Imran and then Zainab in registration order", () => {
    const desk = makeDesk();
    const report = desk.getMonthlyReport("2026-12");

    expect(report.notServed).toEqual([IMRAN.cnic, ZAINAB.cnic]);
    expect(report.notServed.map((cnic) => desk.getFamily(cnic)?.name)).toEqual([
      "Imran Sheikh",
      "Zainab Bibi",
    ]);
  });

  it("R25-b: Given Ahmed's only ration was in November, when December is shown, then Ahmed is in the not-served list", () => {
    // The shared fixtures give Ahmed a December ration too, so this case
    // removes it: Ahmed's only ration is the November one.
    const desk = makeDesk({
      distributions: ALL_DISTRIBUTIONS.filter((record) => record !== DEC_AHMED),
    });

    expect(desk.getMonthlyReport("2026-12").notServed).toContain(AHMED.cnic);
  });

  it("R25-c: Given Ahmed, Fatima and Bilal were served in December, when the list is shown, then none of them is in it", () => {
    const report = makeDesk().getMonthlyReport("2026-12");

    for (const cnic of [AHMED.cnic, FATIMA.cnic, BILAL.cnic]) {
      expect(report.notServed).not.toContain(cnic);
    }
  });

  it("R25-d: Given Sana is not eligible and Bilal is still review, when the report is shown, then neither is listed", () => {
    const reviewDesk = makeDesk({ families: familiesWithStatus(BILAL.cnic, "review") });

    expect(reviewDesk.getMonthlyReport("2026-11").notServed).not.toContain(BILAL.cnic);

    for (const month of ["2026-10", "2026-11", "2026-12", "2027-01"]) {
      expect(makeDesk().getMonthlyReport(month).notServed).not.toContain(SANA.cnic);
    }
  });

  it("R25-e: Given Bilal was approved and got no January ration, when January 2027 is shown, then he is listed as eligible", () => {
    expect(makeDesk().getMonthlyReport("2027-01").notServed).toContain(BILAL.cnic);
  });

  it("R25-f: Given Imran is in the list, when his row is shown, then the name and 42101-*******-7 are shown and the full CNIC is not", () => {
    const desk = makeDesk();

    expect(desk.getMonthlyReport("2026-12").notServed).toContain(IMRAN.cnic);
    expect(desk.getFamily(IMRAN.cnic)?.name).toBe("Imran Sheikh");

    const masked = maskCnic(IMRAN.cnic);
    expect(masked).toBe("42101-*******-7");
    expect(masked).not.toContain(IMRAN.cnic);
  });

  it("R25-g (limit, at zero): Given every eligible family was served, when the report is shown, then the list is empty", () => {
    const desk = makeDesk({
      families: [AHMED],
      distributions: [ration("RD-202612-0001", AHMED.cnic, SMALL, "2026-12-05")],
    });
    const report = desk.getMonthlyReport("2026-12");

    expect(report.familiesServed).toBe(1);
    expect(report.notServed).toEqual([]);
    // The clear "every eligible family was served" message is checked by hand on /report.
  });

  it("R25-h (limit, just above zero): Given exactly one eligible family is missing, when the report is shown, then the list has exactly that family", () => {
    const desk = makeDesk({
      families: [AHMED, FATIMA],
      distributions: [ration("RD-202612-0001", AHMED.cnic, SMALL, "2026-12-05")],
    });

    expect(desk.getMonthlyReport("2026-12").notServed).toEqual([FATIMA.cnic]);
  });

  it("R25-i (limit, everyone): Given October has no rations, when it is shown, then all five eligible families are listed in order", () => {
    expect(makeDesk().getMonthlyReport("2026-10").notServed).toEqual([
      AHMED.cnic,
      BILAL.cnic,
      FATIMA.cnic,
      IMRAN.cnic,
      ZAINAB.cnic,
    ]);
  });
});

/* ------------------------------------------------------------------ */
/* R26: Download the report as a CSV file                              */
/* ------------------------------------------------------------------ */

type CsvResult = { filename: string; content: string };

type CsvModule = {
  buildReportCsv: (
    month: string,
    report: MonthlyReport,
    families: Record<string, Family>
  ) => CsvResult;
};

/** Loads the CSV builder lazily so a missing module fails only the CSV tests. */
async function loadCsv(): Promise<CsvModule> {
  // @ts-ignore TS2307: lib/report-csv.ts is created in task 13.
  const module = await import("../lib/report-csv");
  return module as CsvModule;
}

/** The CSV as non-empty lines. */
function csvLines(content: string): string[] {
  return content.split(/\r?\n/).filter((line) => line.length > 0);
}

/** The first cell of one CSV line, with quoting undone. */
function firstCell(line: string): string {
  if (!line.startsWith('"')) {
    return line.split(",")[0];
  }

  let value = "";
  for (let index = 1; index < line.length; index += 1) {
    if (line[index] === '"' && line[index + 1] === '"') {
      value += '"';
      index += 1;
    } else if (line[index] === '"') {
      break;
    } else {
      value += line[index];
    }
  }
  return value;
}

describe("R26: Download the report as CSV", () => {
  it("R26-a: Given the December report, when the CSV is built, then the file is ration-report-2026-12.csv", async () => {
    const { buildReportCsv } = await loadCsv();
    const desk = makeDesk();

    const { filename } = buildReportCsv("2026-12", desk.getMonthlyReport("2026-12"), FAMILIES_BY_CNIC);

    expect(filename).toBe("ration-report-2026-12.csv");
  });

  it("R26-b: Given the December report, when the CSV is opened, then it has the same month, served count, area rows, item rows and families as the screen", async () => {
    const { buildReportCsv } = await loadCsv();
    const desk = makeDesk();

    const lines = csvLines(buildReportCsv("2026-12", desk.getMonthlyReport("2026-12"), FAMILIES_BY_CNIC).content);

    expect(lines[0]).toBe("Ration Desk monthly report");
    expect(lines).toContain("Month,2026-12");
    expect(lines).toContain("Families served,3");

    const areaStart = lines.indexOf("Area,Families served");
    expect(areaStart).toBeGreaterThan(0);
    expect(lines.slice(areaStart + 1, areaStart + 6)).toEqual([
      "Naya Nazimabad,1",
      "Orangi,1",
      "Korangi,0",
      "Lyari,1",
      "Malir,0",
    ]);

    const itemStart = lines.indexOf("Item,Unit,Quantity used");
    expect(itemStart).toBeGreaterThan(areaStart);
    expect(lines.slice(itemStart + 1, itemStart + 6)).toEqual([
      "flour,kg,40",
      "rice,kg,20",
      "sugar,kg,8",
      "oil,litres,8",
      "daal,kg,8",
    ]);

    const nameStart = lines.indexOf("Name,CNIC");
    expect(nameStart).toBeGreaterThan(itemStart);
    expect(lines.slice(nameStart + 1)).toEqual([
      "Imran Sheikh,42101-*******-7",
      "Zainab Bibi,42101-*******-4",
    ]);
  });

  it("R26-c: Given October has no rations, when its CSV is opened, then it shows 0 served, zero rows and the five eligible families", async () => {
    const { buildReportCsv } = await loadCsv();
    const desk = makeDesk();

    const lines = csvLines(buildReportCsv("2026-10", desk.getMonthlyReport("2026-10"), FAMILIES_BY_CNIC).content);

    expect(lines).toContain("Month,2026-10");
    expect(lines).toContain("Families served,0");

    const areaStart = lines.indexOf("Area,Families served");
    expect(lines.slice(areaStart + 1, areaStart + 6)).toEqual(AREAS.map((area) => `${area},0`));

    const itemStart = lines.indexOf("Item,Unit,Quantity used");
    expect(lines.slice(itemStart + 1, itemStart + 6)).toEqual([
      "flour,kg,0",
      "rice,kg,0",
      "sugar,kg,0",
      "oil,litres,0",
      "daal,kg,0",
    ]);

    const nameStart = lines.indexOf("Name,CNIC");
    expect(lines.slice(nameStart + 1)).toEqual([
      "Ahmed Khan,42101-*******-1",
      "Bilal Ahmed,42101-*******-3",
      "Fatima Noor,42101-*******-2",
      "Imran Sheikh,42101-*******-7",
      "Zainab Bibi,42101-*******-4",
    ]);
  });

  it("R26-d: Given the December CSV, when it is searched for a full CNIC, then none is found and the CNIC column is masked", async () => {
    const { buildReportCsv } = await loadCsv();
    const desk = makeDesk();

    const { content } = buildReportCsv("2026-12", desk.getMonthlyReport("2026-12"), FAMILIES_BY_CNIC);

    expect(content).not.toMatch(/\d{5}-\d{7}-\d/);
    expect(content).toContain("42101-*******-7");
  });

  it("R26-e: Given a family named Khan, Ahmed, when the CSV is opened, then the whole name is in one cell", async () => {
    const { buildReportCsv } = await loadCsv();
    const khan: Family = { ...AHMED, name: "Khan, Ahmed", cnic: "42101-5555555-5" };
    const desk = makeDesk({ families: [khan], distributions: [] });

    const lines = csvLines(
      buildReportCsv("2026-09", desk.getMonthlyReport("2026-09"), { [khan.cnic]: khan }).content
    );
    const row = lines.find((line) => line.includes("Khan, Ahmed"));

    expect(row).toBeDefined();
    expect(firstCell(row ?? "")).toBe("Khan, Ahmed");
    expect(row).toContain("42101-*******-5");
  });

  it("R26-f: Given December is on screen, when November is picked and downloaded, then the file is ration-report-2026-11.csv with November only", async () => {
    const { buildReportCsv } = await loadCsv();
    const desk = makeDesk();

    const november = buildReportCsv("2026-11", desk.getMonthlyReport("2026-11"), FAMILIES_BY_CNIC);

    expect(november.filename).toBe("ration-report-2026-11.csv");
    expect(november.content).toContain("Month,2026-11");
    expect(november.content).toContain("Families served,1");
    expect(november.content).toContain("Naya Nazimabad,1");
    expect(november.content).toContain("Orangi,0");
    expect(november.content).toContain("flour,kg,10");
    expect(november.content).not.toContain("2026-12");
  });

  it("R26-g (limit, at zero rows): Given every eligible family was served, when the CSV is opened, then the not-served part keeps its headings and has no rows", async () => {
    const { buildReportCsv } = await loadCsv();
    const desk = makeDesk({
      families: [AHMED],
      distributions: [ration("RD-202612-0001", AHMED.cnic, SMALL, "2026-12-05")],
    });

    const lines = csvLines(buildReportCsv("2026-12", desk.getMonthlyReport("2026-12"), FAMILIES_BY_CNIC).content);
    const nameStart = lines.indexOf("Name,CNIC");

    expect(lines).toContain("Eligible families not served");
    expect(nameStart).toBeGreaterThan(-1);
    expect(lines.slice(nameStart + 1)).toEqual([]);
  });

  it("R26-h (limit, many rows): Given two not-served families, when the CSV is opened, then there are exactly two rows, Imran first and Zainab second", async () => {
    const { buildReportCsv } = await loadCsv();
    const desk = makeDesk();

    const lines = csvLines(buildReportCsv("2026-12", desk.getMonthlyReport("2026-12"), FAMILIES_BY_CNIC).content);
    const nameStart = lines.indexOf("Name,CNIC");
    const rows = lines.slice(nameStart + 1);

    expect(rows).toHaveLength(2);
    expect(rows[0]).toContain("Imran Sheikh");
    expect(rows[1]).toContain("Zainab Bibi");
  });

  it("R26-i (limit, all zeros): Given October has no rations, when its CSV is opened, then every figure is 0 and no value is blank", async () => {
    const { buildReportCsv } = await loadCsv();
    const desk = makeDesk();

    const lines = csvLines(buildReportCsv("2026-10", desk.getMonthlyReport("2026-10"), FAMILIES_BY_CNIC).content);

    expect(lines).toContain("Families served,0");
    for (const area of AREAS) {
      expect(lines).toContain(`${area},0`);
    }
    for (const [item, unit] of Object.entries({ flour: "kg", rice: "kg", sugar: "kg", oil: "litres", daal: "kg" })) {
      expect(lines).toContain(`${item},${unit},0`);
    }
    expect(lines.every((line) => !line.endsWith(",") && !line.includes(",,"))).toBe(true);
  });

  it("R26-j (limit, repeated download): Given the same month and data, when the CSV is built twice, then both files are identical", async () => {
    const { buildReportCsv } = await loadCsv();
    const desk = makeDesk();
    const report = desk.getMonthlyReport("2026-12");

    expect(buildReportCsv("2026-12", report, FAMILIES_BY_CNIC)).toEqual(
      buildReportCsv("2026-12", report, FAMILIES_BY_CNIC)
    );
  });

  it("R26-k (limit, formula-like name): Given a family named =Sum(A1:A2), when the CSV is opened, then the cell is text and not a formula", async () => {
    const { buildReportCsv } = await loadCsv();
    const formulaFamily: Family = { ...AHMED, name: "=Sum(A1:A2)", cnic: "42101-6666666-6" };
    const desk = makeDesk({ families: [formulaFamily], distributions: [] });

    const lines = csvLines(
      buildReportCsv("2026-09", desk.getMonthlyReport("2026-09"), { [formulaFamily.cnic]: formulaFamily }).content
    );
    const row = lines.find((line) => line.includes("Sum(A1:A2)"));

    expect(row).toBeDefined();
    const cell = firstCell(row ?? "");
    expect([..."=+-@"]).not.toContain(cell[0]);
    expect(cell).toContain("Sum(A1:A2)");
  });
});

/* ------------------------------------------------------------------ */
/* Edge cases from the spec (E1 to E4)                                 */
/* ------------------------------------------------------------------ */

// A fictional family registered after the shared six.
const LATE_FAMILY: Family = {
  name: "Late Family",
  cnic: "42101-7777777-7",
  phone: "03061234567",
  area: "Korangi",
  members: 2,
  income: 5000,
  status: "eligible",
};

describe("Edge cases", () => {
  it("E1: Given a future month, when shown, then every figure is 0 and every eligible family is listed", () => {
    const report = makeDesk().getMonthlyReport("2027-06");

    expect(report.familiesServed).toBe(0);
    expect(report.byArea).toEqual({
      "Naya Nazimabad": 0,
      Orangi: 0,
      Korangi: 0,
      Lyari: 0,
      Malir: 0,
    });
    expect(report.stockUsed).toEqual(EMPTY_STOCK_USED);
    expect(report.notServed).toEqual([
      AHMED.cnic,
      BILAL.cnic,
      FATIMA.cnic,
      IMRAN.cnic,
      ZAINAB.cnic,
    ]);
  });

  it("E2: Given no families are registered, when the report is shown, then it is all zeros with an empty list", () => {
    const report = makeDesk({ families: [], distributions: [] }).getMonthlyReport("2026-12");

    expect(report.familiesServed).toBe(0);
    for (const area of AREAS) {
      expect(report.byArea[area]).toBe(0);
    }
    for (const item of ITEMS) {
      expect(report.stockUsed[item]).toBe(0);
    }
    expect(report.notServed).toEqual([]);
    // The clear empty-list message is shown by /report.
  });

  it("E3: Given two families with the same masked CNIC, when shown, then both rows are kept with their names", async () => {
    const twin: Family = { ...AHMED, name: "Twin Family", cnic: "42101-9999999-1" };
    const desk = makeDesk({ families: [AHMED, twin], distributions: [] });

    expect(maskCnic(AHMED.cnic)).toBe(maskCnic(twin.cnic));

    const report = desk.getMonthlyReport("2026-09");
    expect(report.notServed).toEqual([AHMED.cnic, twin.cnic]);

    const { buildReportCsv } = await loadCsv();
    const families = { [AHMED.cnic]: AHMED, [twin.cnic]: twin };
    const lines = csvLines(buildReportCsv("2026-09", report, families).content);
    const nameStart = lines.indexOf("Name,CNIC");

    expect(lines.slice(nameStart + 1)).toEqual([
      `Ahmed Khan,${maskCnic(AHMED.cnic)}`,
      `Twin Family,${maskCnic(twin.cnic)}`,
    ]);
  });

  it("E4: Given a family registered or approved after the month, when an earlier month is shown, then it is listed (current status, questions 7.1 and 7.2)", () => {
    const desk = makeDesk({ families: [...ALL_FAMILIES, LATE_FAMILY] });
    const october = desk.getMonthlyReport("2026-10");

    // No registration date is saved, so a family registered later is still listed.
    expect(october.notServed).toContain(LATE_FAMILY.cnic);
    // Bilal was approved in December 2026, but the desk keeps no status history.
    expect(october.notServed).toContain(BILAL.cnic);
  });
});
