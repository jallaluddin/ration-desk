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
/** Hides the middle of a CNIC: "42101-1234567-1" becomes "42101-***-*-1". */
export function maskCnic(cnic: string): string {
  // CNIC format: 5 digits - 7 digits - 1 digit (checksum)
  // Always mask middle 7 digits, always show "-1" at the end
  return cnic.replace(/^(\d{5})-\d{7}-\d{1}$/, "$1-***-*-1");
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
 * Families at or above 12000 per person are not eligible with no supervisor override.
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

/**
 * Makes a desk. With saved data (from getData), it continues from that data.
 * Each desk keeps its own data: two desks never share families, stock or slips.
 */
export function createRationDesk(saved?: DeskData): RationDesk {
  throw new Error("Not built yet");
}
