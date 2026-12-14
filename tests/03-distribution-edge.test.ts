import { describe, expect, it } from "vitest";
import type { Family } from "@/lib/ration-desk";
import {
  AHMED,
  BILAL,
  DEFAULT_STOCK,
  LARGE_PACKAGE,
  MALFORMED_CNIC,
  SMALL_PACKAGE,
  accept,
  expectNoRation,
  makeDesk,
  refuse,
  saved,
  withStatus,
  type DistributionRecord,
} from "./03-distribution-helpers";

/**
 * Edge-case tests for Feature 3 (spec section 5): E1 to E9.
 *
 * All families, CNICs, phone numbers and areas are fictional.
 * `distribute(cnic, date)` takes a PKT date ("YYYY-MM-DD"); the protected
 * signature has no time of day, so the month boundary is tested with the
 * date strings 2026-12-31 (23:59:59 PKT) and 2027-01-01 (00:00:00 PKT).
 */

const NO_STOCK = { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 };

/** An earlier ration used to set up a test. */
function priorRation(slip: string, date: string, cnic = AHMED.cnic): DistributionRecord {
  return { slip, cnic, package: SMALL_PACKAGE, date };
}

/** An eligible fictional family of the given size. */
function eligibleFamily(name: string, cnic: string, members: number): Family {
  return {
    name,
    cnic,
    phone: "03001234567",
    area: "Korangi",
    members,
    income: 20000,
    status: "eligible",
  };
}

const FOUR_MEMBERS = eligibleFamily("Ayesha Bibi", "42101-0000004-4", 4);
const FIVE_MEMBERS = eligibleFamily("Khalid Hussain", "42101-0000005-5", 5);
const TWENTY_MEMBERS = eligibleFamily("Rukhsana Begum", "42101-0000020-0", 20);

describe("Section 5 edge cases", () => {
  it("E1: Given stock exactly enough for all five items, when a Small package is given, then it is accepted and every item reaches 0", () => {
    const desk = makeDesk({ stock: SMALL_PACKAGE });

    accept(desk.distribute(AHMED.cnic, "2026-12-05"));

    expect(desk.getStock()).toEqual(NO_STOCK);
  });

  it("E2: Given one item short by 1, when ration is attempted, then the whole distribution is refused with no partial deduction", () => {
    const shortStock = { ...SMALL_PACKAGE, daal: 1 };
    const desk = makeDesk({ stock: shortStock });

    refuse(desk.distribute(AHMED.cnic, "2026-12-05"));

    expect(desk.getStock()).toEqual(shortStock);
    expectNoRation(desk);
  });

  it("E3: Given a refused attempt, when stock arrives, then the family can try again in the same month", () => {
    const desk = makeDesk({ stock: { daal: 0 } });

    refuse(desk.distribute(AHMED.cnic, "2026-12-05"));
    expect(desk.addStock("daal", 2).ok).toBe(true);

    accept(desk.distribute(AHMED.cnic, "2026-12-06"));
  });

  it("E4: Given a ration at 23:59:59 on 2026-12-31, when the same family is entered at 00:00:00 on 2027-01-01, then the two rations belong to different months", () => {
    const desk = makeDesk();

    const december = accept(desk.distribute(AHMED.cnic, "2026-12-31"));
    expect(december.slip).toBe("RD-202612-0001");

    const january = accept(desk.distribute(AHMED.cnic, "2027-01-01"));
    expect(january.slip).toBe("RD-202701-0001");
  });

  it("E5: Given the same CNIC entered twice in quick succession, then only one ration, one stock reduction and one slip are recorded", () => {
    const desk = makeDesk();

    const first = accept(desk.distribute(AHMED.cnic, "2026-12-05"));
    refuse(desk.distribute(AHMED.cnic, "2026-12-05"));

    expect(first.slip).toBe("RD-202612-0001");
    expect(desk.getStock()).toEqual({ flour: 90, rice: 45, sugar: 18, oil: 18, daal: 18 });
    expect(saved(desk).distributions).toHaveLength(1);
    expect(saved(desk).slipCounters?.["202612"]).toBe(1);
  });

  it("E6: Given family sizes 4, 5 and 20, then 4 members gets Small while 5 and 20 get Large", () => {
    const desk4 = makeDesk({ families: [FOUR_MEMBERS] });
    const desk5 = makeDesk({ families: [FIVE_MEMBERS] });
    const desk20 = makeDesk({ families: [TWENTY_MEMBERS] });

    expect(accept(desk4.distribute(FOUR_MEMBERS.cnic, "2026-12-05")).package).toEqual(
      SMALL_PACKAGE
    );
    expect(accept(desk5.distribute(FIVE_MEMBERS.cnic, "2026-12-05")).package).toEqual(
      LARGE_PACKAGE
    );
    expect(accept(desk20.distribute(TWENTY_MEMBERS.cnic, "2026-12-05")).package).toEqual(
      LARGE_PACKAGE
    );
  });

  it("E7: Given a CNIC in the wrong format, then the format message is shown, not not registered", () => {
    const desk = makeDesk();

    const message = refuse(desk.distribute(MALFORMED_CNIC, "2026-12-05"));

    expect(message).toBe("CNIC must be in format 42101-1234567-1");
    expect(message).not.toContain("not registered");
    expect(desk.getStock()).toEqual(DEFAULT_STOCK);
    expectNoRation(desk);
  });

  it("E8: Given a family whose status changed from eligible to not eligible, when ration is requested, then it is refused by R16", () => {
    const desk = makeDesk({ families: [withStatus(AHMED, "not_eligible")] });

    const message = refuse(desk.distribute(AHMED.cnic, "2026-12-05"));

    expect(message).toBe("This family is not eligible for ration.");
    expect(desk.getStock()).toEqual(DEFAULT_STOCK);
    expectNoRation(desk);
  });

  it("E9: Given the December sequence reached 9999, when the next ration succeeds, then the slip continues to 10000 instead of being reused", () => {
    const desk = makeDesk({
      distributions: [priorRation("RD-202612-9999", "2026-12-05", BILAL.cnic)],
      slipCounters: { "202612": 9999 },
    });

    const result = accept(desk.distribute(AHMED.cnic, "2026-12-05"));

    expect(result.slip).toBe("RD-202612-10000");
  });
});
