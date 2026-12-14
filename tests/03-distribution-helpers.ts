import { expect } from "vitest";
import { createRationDesk, type Family, type Item, type RationDesk } from "@/lib/ration-desk";

/**
 * Shared fixtures for the Feature 3 distribution tests.
 *
 * All families, CNICs, phone numbers and areas below are fictional.
 * The stock values are the spec's default stock: 100/50/20/20/20.
 */

/** Spec default stock, in the order flour, rice, sugar, oil, daal. */
export const DEFAULT_STOCK: Record<Item, number> = {
  flour: 100,
  rice: 50,
  sugar: 20,
  oil: 20,
  daal: 20,
};

/** Small package for 1 to 4 members (R19). */
export const SMALL_PACKAGE: Record<Item, number> = {
  flour: 10,
  rice: 5,
  sugar: 2,
  oil: 2,
  daal: 2,
};

/** Large package for 5 to 20 members (R19). */
export const LARGE_PACKAGE: Record<Item, number> = {
  flour: 20,
  rice: 10,
  sugar: 4,
  oil: 4,
  daal: 4,
};

/** Eligible head of family with 3 members (Small package). */
export const AHMED: Family = {
  name: "Ahmed Khan",
  cnic: "42101-1234567-1",
  phone: "03001234567",
  area: "Korangi",
  members: 3,
  income: 21000,
  status: "eligible",
};

/** Family under review with 6 members (Large package once approved). */
export const BILAL: Family = {
  name: "Bilal Ahmed",
  cnic: "42101-7654321-3",
  phone: "03011234567",
  area: "Orangi",
  members: 6,
  income: 54000,
  status: "review",
};

/** Family that is not eligible, with 2 members. */
export const SANA: Family = {
  name: "Sana Malik",
  cnic: "42201-1111111-9",
  phone: "03021234567",
  area: "Lyari",
  members: 2,
  income: 30000,
  status: "not_eligible",
};

/** A well-formed CNIC that is not registered. */
export const UNREGISTERED_CNIC = "42101-9999999-9";

/** A CNIC in the wrong format (too short). */
export const MALFORMED_CNIC = "42101-12345-1";

/** One saved distribution record (plan section 3). */
export type DistributionRecord = {
  slip: string;
  cnic: string;
  package: Record<Item, number>;
  date: string;
  time?: string;
  volunteer?: string;
};

/** The distribution parts of the saved data returned by getData(). */
export type SavedData = {
  distributions?: DistributionRecord[];
  slipCounters?: Record<string, number>;
};

export type DistributionResult = ReturnType<RationDesk["distribute"]>;

export type DeskOptions = {
  families?: Family[];
  stock?: Partial<Record<Item, number>>;
  distributions?: DistributionRecord[];
  slipCounters?: Record<string, number>;
};

/**
 * Creates a desk with the fictional families, default stock and any earlier
 * distributions or slip counters a test needs.
 */
export function makeDesk(options: DeskOptions = {}): RationDesk {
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

/** Returns the same family with a different status (after a supervisor decision). */
export function withStatus(family: Family, status: Family["status"]): Family {
  return { ...family, status };
}

/** Reads the saved data as the distribution shape from the plan. */
export function saved(desk: RationDesk): SavedData {
  return desk.getData() as SavedData;
}

/** Expects a refusal and returns its message. */
export function refuse(result: DistributionResult): string {
  expect(result.ok).toBe(false);
  return result.ok ? "" : result.error;
}

/** Expects a ration to be given and returns the slip and package. */
export function accept(
  result: DistributionResult
): { slip: string; package: Record<Item, number> } {
  if (!result.ok) {
    throw new Error(`Expected the ration to be given, but it was refused: ${result.error}`);
  }
  return result;
}

/** A refusal must record no ration and must not advance the month's slip counter. */
export function expectNoRation(desk: RationDesk, month = "202612"): void {
  const data = saved(desk);
  expect(data.distributions ?? []).toHaveLength(0);
  expect(data.slipCounters?.[month] ?? 0).toBe(0);
}
