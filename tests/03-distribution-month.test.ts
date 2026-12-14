import { describe, expect, it } from "vitest";
import {
  AHMED,
  DEFAULT_STOCK,
  SMALL_PACKAGE,
  accept,
  makeDesk,
  refuse,
  saved,
  type DistributionRecord,
} from "./03-distribution-helpers";

/**
 * Acceptance tests for Feature 3, Task 2: R18-a to R18-g.
 *
 * All families, CNICs, phone numbers and areas in the fixtures are fictional.
 * `distribute(cnic, date)` takes a PKT date ("YYYY-MM-DD"); the protected
 * signature has no time of day, so the month-boundary tests use the date
 * strings 2026-12-31 (23:59 PKT) and 2027-01-01 (00:01 PKT).
 */

/** An earlier ration used to set up a test. */
function priorRation(slip: string, date: string, cnic = AHMED.cnic): DistributionRecord {
  return { slip, cnic, package: SMALL_PACKAGE, date };
}

describe("R18: One ration per family per calendar month (PKT)", () => {
  it("R18-a: Given Ahmed got RD-202612-0007 on 2026-12-05, when he is entered again the same day, then it is refused with that date and slip and no new slip is issued", () => {
    const desk = makeDesk({
      distributions: [priorRation("RD-202612-0007", "2026-12-05")],
      slipCounters: { "202612": 7 },
    });

    const message = refuse(desk.distribute(AHMED.cnic, "2026-12-05"));

    expect(message).toBe("This family already received ration on 2026-12-05, slip RD-202612-0007.");
    expect(desk.getStock()).toEqual(DEFAULT_STOCK);
    expect(saved(desk).distributions).toHaveLength(1);
    expect(saved(desk).slipCounters?.["202612"]).toBe(7);
  });

  it("R18-b: Given Ahmed got RD-202612-0007 on 2026-12-05, when he is entered on 2026-12-20, then it is refused with the same message and nothing changes", () => {
    const desk = makeDesk({
      distributions: [priorRation("RD-202612-0007", "2026-12-05")],
      slipCounters: { "202612": 7 },
    });

    const message = refuse(desk.distribute(AHMED.cnic, "2026-12-20"));

    expect(message).toBe("This family already received ration on 2026-12-05, slip RD-202612-0007.");
    expect(desk.getStock()).toEqual(DEFAULT_STOCK);
    expect(saved(desk).distributions).toHaveLength(1);
    expect(saved(desk).slipCounters?.["202612"]).toBe(7);
  });

  it("R18-c: Given Ahmed got RD-202612-0007 on 2026-12-05, when he is entered on 2026-12-31 at 23:59 PKT, then it is still refused because it is the same month", () => {
    const desk = makeDesk({
      distributions: [priorRation("RD-202612-0007", "2026-12-05")],
      slipCounters: { "202612": 7 },
    });

    const message = refuse(desk.distribute(AHMED.cnic, "2026-12-31"));

    expect(message).toBe("This family already received ration on 2026-12-05, slip RD-202612-0007.");
    expect(desk.getStock()).toEqual(DEFAULT_STOCK);
    expect(saved(desk).distributions).toHaveLength(1);
    expect(saved(desk).slipCounters?.["202612"]).toBe(7);
  });

  it("R18-d: Given Ahmed got RD-202612-0042 on 2026-12-31 at 23:59 PKT, when he is entered on 2027-01-01 at 00:01 PKT, then ration is approved with slip RD-202701-0001", () => {
    const desk = makeDesk({
      distributions: [priorRation("RD-202612-0042", "2026-12-31")],
      slipCounters: { "202612": 42 },
    });

    const result = accept(desk.distribute(AHMED.cnic, "2027-01-01"));

    expect(result.slip).toBe("RD-202701-0001");
  });

  it("R18-e: Given Ahmed got RD-202611-0031 on 2026-11-30 at 23:59 PKT and no December ration yet, when he is entered on 2026-12-01 at 00:00 PKT, then ration is approved with slip RD-202612-0001", () => {
    const desk = makeDesk({
      distributions: [priorRation("RD-202611-0031", "2026-11-30")],
      slipCounters: { "202611": 31 },
    });

    const result = accept(desk.distribute(AHMED.cnic, "2026-12-01"));

    expect(result.slip).toBe("RD-202612-0001");
  });

  it("R18-f: Given Ahmed got RD-202611-0005 in November and RD-202612-0007 on 2026-12-05, when he is entered on 2026-12-20, then the refusal names the December date and slip", () => {
    const desk = makeDesk({
      distributions: [
        priorRation("RD-202611-0005", "2026-11-20"),
        priorRation("RD-202612-0007", "2026-12-05"),
      ],
      slipCounters: { "202611": 5, "202612": 7 },
    });

    const message = refuse(desk.distribute(AHMED.cnic, "2026-12-20"));

    expect(message).toBe("This family already received ration on 2026-12-05, slip RD-202612-0007.");
    expect(message).not.toContain("RD-202611-0005");
  });

  it("R18-g: Given a December attempt was refused for low stock, when stock arrives and Ahmed retries on 2026-12-06, then he gets the first December slip because a refusal is not a ration", () => {
    const desk = makeDesk({ stock: { daal: 0 } });

    refuse(desk.distribute(AHMED.cnic, "2026-12-05"));
    expect(saved(desk).distributions ?? []).toHaveLength(0);
    expect(saved(desk).slipCounters?.["202612"] ?? 0).toBe(0);

    expect(desk.addStock("daal", 2).ok).toBe(true);

    const result = accept(desk.distribute(AHMED.cnic, "2026-12-06"));

    expect(result.slip).toBe("RD-202612-0001");
  });
});
