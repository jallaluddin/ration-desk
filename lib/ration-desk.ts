/**
 * Ration Desk: the business rules.
 *
 * This file is the "contract". The lead's hidden tests call these exact names,
 * so keep every name, input and output below. You build the insides.
 *
 * Rules for this file:
 * - Only rules and data here. No React, no page code, no localStorage, no database.
 * - Every function returns a result. It never shows anything on the screen.
 */

export const AREAS = ["Naya Nazimabad", "Orangi", "Korangi", "Lyari", "Malir"] as const;
export const ITEMS = ["flour", "rice", "sugar", "oil", "daal"] as const;

export type Area = (typeof AREAS)[number];
export type Item = (typeof ITEMS)[number];
export type Status = "eligible" | "review" | "not_eligible";

/** What the volunteer types when registering a family. */
export type FamilyInput = {
  name: string;
  cnic: string; // like "42101-1234567-1"
  phone: string; // like "03001234567"
  area: string;
  members: number;
  income: number; // monthly income of the whole family, in rupees
};

export type Family = FamilyInput & { status: Status };

/** Every action returns { ok: true, ... } or { ok: false, error: "clear message" }. */
export type Fail = { ok: false; error: string };
export type Result<T = object> = ({ ok: true } & T) | Fail;

export type MonthlyReport = {
  familiesServed: number;
  byArea: Record<Area, number>; // every area, 0 if nobody was served there
  stockUsed: Record<Item, number>; // every item, 0 if none was used
  notServed: string[]; // CNICs of eligible families not served in this month, in the order they were registered
};

/** All saved data. The page saves this (for example in localStorage) and gives it back next time. */
export type DeskData = unknown;

/**
 * The shape of the ration desk state.
 * Each desk keeps its own data: two desks never share families, stock or slips.
 */
export type RationDesk = {
  registerFamily(input: FamilyInput): Result<{ status: Status }>;
  getFamily(cnic: string): Family | undefined;
  addStock(item: string, quantity: number): Result;
  getStock(): Record<Item, number>;
  getLowStockItems(): Item[];
  distribute(cnic: string, date: string): Result<{ slip: string; package: Record<Item, number> }>; // date like "2026-12-14"
  getMonthlyReport(month: string): MonthlyReport; // month like "2026-12"
  getData(): DeskData;
};

/** One saved ration: the slip, family, package, date and optional desk details (R21). */
type DistributionRecord = {
  slip: string;
  cnic: string;
  package: Record<Item, number>;
  date: string;
  time?: string;
  volunteer?: string;
};

/**
 * Issues the next slip for a month in the form RD-YYYYMM-NNNN (R21).
 * The sequence starts at 0001 each month and only advances on a successful ration.
 */
function issueSlip(month: string, slipCounters: Record<string, number>): string {
  const sequence = (slipCounters[month] ?? 0) + 1;
  slipCounters[month] = sequence;
  return `RD-${month}-${String(sequence).padStart(4, "0")}`;
}

/**
 * Finds this family's earlier ration in the same PKT calendar month (R18).
 * `month` is "YYYY-MM". Returns the earlier distribution or nothing.
 */
function hasReceivedThisMonth(
  distributions: DistributionRecord[],
  cnic: string,
  month: string
): DistributionRecord | undefined {
  return distributions.find(
    (record) => record.cnic === cnic && record.date.slice(0, 7) === month
  );
}

/** The package for a family size: Small for 1 to 4 members, Large for 5 to 20 (R19). */
function getPackageForSize(members: number): Record<Item, number> {
  if (members >= 5) {
    return { flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 };
  }
  return { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 };
}

/**
 * Checks every one of the five items before a distribution (R19).
 * All-or-nothing: returns the list of short items when any item is not enough.
 */
function hasEnoughStock(
  rPackage: Record<Item, number>,
  stock: Record<Item, number>
): { enough: true } | { enough: false; shortItems: Item[] } {
  const shortItems = ITEMS.filter((item) => (stock[item] || 0) < rPackage[item]);
  return shortItems.length === 0 ? { enough: true } : { enough: false, shortItems };
}

/** The saved rations dated in one PKT calendar month (R22). */
function rationsInMonth(distributions: DistributionRecord[], month: string): DistributionRecord[] {
  return distributions.filter((record) => record.date.slice(0, 7) === month);
}

/** How many distinct families received ration in the month (R22; one ration per family per month, R18). */
function countFamiliesServed(rations: DistributionRecord[]): number {
  return new Set(rations.map((record) => record.cnic)).size;
}

/** Families served in each area, with all five areas present, 0 included (R23). */
function countByArea(
  rations: DistributionRecord[],
  families: Record<string, Family>
): Record<Area, number> {
  const byArea = Object.fromEntries(AREAS.map((area) => [area, 0])) as Record<Area, number>;
  for (const record of rations) {
    const family = families[record.cnic];
    if (family && AREAS.includes(family.area as Area)) {
      byArea[family.area as Area] += 1;
    }
  }
  return byArea;
}

/** Package items handed out in the month, with all five items present, 0 included (R24). */
function sumStockUsed(rations: DistributionRecord[]): Record<Item, number> {
  const stockUsed = Object.fromEntries(ITEMS.map((item) => [item, 0])) as Record<Item, number>;
  for (const record of rations) {
    for (const item of ITEMS) {
      stockUsed[item] += record.package[item] ?? 0;
    }
  }
  return stockUsed;
}

/** Eligible families with no ration in the month, as CNICs in registration order (R25). */
function listNotServed(families: Record<string, Family>, rations: DistributionRecord[]): string[] {
  const served = new Set(rations.map((record) => record.cnic));
  return Object.values(families)
    .filter((family) => family.status === "eligible" && !served.has(family.cnic))
    .map((family) => family.cnic);
}

/**
 * Creates a new ration desk with initial state.
 * If saved data is provided, the desk continues from that state.
 */
export function createRationDesk(saved?: DeskData): RationDesk {
  // Initial stock: 5 items, all starting at 0
  const initialStock: Record<Item, number> = {
    flour: 0,
    rice: 0,
    sugar: 0,
    oil: 0,
    daal: 0,
  };

  // If there is saved data, restore stock from it; otherwise use initial stock
  let stock: Record<Item, number> = initialStock;
  if (saved && typeof saved === "object" && "stock" in saved) {
    const savedStock = (saved as any).stock;
    if (typeof savedStock === "object") {
      stock = {
        flour: savedStock.flour ?? 0,
        rice: savedStock.rice ?? 0,
        sugar: savedStock.sugar ?? 0,
        oil: savedStock.oil ?? 0,
        daal: savedStock.daal ?? 0,
      };
    }
  }

  // Simple in-memory family store
  const families: Record<string, Family> = (saved as any)?.families || {};

  // Saved distribution history and the per-month slip counter (R18, R21)
  const distributions: DistributionRecord[] = Array.isArray((saved as any)?.distributions)
    ? (saved as any).distributions
    : [];
  const slipCounters: Record<string, number> = (saved as any)?.slipCounters || {};

  // Track reasons for stock additions (for supervisor-visible reasons)
  const stockReasons: Record<Item, string[]> = {
    flour: [],
    rice: [],
    sugar: [],
    oil: [],
    daal: [],
  };

  return {
    /** Validates the area field. Must be one of the approved areas. */
    registerFamily(input: FamilyInput): Result<{ status: Status }> {
      const result = submitFamily({
        name: input.name,
        cnic: input.cnic,
        phone: input.phone,
        area: input.area,
        members: String(input.members),
        income: String(input.income),
      });

      if (!result.success || !result.family) {
        return { ok: false, error: result.errors.join("; ") || "Family could not be registered" };
      }

      const status: Status =
        result.family.status === "not-eligible" ? "not_eligible" : (result.family.status as Status);

      // Save the family so the distribution desk can find it by CNIC.
      // R10: nothing is saved when a field is invalid (handled above).
      families[input.cnic] = { ...input, status };

      return { ok: true, status };
    },

    /** Get a family by CNIC */
    getFamily(cnic: string): Family | undefined {
      return families[cnic];
    },

    /** Add stock for an item. Only whole numbers > 0 are accepted. */
    addStock(item: string, quantity: number): Result {
      // Validate item
      if (!ITEMS.includes(item as Item)) {
        return { ok: false, error: `Invalid stock item: ${item}` };
      }

      // Validate quantity: must be whole number > 0
      if (!Number.isInteger(quantity) || quantity <= 0) {
        return { ok: false, error: `Quantity must be a whole number greater than 0` };
      }

      // Add stock
      stock[item as Item] = (stock[item as Item] || 0) + quantity;

      // Record reason for supervisor-added stock
      stockReasons[item as Item].push(`Added ${quantity} ${item}`);

      return { ok: true };
    },

    /** Get current stock levels for all 5 items */
    getStock(): Record<Item, number> {
      return { ...stock };
    },

    /** Get items that are at or below the low-stock threshold */
    getLowStockItems(): Item[] {
      const threshold: Record<Item, number> = {
        flour: 10, // one Small Package in kg
        rice: 5,
        sugar: 2,
        oil: 2, // one Small Package in litres
        daal: 2,
      };
      return ITEMS.filter(
        (item) => item in threshold && (stock[item as Item] || 0) <= threshold[item as Item]
      ) as Item[];
    },

    /** Distribute ration to a family by CNIC on a given date */
    distribute(cnic: string, date: string): Result<{ slip: string; package: Record<Item, number> }> {
      // R17: check the CNIC format first, so a malformed CNIC is never
      // reported as "not registered".
      const cnicResult = validateCnic(cnic);
      if (!cnicResult.valid) {
        return { ok: false, error: cnicResult.message ?? "CNIC must be in format 42101-1234567-1" };
      }

      // R17: then the family must be registered.
      const family = this.getFamily(cnic);
      if (!family) {
        return { ok: false, error: "This CNIC is not registered. Register the family first." };
      }

      // R16: only eligible families get ration. A review family waits for a
      // supervisor decision; a not eligible family is refused.
      if (family.status === "review") {
        return {
          ok: false,
          error: "This family is under review. No ration can be given until a supervisor approves.",
        };
      }
      if (family.status === "not_eligible") {
        return { ok: false, error: "This family is not eligible for ration." };
      }

      // R18: one ration per family per PKT calendar month. A refused attempt
      // is not a ration, so it saves nothing and can be retried.
      const month = date.slice(0, 7);
      const earlierRation = hasReceivedThisMonth(distributions, cnic, month);
      if (earlierRation) {
        return {
          ok: false,
          error: `This family already received ration on ${earlierRation.date}, slip ${earlierRation.slip}.`,
        };
      }

      // Determine package size based on family members
      const members = family.members;
      if (members < 1) {
        return { ok: false, error: "Family members must be at least 1 to receive ration" };
      }

      // R19: the package follows family size.
      const rPackage = getPackageForSize(members);

      // R19: all five items must be enough. If any one is short, refuse the
      // whole distribution and name the short item(s); nothing is deducted.
      const stockCheck = hasEnoughStock(rPackage, stock);
      if (!stockCheck.enough) {
        return {
          ok: false,
          error: `Not enough stock for: ${stockCheck.shortItems.join(", ")}. Stock unchanged.`,
        };
      }

      // Reduce stock by package amounts
      for (const item of ITEMS) {
        stock[item] = (stock[item] || 0) - rPackage[item];
        // Ensure stock never goes below 0 (safety check)
        if (stock[item] < 0) {
          stock[item] = 0;
        }
      }

      // R21: issue the next slip for the month (PKT date) and save the record.
      // Only a successful ration reaches this point, so a refusal leaves the
      // slip sequence without a gap.
      const slip = issueSlip(month.replace("-", ""), slipCounters);
      distributions.push({ slip, cnic, package: rPackage, date });

      return {
        ok: true,
        slip,
        package: rPackage,
      };
    },

    /** Get the monthly report for one PKT calendar month (R22 to R25). */
    getMonthlyReport(month: string): MonthlyReport {
      const rations = rationsInMonth(distributions, month);

      return {
        familiesServed: countFamiliesServed(rations),
        byArea: countByArea(rations, families),
        stockUsed: sumStockUsed(rations),
        notServed: listNotServed(families, rations),
      };
    },

    /** Get all saved data for persistence */
    getData(): DeskData {
      return {
        families: families as Record<string, Family>,
        stock: stock,
        stockReasons,
        distributions,
        slipCounters,
      };
    },
  };
}

/** Validates the area field. Must be one of the approved areas. */
export function validateArea(area: string): { valid: boolean; message?: string } {
  if (AREAS.includes(area as Area)) {
    return { valid: true };
  }
  return {
    valid: false,
    message: `Area must be one of: ${AREAS.join(", ")}`,
  };
}

/** Validates the family members field. Must be a whole number from 1 to 20. */
export function validateMembers(members: string): { valid: boolean; message?: string } {
  const num = Number(members);
  if (Number.isInteger(num) && num >= 1 && num <= 20) {
    return { valid: true };
  }
  return {
    valid: false,
    message: "Family members must be a whole number between 1 and 20",
  };
}
/** Hides the middle of a CNIC (R9): "42101-1234567-1" becomes "42101-*******-1". */
export function maskCnic(cnic: string): string {
  // CNIC format: 5 digits - 7 digits - 1 digit (checksum)
  // Keep the area code and the last digit, hide the middle 7 digits.
  return cnic.replace(/^(\d{5})-\d{7}-(\d)$/, "$1-*******-$2");
}

/** Validates the head of family name. Must not be empty. */
export function validateHeadOfFamily(name: string): { valid: boolean; message?: string } {
  if (!name || name.trim() === "") {
    return { valid: false, message: "Head of family name is required" };
  }
  return { valid: true };
}

/** Validates the CNIC format. Must be 5 digits - 7 digits - 1 digit. */
export function validateCnic(cnic: string): { valid: boolean; message?: string } {
  if (/^\d{5}-\d{7}-\d{1}$/.test(cnic)) {
    return { valid: true };
  }
  return {
    valid: false,
    message: "CNIC must be in format 42101-1234567-1",
  };
}

/** Validates the phone number. Must be 11 digits starting with 030. */
export function validatePhone(phone: string): { valid: boolean; message?: string } {
  if (/^030\d{8}$/.test(phone)) {
    return { valid: true };
  }
  return {
    valid: false,
    message: "Phone must be 11 digits starting with 03",
  };
}

/** Validates the monthly income. Must be a positive whole number. */
export function validateIncome(income: string): { valid: boolean; message?: string } {
  const num = Number(income);
  if (Number.isInteger(num) && num > 0) {
    return { valid: true };
  }
  return {
    valid: false,
    message: "Monthly income must be a positive whole number",
  };
}

/** Checks if a CNIC is already in the list of existing CNICs. */
export function isCnicDuplicate(cnic: string, existingCnics: string[]): boolean {
  return existingCnics.includes(cnic);
}

/** Applies a supervisor decision to override the eligibility category.
 *  - For "review" category: "approve" makes it "eligible", "reject" makes it "not-eligible"
 *  - For "eligible" or "not-eligible": decision is ignored, category unchanged
 */
export function applySupervisorDecision(
  category: "eligible" | "review" | "not-eligible",
  decision: "approve" | "reject"
): "eligible" | "not-eligible" {
  if (category === "review") {
    if (decision === "approve") {
      return "eligible";
    }
    // decision === "reject"
    return "not-eligible";
  }
  // For "eligible" or "not-eligible", decision has no effect
  return category;
}

/** Calculates eligibility category based on income per person.
 *  - eligible: income per person ≤ 8000
 *  - review: income per person > 8000 and < 12000
 *  - not-eligible: income per person ≥ 12000
 *
 * Supervisor can override a "review" category to "eligible" or "not-eligible".
 */
export function calculateEligibility(monthlyIncome: number, members: number): { category: "eligible" | "review" | "not-eligible"; message: string } {
  const incomePerPerson = monthlyIncome / members;

  let category: "eligible" | "review" | "not-eligible";
  let message: string;

  if (incomePerPerson <= 8000) {
    category = "eligible";
    message = "Eligible";
  } else if (incomePerPerson < 12000) {
    // Review category: supervisor can approve or reject
    category = "review";
    message = "Under review";
  } else {
    // Not eligible: at or above 12000, no supervisor override
    category = "not-eligible";
    message = "Not eligible";
  }

  return { category, message };
}

/** Submits a family form, validating all fields. Returns success/failure with errors. */
export function submitFamily(formData: {
  name: string;
  cnic: string;
  phone: string;
  area: string;
  members: string;
  income: string;
}): { success: boolean; errors: string[]; family?: { status: string } } {
  const errors: string[] = [];

  // Validate head of family
  const nameResult = validateHeadOfFamily(formData.name);
  if (!nameResult.valid) {
    errors.push(nameResult.message!);
  }

  // Validate CNIC
  const cnicResult = validateCnic(formData.cnic);
  if (!cnicResult.valid) {
    errors.push(cnicResult.message!);
  }

  // Validate phone
  const phoneResult = validatePhone(formData.phone);
  if (!phoneResult.valid) {
    errors.push(phoneResult.message!);
  }

  // Validate area
  const areaResult = validateArea(formData.area);
  if (!areaResult.valid) {
    errors.push(areaResult.message!);
  }

  // Validate members
  const membersResult = validateMembers(formData.members);
  if (!membersResult.valid) {
    errors.push(membersResult.message!);
  }

  // Validate income
  const incomeResult = validateIncome(formData.income);
  if (!incomeResult.valid) {
    errors.push(incomeResult.message!);
  }

  // If there are any validation errors, return failure
  if (errors.length > 0) {
    return { success: false, errors };
  }

  // All validations passed - create family record
  const income = Number(formData.income);
  const membersNum = Number(formData.members);
  const incomePerPerson = income / membersNum;
  let category: "eligible" | "review" | "not-eligible";

  if (incomePerPerson <= 8000) {
    category = "eligible";
  } else if (incomePerPerson <= 12000) {
    category = "review";
  } else {
    category = "not-eligible";
  }

  return {
    success: true,
    errors: [],
    family: { status: category },
  };
}