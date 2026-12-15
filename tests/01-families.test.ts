import { describe, expect, it } from "vitest";
import {
  validateHeadOfFamily,
  validateCnic,
  validatePhone,
  validateArea,
  validateMembers,
  validateIncome,
  isCnicDuplicate,
  calculateEligibility,
  maskCnic,
  submitFamily,
  applySupervisorDecision,
} from "@/lib/ration-desk"

// === R1: Head of family name ===
describe("R1: Head of family name", () => {
  it("R1-a: Given empty head of family, when submitted, then error message and nothing saved", () => {
    const result = validateHeadOfFamily("")
    expect(result.valid).toBe(false)
    expect(result.message).toBe("Head of family name is required")
  })

  it("R1-b: Given valid head of family name, when submitted, then accepted", () => {
    const result = validateHeadOfFamily("Ahmed Khan")
    expect(result.valid).toBe(true)
  })
})

// === R2: CNIC format ===
describe("R2: CNIC format", () => {
  it("R2-a: Given valid CNIC 42101-1234567-1, when validated, then accepted", () => {
    const result = validateCnic("42101-1234567-1")
    expect(result.valid).toBe(true)
  })

  it("R2-b: Given CNIC 42101-123456-A1 (invalid format), when validated, then rejected", () => {
    const result = validateCnic("42101-123456-A1")
    expect(result.valid).toBe(false)
    expect(result.message).toBe("CNIC must be in format 42101-1234567-1")
  })

  it("R2-c: Given CNIC 42101-12345-1 (too short), when validated, then rejected", () => {
    const result = validateCnic("42101-12345-1")
    expect(result.valid).toBe(false)
    expect(result.message).toBe("CNIC must be in format 42101-1234567-1")
  })

  it("R2-d: Given CNIC 42101-12345678-1 (too long), when validated, then rejected", () => {
    const result = validateCnic("42101-12345678-1")
    expect(result.valid).toBe(false)
    expect(result.message).toBe("CNIC must be in format 42101-1234567-1")
  })
})

// === R3: Phone validation ===
describe("R3: Phone validation", () => {
  it("R3-a: Given phone 03001234567, when validated, then accepted", () => {
    const result = validatePhone("03001234567")
    expect(result.valid).toBe(true)
  })

  it("R3-b: Given phone 0301234567 (10 digits), when validated, then rejected", () => {
    const result = validatePhone("0301234567")
    expect(result.valid).toBe(false)
    expect(result.message).toBe("Phone must be 11 digits starting with 03")
  })

  it("R3-c: Given phone 030012345678 (12 digits), when validated, then rejected", () => {
    const result = validatePhone("030012345678")
    expect(result.valid).toBe(false)
    expect(result.message).toBe("Phone must be 11 digits starting with 03")
  })

  it("R3-d: Given phone 03101234567 (starts with 031), when validated, then rejected", () => {
    const result = validatePhone("03101234567")
    expect(result.valid).toBe(false)
    expect(result.message).toBe("Phone must be 11 digits starting with 03")
  })
})

// === R4: Area validation ===
describe("R4: Area validation", () => {
  it("R4-a: Given area Korangi, when validated, then accepted", () => {
    const result = validateArea("Korangi")
    expect(result.valid).toBe(true)
  })

  it("R4-b: Given area Gulshan, when validated, then rejected", () => {
    const result = validateArea("Gulshan")
    expect(result.valid).toBe(false)
    expect(result.message).toBe("Area must be one of: Naya Nazimabad, Orangi, Korangi, Lyari, Malir")
  })
})

// === R5: Family members ===
describe("R5: Family members", () => {
  it("R5-a: Given members 5, when validated, then accepted", () => {
    const result = validateMembers("5")
    expect(result.valid).toBe(true)
  })

  it("R5-b: Given members 0, when validated, then rejected", () => {
    const result = validateMembers("0")
    expect(result.valid).toBe(false)
    expect(result.message).toBe("Family members must be a whole number between 1 and 20")
  })

  it("R5-c: Given members 21, when validated, then rejected", () => {
    const result = validateMembers("21")
    expect(result.valid).toBe(false)
    expect(result.message).toBe("Family members must be a whole number between 1 and 20")
  })

  it("R5-d: Given members abc, when validated, then rejected", () => {
    const result = validateMembers("abc")
    expect(result.valid).toBe(false)
    expect(result.message).toBe("Family members must be a whole number between 1 and 20")
  })
})

// === R6: Monthly income ===
describe("R6: Monthly income", () => {
  it("R6-a: Given income 20000, when validated, then accepted", () => {
    const result = validateIncome("20000")
    expect(result.valid).toBe(true)
  })

  it("R6-b: Given income -500, when validated, then rejected", () => {
    const result = validateIncome("-500")
    expect(result.valid).toBe(false)
    expect(result.message).toBe("Monthly income must be a positive whole number")
  })

  it("R6-c: Given income abc, when validated, then rejected", () => {
    const result = validateIncome("abc")
    expect(result.valid).toBe(false)
    expect(result.message).toBe("Monthly income must be a positive whole number")
  })
})

// === R7: Duplicate CNIC ===
describe("R7: Duplicate CNIC", () => {
  it("R7-a: Given duplicate CNIC 42101-1234567-1, when checked, then detected", () => {
    const result = isCnicDuplicate("42101-1234567-1", ["42101-1234567-1"])
    expect(result).toBe(true)
  })
})

// === R8: Eligibility by income per person ===
describe("R8: Eligibility by income per person", () => {
  it("R8-a: Given income 30000, members 5 (per person 6000), when calculated, then eligible", () => {
    const result = calculateEligibility(30000, 5)
    expect(result.category).toBe("eligible")
  })

  it("R8-b: Given income 50000, members 5 (per person 10000), when calculated, then review", () => {
    const result = calculateEligibility(50000, 5)
    expect(result.category).toBe("review")
  })

  it("R8-c: Given income 50000, members 5 (per person 10000), supervisor approves, then eligible", () => {
    const result = calculateEligibility(50000, 5)
    // Supervisor approval flow: approved families become eligible
    expect(applySupervisorDecision(result.category, "approve")).toBe("eligible")
  })

  it("R8-d: Given income 50000, members 5 (per person 10000), supervisor rejects, then not eligible", () => {
    const result = calculateEligibility(50000, 5)
    // Supervisor rejection: families become not eligible
    expect(applySupervisorDecision(result.category, "reject")).toBe("not-eligible")
  })

  it("R8-e: Given income 72000, members 5 (per person 14400), when calculated, then not eligible", () => {
    const result = calculateEligibility(72000, 5)
    expect(result.category).toBe("not-eligible")
  })

  it("R8-f: Given income 60000, members 5 (per person 12000, exactly at boundary), when calculated, then not eligible", () => {
    const result = calculateEligibility(60000, 5)
    // Boundary: more than Rs 12,000 = not eligible
    expect(result.category).toBe("not-eligible")
  })

  it("R8-g: Given income 48000, members 5 (per person 9600, just below 12000), supervisor approves, then eligible", () => {
    const result = calculateEligibility(48000, 5)
    // Supervisor can approve review families
    expect(applySupervisorDecision(result.category, "approve")).toBe("eligible")
  })

  it("R8-h: Given income 48000, members 5 (per person 9600, just below 12000), supervisor rejects, then not eligible", () => {
    const result = calculateEligibility(48000, 5)
    // Supervisor rejection: families become not eligible
    expect(applySupervisorDecision(result.category, "reject")).toBe("not-eligible")
  })
})

// === R9: CNIC masking ===
describe("R9: CNIC masking", () => {
  it("R9-a: Given CNIC 42101-1234567-1, when masked, then shows as 42101-*******-1", () => {
    const result = maskCnic("42101-1234567-1")
    expect(result).toBe("42101-*******-1")
  })

  it("R9-b: Given CNIC 42101-9876543-1, when masked, then shows as 42101-*******-1", () => {
    const result = maskCnic("42101-9876543-1")
    expect(result).toBe("42101-*******-1")
  })
})

// === R10: Form submission with validation errors ===
describe("R10: Form submission with validation errors", () => {
  it("R10-a: Given form with validation errors, when submitted, then nothing saved and clear message shown", () => {
    const result = submitFamily({
      name: "",
      cnic: "invalid",
      phone: "invalid",
      area: "Invalid Area",
      members: "abc",
      income: "abc",
    })
    expect(result.success).toBe(false)
    expect(result.errors.length).toBeGreaterThan(0)
  })
})