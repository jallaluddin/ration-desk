import { describe, expect, it } from "vitest";
import {
  createRationDesk,
  ITEMS,
  type Family,
  type Item,
  type RationDesk,
} from "@/lib/ration-desk";
import { loadDesk, saveDesk } from "@/lib/desk-storage";

/**
 * Acceptance tests for Feature 3: Distribution Day (R16 to R21).
 *
 * All families, CNICs, phone numbers and areas below are made up.
 * One test per acceptance criterion in specs/03-distribution/spec.md.
 *
 * `distribute(cnic, date)` takes a PKT date ("YYYY-MM-DD"). The time of day and
 * the volunteer name are added to the saved record by the desk screen, so the
 * month boundary is tested with the date strings 2026-12-31 and 2027-01-01.
 */

const DEFAULT_STOCK: Record<Item, number> = { flour: 100, rice: 50, sugar: 20, oil: 20, daal: 20 };
const SMALL: Record<Item, number> = { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 };
const LARGE: Record<Item, number> = { flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 };

const AHMED: Family = {
  name: "Ahmed Khan",
  cnic: "42101-1234567-1",
  phone: "03001234567",
  area: "Korangi",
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
  status: "review",
};

const SANA: Family = {
  name: "Sana Malik",
  cnic: "42201-1111111-9",
  phone: "03021234567",
  area: "Lyari",
  members: 2,
  income: 30000,
  status: "not_eligible",
};

const FATIMA: Family = {
  name: "Fatima Noor",
  cnic: "42101-2222222-2",
  phone: "03031234567",
  area: "Malir",
  members: 5,
  income: 40000,
  status: "eligible",
};

const ZAINAB: Family = {
  name: "Zainab Bibi",
  cnic: "42201-3333333-3",
  phone: "03041234567",
  area: "Naya Nazimabad",
  members: 1,
  income: 6000,
  status: "eligible",
};

const USMAN: Family = {
  name: "Usman Tariq",
  cnic: "42101-4444444-4",
  phone: "03051234567",
  area: "Orangi",
  members: 4,
  income: 28000,
  status: "eligible",
};

const HINA: Family = {
  name: "Hina Shah",
  cnic: "42201-5555555-5",
  phone: "03061234567",
  area: "Korangi",
  members: 20,
  income: 100000,
  status: "eligible",
};

const UNREGISTERED_CNIC = "42101-9999999-9";
const MALFORMED_CNIC = "42101-12345-1";

type DistributionRecord = {
  slip: string;
  cnic: string;
  package: Record<Item, number>;
  date: string;
};

type SavedData = {
  distributions?: DistributionRecord[];
  slipCounters?: Record<string, number>;
};

type DistributeResult = ReturnType<RationDesk["distribute"]>;

/** Creates a desk with fictional families, stock, earlier rations and slip counters. */
function makeDesk(
  options: {
    families?: Family[];
    stock?: Partial<Record<Item, number>>;
    distributions?: DistributionRecord[];
    slipCounters?: Record<string, number>;
  } = {}
): RationDesk {
  const families = Object.fromEntries(
    (options.families ?? [AHMED]).map((family) => [family.cnic, family])
  );

  return createRationDesk({
    families,
    stock: { ...DEFAULT_STOCK, ...options.stock },
    distributions: options.distributions ?? [],
    slipCounters: options.slipCounters ?? {},
  });
}

/** Same family with a different eligibility status (after a supervisor decision). */
function withStatus(family: Family, status: Family["status"]): Family {
  return { ...family, status };
}

/** An earlier ration used to set up a test. */
function priorRation(slip: string, date: string, cnic = AHMED.cnic): DistributionRecord {
  return { slip, cnic, package: SMALL, date };
}

function saved(desk: RationDesk): SavedData {
  return desk.getData() as SavedData;
}

/** Expects a refusal and returns its message. */
function refuse(result: DistributeResult): string {
  expect(result.ok).toBe(false);
  return result.ok ? "" : result.error;
}

/** Expects a ration to be given. */
function accept(result: DistributeResult): { slip: string; package: Record<Item, number> } {
  if (!result.ok) {
    throw new Error(`Expected the ration to be given, but it was refused: ${result.error}`);
  }
  return result;
}

/** A refusal must record no ration and must not advance the month's slip counter. */
function expectNoRation(desk: RationDesk, month = "202612"): void {
  expect(saved(desk).distributions ?? []).toHaveLength(0);
  expect(saved(desk).slipCounters?.[month] ?? 0).toBe(0);
}

describe("R16: Only eligible families get ration", () => {
  it("R16-a: Given eligible Ahmed Khan, when ration is given on 2026-12-05, then he gets the Small package and slip RD-202612-0001", () => {
    const desk = makeDesk();

    const result = accept(desk.distribute(AHMED.cnic, "2026-12-05"));

    expect(result.slip).toBe("RD-202612-0001");
    expect(result.package).toEqual(SMALL);
    expect(desk.getStock()).toEqual({ flour: 90, rice: 45, sugar: 18, oil: 18, daal: 18 });
  });

  it("R16-b: Given review Bilal Ahmed, when ration is requested, then it is refused as under review with stock and slip unchanged", () => {
    const desk = makeDesk({ families: [BILAL] });

    const message = refuse(desk.distribute(BILAL.cnic, "2026-12-05"));

    expect(message).toContain("under review");
    expect(desk.getStock()).toEqual(DEFAULT_STOCK);
    expectNoRation(desk);
  });

  it("R16-c: Given not eligible Sana Malik, when ration is requested, then it is refused as not eligible with stock and slip unchanged", () => {
    const desk = makeDesk({ families: [SANA] });

    const message = refuse(desk.distribute(SANA.cnic, "2026-12-05"));

    expect(message).toContain("not eligible");
    expect(desk.getStock()).toEqual(DEFAULT_STOCK);
    expectNoRation(desk);
  });

  it("R16-d: Given Bilal Ahmed was approved by a supervisor, when ration is given, then he gets the Large package with a slip", () => {
    const desk = makeDesk({ families: [withStatus(BILAL, "eligible")] });

    const result = accept(desk.distribute(BILAL.cnic, "2026-12-05"));

    expect(result.package).toEqual(LARGE);
    expect(result.slip).toMatch(/^RD-202612-\d{4}$/);
  });

  it("R16-e: Given Bilal Ahmed was rejected by a supervisor, when ration is requested, then it is refused as not eligible and nothing changes", () => {
    const desk = makeDesk({ families: [withStatus(BILAL, "not_eligible")] });

    const message = refuse(desk.distribute(BILAL.cnic, "2026-12-05"));

    expect(message).toContain("not eligible");
    expect(desk.getStock()).toEqual(DEFAULT_STOCK);
    expectNoRation(desk);
  });
});

describe("R17: The CNIC must be registered and well formed", () => {
  it("R17-a: Given unregistered 42101-9999999-9, when ration is requested, then it is refused as not registered with stock and slip unchanged", () => {
    const desk = makeDesk();

    const message = refuse(desk.distribute(UNREGISTERED_CNIC, "2026-12-05"));

    expect(message).toContain("not registered");
    expect(desk.getStock()).toEqual(DEFAULT_STOCK);
    expectNoRation(desk);
  });

  it("R17-b: Given the malformed CNIC 42101-12345-1, when ration is requested, then the format message is shown, not not registered", () => {
    const desk = makeDesk();

    const message = refuse(desk.distribute(MALFORMED_CNIC, "2026-12-05"));

    expect(message).toContain("CNIC must be in format");
    expect(message).not.toContain("not registered");
    expect(desk.getStock()).toEqual(DEFAULT_STOCK);
    expectNoRation(desk);
  });

  it("R17-c: Given registered eligible Ahmed Khan, when his CNIC is entered, then the family is found and the distribution is checked", () => {
    const desk = makeDesk();

    expect(desk.getFamily(AHMED.cnic)).toBeDefined();

    const result = accept(desk.distribute(AHMED.cnic, "2026-12-05"));

    expect(result.package).toEqual(SMALL);
    expect(result.slip).toBeDefined();
  });
});

describe("R18: One ration per family per month", () => {
  it("R18-a: Given Ahmed already got RD-202612-0007 on 2026-12-05, when he is entered again the same day, then it is refused with that date and slip and nothing changes", () => {
    const desk = makeDesk({
      distributions: [priorRation("RD-202612-0007", "2026-12-05")],
      slipCounters: { "202612": 7 },
    });

    const message = refuse(desk.distribute(AHMED.cnic, "2026-12-05"));

    expect(message).toContain("2026-12-05");
    expect(message).toContain("RD-202612-0007");
    expect(desk.getStock()).toEqual(DEFAULT_STOCK);
    expect(saved(desk).distributions).toHaveLength(1);
    expect(saved(desk).slipCounters?.["202612"]).toBe(7);
  });

  it("R18-b: Given Ahmed already got RD-202612-0007 on 2026-12-05, when he is entered on 2026-12-20, then it is refused with the same message", () => {
    const desk = makeDesk({
      distributions: [priorRation("RD-202612-0007", "2026-12-05")],
      slipCounters: { "202612": 7 },
    });

    const message = refuse(desk.distribute(AHMED.cnic, "2026-12-20"));

    expect(message).toContain("2026-12-05");
    expect(message).toContain("RD-202612-0007");
    expect(saved(desk).distributions).toHaveLength(1);
    expect(saved(desk).slipCounters?.["202612"]).toBe(7);
  });

  it("R18-c: Given Ahmed already got RD-202612-0007 on 2026-12-05, when he is entered on 2026-12-31, then it is still refused because it is the same month", () => {
    const desk = makeDesk({
      distributions: [priorRation("RD-202612-0007", "2026-12-05")],
      slipCounters: { "202612": 7 },
    });

    const message = refuse(desk.distribute(AHMED.cnic, "2026-12-31"));

    expect(message).toContain("2026-12-05");
    expect(message).toContain("RD-202612-0007");
    expect(saved(desk).slipCounters?.["202612"]).toBe(7);
  });

  it("R18-d: Given Ahmed got RD-202612-0042 on 2026-12-31, when Fatima is entered on 2027-01-01, then it is accepted with slip RD-202701-0001", () => {
    const desk = makeDesk({
      families: [AHMED, FATIMA],
      distributions: [priorRation("RD-202612-0042", "2026-12-31")],
      slipCounters: { "202612": 42 },
    });

    const result = accept(desk.distribute(FATIMA.cnic, "2027-01-01"));

    expect(result.slip).toBe("RD-202701-0001");
  });

  it("R18-e: Given Ahmed got RD-202611-0031 on 2026-11-30, when he is entered on 2026-12-01, then it is accepted with slip RD-202612-0001", () => {
    const desk = makeDesk({
      distributions: [priorRation("RD-202611-0031", "2026-11-30")],
      slipCounters: { "202611": 31 },
    });

    const result = accept(desk.distribute(AHMED.cnic, "2026-12-01"));

    expect(result.slip).toBe("RD-202612-0001");
  });

  it("R18-f: Given Ahmed got ration in November and again on 2026-12-05, when he is entered on 2026-12-20, then the refusal names the December date and slip", () => {
    const desk = makeDesk({
      distributions: [
        priorRation("RD-202611-0005", "2026-11-20"),
        priorRation("RD-202612-0007", "2026-12-05"),
      ],
      slipCounters: { "202611": 5, "202612": 7 },
    });

    const message = refuse(desk.distribute(AHMED.cnic, "2026-12-20"));

    expect(message).toContain("2026-12-05");
    expect(message).toContain("RD-202612-0007");
    expect(message).not.toContain("RD-202611-0005");
  });

  it("R18-g: Given a December attempt was refused for low stock, when stock arrives and Ahmed retries on 2026-12-06, then it is accepted because a refusal is not a ration", () => {
    const desk = makeDesk({ stock: { daal: 0 } });

    const firstMessage = refuse(desk.distribute(AHMED.cnic, "2026-12-05"));
    expect(firstMessage).toContain("daal");
    expectNoRation(desk);

    expect(desk.addStock("daal", 2).ok).toBe(true);

    const result = accept(desk.distribute(AHMED.cnic, "2026-12-06"));
    expect(result.slip).toMatch(/^RD-202612-\d{4}$/);
  });
});

describe("R19: The package follows family size and must fit in stock", () => {
  it("R19-a: Given a family of 3 members, when ration is given, then the package is Small 10/5/2/2/2", () => {
    const desk = makeDesk();

    const result = accept(desk.distribute(AHMED.cnic, "2026-12-05"));

    expect(result.package).toEqual(SMALL);
  });

  it("R19-b: Given a family of 1 member, when ration is given, then the package is Small", () => {
    const desk = makeDesk({ families: [ZAINAB] });

    const result = accept(desk.distribute(ZAINAB.cnic, "2026-12-05"));

    expect(result.package).toEqual(SMALL);
  });

  it("R19-c: Given a family of 4 members (boundary), when ration is given, then the package is Small", () => {
    const desk = makeDesk({ families: [USMAN] });

    const result = accept(desk.distribute(USMAN.cnic, "2026-12-05"));

    expect(result.package).toEqual(SMALL);
  });

  it("R19-d: Given a family of 5 members (boundary), when ration is given, then the package is Large", () => {
    const desk = makeDesk({ families: [FATIMA] });

    const result = accept(desk.distribute(FATIMA.cnic, "2026-12-05"));

    expect(result.package).toEqual(LARGE);
  });

  it("R19-e: Given a family of 20 members, when ration is given, then the package is Large", () => {
    const desk = makeDesk({ families: [HINA] });

    const result = accept(desk.distribute(HINA.cnic, "2026-12-05"));

    expect(result.package).toEqual(LARGE);
  });

  it("R19-f: Given stock exactly 10/5/2/2/2, when a Small package is given, then it is accepted and stock becomes 0/0/0/0/0", () => {
    const desk = makeDesk({ stock: SMALL });

    accept(desk.distribute(AHMED.cnic, "2026-12-05"));

    expect(desk.getStock()).toEqual({ flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 });
  });

  it("R19-g: Given stock 10/5/2/2/1 with daal short by 1, when ration is requested, then it is refused naming daal and no item is reduced", () => {
    const desk = makeDesk({ stock: { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 1 } });

    const message = refuse(desk.distribute(AHMED.cnic, "2026-12-05"));

    expect(message.toLowerCase()).toContain("daal");
    expect(desk.getStock()).toEqual({ flour: 10, rice: 5, sugar: 2, oil: 2, daal: 1 });
    expectNoRation(desk);
  });

  it("R19-h: Given a 6-member family and daal 3 (short for Large), when ration is requested, then it is refused naming daal with stock unchanged", () => {
    const desk = makeDesk({ families: [withStatus(BILAL, "eligible")], stock: { daal: 3 } });

    const message = refuse(desk.distribute(BILAL.cnic, "2026-12-05"));

    expect(message.toLowerCase()).toContain("daal");
    expect(desk.getStock()).toEqual({ flour: 100, rice: 50, sugar: 20, oil: 20, daal: 3 });
    expectNoRation(desk);
  });

  it("R19-i: Given a family of 6 members with full stock, when ration is given, then the package is Large 20/10/4/4/4", () => {
    const desk = makeDesk({ families: [withStatus(BILAL, "eligible")] });

    const result = accept(desk.distribute(BILAL.cnic, "2026-12-05"));

    expect(result.package).toEqual(LARGE);
  });
});

describe("R20: A ration reduces stock", () => {
  it("R20-a: Given stock 100/50/20/20/20, when a Small package is given, then stock becomes 90/45/18/18/18", () => {
    const desk = makeDesk();

    accept(desk.distribute(AHMED.cnic, "2026-12-05"));

    expect(desk.getStock()).toEqual({ flour: 90, rice: 45, sugar: 18, oil: 18, daal: 18 });
  });

  it("R20-b: Given stock 100/50/20/20/20, when a Large package is given, then stock becomes 80/40/16/16/16", () => {
    const desk = makeDesk({ families: [FATIMA] });

    accept(desk.distribute(FATIMA.cnic, "2026-12-05"));

    expect(desk.getStock()).toEqual({ flour: 80, rice: 40, sugar: 16, oil: 16, daal: 16 });
  });

  it("R20-c: Given stock 100/50/20/20/20, when two Small packages are given, then stock becomes 80/40/16/16/16", () => {
    const desk = makeDesk({ families: [AHMED, ZAINAB] });

    accept(desk.distribute(AHMED.cnic, "2026-12-05"));
    accept(desk.distribute(ZAINAB.cnic, "2026-12-05"));

    expect(desk.getStock()).toEqual({ flour: 80, rice: 40, sugar: 16, oil: 16, daal: 16 });
  });

  it("R20-d: Given daal stock is 0, when any distribution is attempted, then it is refused and stock stays 100/50/20/20/0", () => {
    const desk = makeDesk({ stock: { daal: 0 } });

    refuse(desk.distribute(AHMED.cnic, "2026-12-05"));

    expect(desk.getStock()).toEqual({ flour: 100, rice: 50, sugar: 20, oil: 20, daal: 0 });
  });

  it("R20-e: Given stock exactly 10/5/2/2/2, when a Small package is given, then every item is 0 and never below 0", () => {
    const desk = makeDesk({ stock: SMALL });

    accept(desk.distribute(AHMED.cnic, "2026-12-05"));

    for (const value of Object.values(desk.getStock())) {
      expect(value).toBe(0);
      expect(value).toBeGreaterThanOrEqual(0);
    }
  });
});

describe("Saved desk", () => {
  it("Given one page saved a registered family, stock and a slip, when another page loads the desk, then it continues from them", () => {
    // A small in-memory localStorage so the storage helpers can run in Node.
    const store = new Map<string, string>();
    (globalThis as { window?: unknown }).window = {
      localStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => {
          store.set(key, value);
        },
      },
    };

    try {
      const firstPage = loadDesk();
      for (const item of ITEMS) {
        expect(firstPage.addStock(item, 100).ok).toBe(true);
      }
      expect(
        firstPage.registerFamily({
          name: AHMED.name,
          cnic: AHMED.cnic,
          phone: AHMED.phone,
          area: AHMED.area,
          members: AHMED.members,
          income: AHMED.income,
        }).ok
      ).toBe(true);
      expect(accept(firstPage.distribute(AHMED.cnic, "2026-12-05")).slip).toBe("RD-202612-0001");
      saveDesk(firstPage);

      const secondPage = loadDesk();

      expect(secondPage.getFamily(AHMED.cnic)).toBeDefined();
      expect(secondPage.getStock()).toEqual({ flour: 90, rice: 95, sugar: 98, oil: 98, daal: 98 });
      const data = secondPage.getData() as { slipCounters?: Record<string, number> };
      expect(data.slipCounters?.["202612"]).toBe(1);
    } finally {
      delete (globalThis as { window?: unknown }).window;
    }
  });
});

describe("Full flow: registering to slip", () => {
  it("Given a family registered at the desk, when ration is given, then a slip is issued", () => {
    const desk = createRationDesk({
      stock: { flour: 100, rice: 50, sugar: 20, oil: 20, daal: 20 },
    });

    const registered = desk.registerFamily({
      name: AHMED.name,
      cnic: AHMED.cnic,
      phone: AHMED.phone,
      area: AHMED.area,
      members: AHMED.members,
      income: AHMED.income,
    });

    expect(registered.ok).toBe(true);
    expect(desk.getFamily(AHMED.cnic)).toBeDefined();

    const result = accept(desk.distribute(AHMED.cnic, "2026-12-05"));

    expect(result.slip).toBe("RD-202612-0001");
    expect(result.package).toEqual(SMALL);
    expect(saved(desk).distributions).toHaveLength(1);
  });
});

describe("R21: Every ration gets a slip number", () => {
  it("R21-a: Given no December ration yet, when the first one succeeds on 2026-12-05, then the slip is RD-202612-0001", () => {
    const desk = makeDesk();

    const result = accept(desk.distribute(AHMED.cnic, "2026-12-05"));

    expect(result.slip).toBe("RD-202612-0001");
  });

  it("R21-b: Given RD-202612-0001 was issued, when the next December ration succeeds, then the slip is RD-202612-0002", () => {
    const desk = makeDesk({ families: [AHMED, ZAINAB] });

    expect(accept(desk.distribute(AHMED.cnic, "2026-12-05")).slip).toBe("RD-202612-0001");
    expect(accept(desk.distribute(ZAINAB.cnic, "2026-12-05")).slip).toBe("RD-202612-0002");
  });

  it("R21-c: Given the last December slip was RD-202612-0042, when the first January ration succeeds, then the slip is RD-202701-0001", () => {
    const desk = makeDesk({
      families: [AHMED, FATIMA],
      distributions: [priorRation("RD-202612-0042", "2026-12-31")],
      slipCounters: { "202612": 42 },
    });

    const result = accept(desk.distribute(FATIMA.cnic, "2027-01-01"));

    expect(result.slip).toBe("RD-202701-0001");
  });

  it("R21-d: Given RD-202612-0002 was issued and the next attempt is refused, when the following ration succeeds, then it gets RD-202612-0003 with no gap", () => {
    const desk = makeDesk({
      families: [AHMED, FATIMA, ZAINAB],
      stock: { daal: 0 },
      distributions: [priorRation("RD-202612-0002", "2026-12-05", FATIMA.cnic)],
      slipCounters: { "202612": 2 },
    });

    refuse(desk.distribute(AHMED.cnic, "2026-12-05"));
    expect(desk.addStock("daal", 2).ok).toBe(true);

    const result = accept(desk.distribute(ZAINAB.cnic, "2026-12-05"));
    expect(result.slip).toBe("RD-202612-0003");
  });

  it("R21-e: Given a successful ration, when the saved record is checked, then it stores the slip, family, package and date, and it survives a reload", () => {
    const desk = makeDesk();

    accept(desk.distribute(AHMED.cnic, "2026-12-05"));

    const record = saved(desk).distributions?.[0];
    expect(record).toMatchObject({
      slip: "RD-202612-0001",
      cnic: AHMED.cnic,
      package: SMALL,
      date: "2026-12-05",
    });

    // The protected distribute(cnic, date) signature has no time or volunteer
    // input. The desk screen adds those two fields to the saved record, so we
    // check here that a record carrying them survives a reload unchanged.
    const recordWithDeskDetails = { ...record, time: "10:15", volunteer: "Fatima Noor" };
    const reloaded = createRationDesk({
      ...(desk.getData() as object),
      distributions: [recordWithDeskDetails],
    });
    const reloadedRecord = (
      reloaded.getData() as { distributions?: Array<DistributionRecord & { time?: string; volunteer?: string }> }
    ).distributions?.[0];

    expect(reloadedRecord?.slip).toBe("RD-202612-0001");
    expect(reloadedRecord?.time).toBe("10:15");
    expect(reloadedRecord?.volunteer).toBe("Fatima Noor");
  });

  it("R21-f: Given all December rations, when their slips are checked, then each matches RD-202612-NNNN and no two are equal", () => {
    const desk = makeDesk({ families: [AHMED, ZAINAB, FATIMA] });

    accept(desk.distribute(AHMED.cnic, "2026-12-05"));
    accept(desk.distribute(ZAINAB.cnic, "2026-12-05"));
    accept(desk.distribute(FATIMA.cnic, "2026-12-05"));

    const slips = (saved(desk).distributions ?? []).map((record) => record.slip);
    expect(slips).toHaveLength(3);
    for (const slip of slips) {
      expect(slip).toMatch(/^RD-202612-\d{4}$/);
    }
    expect(new Set(slips).size).toBe(3);
  });
});
