import { describe, expect, it } from "vitest";
import type { Family } from "@/lib/ration-desk";
import {
  AHMED,
  BILAL,
  DEFAULT_STOCK,
  LARGE_PACKAGE,
  SMALL_PACKAGE,
  accept,
  expectNoRation,
  makeDesk,
  refuse,
  withStatus,
} from "./03-distribution-helpers";

/**
 * Acceptance tests for Feature 3, Task 3: R19-a to R19-i.
 *
 * All families, CNICs, phone numbers and areas are fictional.
 * `distribute(cnic, date)` takes a PKT date ("YYYY-MM-DD").
 */

const NO_STOCK = { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 };

/** Eligible family with 1 member (Small boundary). */
const ZAINAB: Family = {
  name: "Zainab Bibi",
  cnic: "42201-3333333-3",
  phone: "03041234567",
  area: "Naya Nazimabad",
  members: 1,
  income: 6000,
  status: "eligible",
};

/** Eligible family with 4 members (Small boundary). */
const USMAN: Family = {
  name: "Usman Tariq",
  cnic: "42101-4444444-4",
  phone: "03051234567",
  area: "Orangi",
  members: 4,
  income: 28000,
  status: "eligible",
};

/** Eligible family with 5 members (Large boundary). */
const FATIMA: Family = {
  name: "Fatima Noor",
  cnic: "42101-2222222-2",
  phone: "03031234567",
  area: "Malir",
  members: 5,
  income: 40000,
  status: "eligible",
};

/** Eligible family with 20 members (largest allowed). */
const HINA: Family = {
  name: "Hina Shah",
  cnic: "42201-5555555-5",
  phone: "03061234567",
  area: "Korangi",
  members: 20,
  income: 100000,
  status: "eligible",
};

describe("R19: The package follows family size and must fit in stock", () => {
  it("R19-a: Given a family with 3 members and full stock, when ration is given, then the package is Small 10/5/2/2/2", () => {
    const desk = makeDesk();

    const result = accept(desk.distribute(AHMED.cnic, "2026-12-05"));

    expect(result.package).toEqual(SMALL_PACKAGE);
  });

  it("R19-b: Given a family with 1 member, when ration is given, then the package is Small 10/5/2/2/2", () => {
    const desk = makeDesk({ families: [ZAINAB] });

    const result = accept(desk.distribute(ZAINAB.cnic, "2026-12-05"));

    expect(result.package).toEqual(SMALL_PACKAGE);
  });

  it("R19-c: Given a family with 4 members (boundary), when ration is given, then the package is Small 10/5/2/2/2", () => {
    const desk = makeDesk({ families: [USMAN] });

    const result = accept(desk.distribute(USMAN.cnic, "2026-12-05"));

    expect(result.package).toEqual(SMALL_PACKAGE);
  });

  it("R19-d: Given a family with 5 members (boundary), when ration is given, then the package is Large 20/10/4/4/4", () => {
    const desk = makeDesk({ families: [FATIMA] });

    const result = accept(desk.distribute(FATIMA.cnic, "2026-12-05"));

    expect(result.package).toEqual(LARGE_PACKAGE);
  });

  it("R19-e: Given a family with 20 members, when ration is given, then the package is Large 20/10/4/4/4", () => {
    const desk = makeDesk({ families: [HINA] });

    const result = accept(desk.distribute(HINA.cnic, "2026-12-05"));

    expect(result.package).toEqual(LARGE_PACKAGE);
  });

  it("R19-f: Given stock exactly 10/5/2/2/2, when a Small package is given, then it is accepted and stock becomes 0/0/0/0/0", () => {
    const desk = makeDesk({ stock: SMALL_PACKAGE });

    accept(desk.distribute(AHMED.cnic, "2026-12-05"));

    expect(desk.getStock()).toEqual(NO_STOCK);
  });

  it("R19-g: Given stock 10/5/2/2/1 with daal 1 short, when ration is requested, then it is refused naming daal and no item is reduced", () => {
    const shortStock = { ...SMALL_PACKAGE, daal: 1 };
    const desk = makeDesk({ stock: shortStock });

    const message = refuse(desk.distribute(AHMED.cnic, "2026-12-05"));

    expect(message.toLowerCase()).toContain("daal");
    expect(desk.getStock()).toEqual(shortStock);
    expectNoRation(desk);
  });

  it("R19-h: Given a 6-member family and daal 3 (3 short for Large), when ration is requested, then it is refused naming daal with stock unchanged", () => {
    const shortStock = { ...DEFAULT_STOCK, daal: 3 };
    const desk = makeDesk({ families: [withStatus(BILAL, "eligible")], stock: { daal: 3 } });

    const message = refuse(desk.distribute(BILAL.cnic, "2026-12-05"));

    expect(message.toLowerCase()).toContain("daal");
    expect(desk.getStock()).toEqual(shortStock);
    expectNoRation(desk);
  });

  it("R19-i: Given a family with 6 members and full stock, when ration is given, then the package is Large 20/10/4/4/4", () => {
    const desk = makeDesk({ families: [withStatus(BILAL, "eligible")] });

    const result = accept(desk.distribute(BILAL.cnic, "2026-12-05"));

    expect(result.package).toEqual(LARGE_PACKAGE);
  });
});
