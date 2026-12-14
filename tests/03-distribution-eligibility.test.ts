import { describe, expect, it } from "vitest";
import {
  AHMED,
  BILAL,
  DEFAULT_STOCK,
  LARGE_PACKAGE,
  MALFORMED_CNIC,
  SANA,
  SMALL_PACKAGE,
  UNREGISTERED_CNIC,
  accept,
  expectNoRation,
  makeDesk,
  refuse,
  withStatus,
} from "./03-distribution-helpers";

/**
 * Acceptance tests for Feature 3, Task 1: R16-a to R16-e and R17-a to R17-c.
 *
 * All families, CNICs, phone numbers and areas in the fixtures are fictional.
 * `distribute(cnic, date)` takes a PKT date ("YYYY-MM-DD").
 */

describe("R16: Only eligible families get ration", () => {
  it("R16-a: Given eligible Ahmed Khan, when his CNIC is entered on 2026-12-05, then he gets the Small package and slip RD-202612-0001", () => {
    const desk = makeDesk();

    const result = accept(desk.distribute(AHMED.cnic, "2026-12-05"));

    expect(result.slip).toBe("RD-202612-0001");
    expect(result.package).toEqual(SMALL_PACKAGE);
  });

  it("R16-b: Given review Bilal Ahmed, when his CNIC is entered, then it is refused as under review and nothing changes", () => {
    const desk = makeDesk({ families: [BILAL] });

    const message = refuse(desk.distribute(BILAL.cnic, "2026-12-05"));

    expect(message).toBe(
      "This family is under review. No ration can be given until a supervisor approves."
    );
    expect(desk.getStock()).toEqual(DEFAULT_STOCK);
    expectNoRation(desk);
  });

  it("R16-c: Given not eligible Sana Malik, when her CNIC is entered, then it is refused as not eligible and nothing changes", () => {
    const desk = makeDesk({ families: [SANA] });

    const message = refuse(desk.distribute(SANA.cnic, "2026-12-05"));

    expect(message).toBe("This family is not eligible for ration.");
    expect(desk.getStock()).toEqual(DEFAULT_STOCK);
    expectNoRation(desk);
  });

  it("R16-d: Given review Bilal Ahmed was approved by a supervisor, when his CNIC is entered, then he gets the Large package with a slip", () => {
    const desk = makeDesk({ families: [withStatus(BILAL, "eligible")] });

    const result = accept(desk.distribute(BILAL.cnic, "2026-12-05"));

    expect(result.package).toEqual(LARGE_PACKAGE);
    expect(result.slip).toMatch(/^RD-202612-\d{4}$/);
  });

  it("R16-e: Given review Bilal Ahmed was rejected by a supervisor, when his CNIC is entered, then it is refused as not eligible and nothing changes", () => {
    const desk = makeDesk({ families: [withStatus(BILAL, "not_eligible")] });

    const message = refuse(desk.distribute(BILAL.cnic, "2026-12-05"));

    expect(message).toBe("This family is not eligible for ration.");
    expect(desk.getStock()).toEqual(DEFAULT_STOCK);
    expectNoRation(desk);
  });
});

describe("R17: The CNIC must be well formed and registered", () => {
  it("R17-a: Given unregistered 42101-9999999-9, when it is entered, then it is refused as not registered and nothing changes", () => {
    const desk = makeDesk();

    const message = refuse(desk.distribute(UNREGISTERED_CNIC, "2026-12-05"));

    expect(message).toBe("This CNIC is not registered. Register the family first.");
    expect(desk.getStock()).toEqual(DEFAULT_STOCK);
    expectNoRation(desk);
  });

  it("R17-b: Given the malformed CNIC 42101-12345-1, when it is entered, then the format message is shown, not not registered", () => {
    const desk = makeDesk();

    const message = refuse(desk.distribute(MALFORMED_CNIC, "2026-12-05"));

    expect(message).toBe("CNIC must be in format 42101-1234567-1");
    expect(message).not.toContain("not registered");
    expect(desk.getStock()).toEqual(DEFAULT_STOCK);
    expectNoRation(desk);
  });

  it("R17-c: Given registered eligible Ahmed Khan, when his CNIC is entered, then the family is found and the distribution passes the other checks", () => {
    const desk = makeDesk();

    expect(desk.getFamily(AHMED.cnic)).toBeDefined();

    const result = accept(desk.distribute(AHMED.cnic, "2026-12-05"));

    expect(result.package).toEqual(SMALL_PACKAGE);
    expect(result.slip).toMatch(/^RD-202612-\d{4}$/);
  });
});
