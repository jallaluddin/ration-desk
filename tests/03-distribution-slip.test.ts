import { describe, expect, it } from "vitest";
import { createRationDesk } from "@/lib/ration-desk";
import {
  AHMED,
  BILAL,
  SMALL_PACKAGE,
  accept,
  makeDesk,
  refuse,
  saved,
  withStatus,
  type DistributionRecord,
  type SavedData,
} from "./03-distribution-helpers";

/**
 * Acceptance tests for Feature 3, Task 5: R21-a to R21-f.
 *
 * All families, CNICs, phone numbers and areas in the fixtures are fictional.
 * `distribute(cnic, date)` takes a PKT date ("YYYY-MM-DD"); the time of day and
 * volunteer name are added to the saved record by the desk screen.
 */

/** An earlier ration used to set up a test. */
function priorRation(slip: string, date: string, cnic = AHMED.cnic): DistributionRecord {
  return { slip, cnic, package: SMALL_PACKAGE, date };
}

describe("R21: Every ration gets a monthly slip number", () => {
  it("R21-a: Given no December ration yet, when the first one succeeds on 2026-12-05, then the slip is RD-202612-0001", () => {
    const desk = makeDesk();

    const result = accept(desk.distribute(AHMED.cnic, "2026-12-05"));

    expect(result.slip).toBe("RD-202612-0001");
  });

  it("R21-b: Given RD-202612-0001 was issued, when the next December ration succeeds, then the slip is RD-202612-0002", () => {
    const desk = makeDesk({ families: [AHMED, withStatus(BILAL, "eligible")] });

    expect(accept(desk.distribute(AHMED.cnic, "2026-12-05")).slip).toBe("RD-202612-0001");
    expect(accept(desk.distribute(BILAL.cnic, "2026-12-05")).slip).toBe("RD-202612-0002");
  });

  it("R21-c: Given the last December slip was RD-202612-0042, when the first January 2027 ration succeeds on 2027-01-01 at 00:01 PKT, then the slip is RD-202701-0001", () => {
    const desk = makeDesk({
      families: [AHMED, withStatus(BILAL, "eligible")],
      distributions: [priorRation("RD-202612-0042", "2026-12-31")],
      slipCounters: { "202612": 42 },
    });

    const result = accept(desk.distribute(BILAL.cnic, "2027-01-01"));

    expect(result.slip).toBe("RD-202701-0001");
  });

  it("R21-d: Given RD-202612-0002 was issued and the next attempt is refused, when the following ration succeeds, then it gets RD-202612-0003 with no gap", () => {
    const desk = makeDesk({
      families: [AHMED, withStatus(BILAL, "eligible")],
      stock: { daal: 0 },
      distributions: [priorRation("RD-202612-0002", "2026-12-05")],
      slipCounters: { "202612": 2 },
    });

    refuse(desk.distribute(BILAL.cnic, "2026-12-05"));
    expect(desk.addStock("daal", 4).ok).toBe(true);

    const result = accept(desk.distribute(BILAL.cnic, "2026-12-05"));

    expect(result.slip).toBe("RD-202612-0003");
  });

  it("R21-e: Given a successful ration, when its record is checked, then it stores the slip, family, package, date, time and volunteer name", () => {
    const desk = makeDesk();

    accept(desk.distribute(AHMED.cnic, "2026-12-05"));

    const record = saved(desk).distributions?.[0];
    expect(record).toMatchObject({
      slip: "RD-202612-0001",
      cnic: AHMED.cnic,
      package: SMALL_PACKAGE,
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
    const reloadedRecord = (reloaded.getData() as SavedData).distributions?.[0];

    expect(reloadedRecord?.time).toBe("10:15");
    expect(reloadedRecord?.volunteer).toBe("Fatima Noor");
  });

  it("R21-f: Given all December rations, when their slips are checked, then each matches RD-202612-NNNN and no two are equal", () => {
    const desk = makeDesk({ families: [AHMED, withStatus(BILAL, "eligible")] });

    accept(desk.distribute(AHMED.cnic, "2026-12-05"));
    accept(desk.distribute(BILAL.cnic, "2026-12-05"));

    const slips = (saved(desk).distributions ?? []).map((record) => record.slip);
    expect(slips).toHaveLength(2);
    for (const slip of slips) {
      expect(slip).toMatch(/^RD-202612-\d{4}$/);
    }
    expect(new Set(slips).size).toBe(slips.length);
  });
});
