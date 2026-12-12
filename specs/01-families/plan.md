# Plan: 01 Families

- Spec: specs/01-families/spec.md

## 1. Approach
The feature will be built using Test-Driven Development. First, tests are written for every acceptance criterion in the spec. Then, the core business logic in `lib/ration-desk.ts` is implemented to pass all tests. The UI components in `app/` will use these functions for form validation and eligibility determination. All validation and eligibility rules (R1-R10) are kept independent of React, browser APIs, and database code in the business logic module.

## 2. Files
| File | New or changed | What it does |
|---|---|---|
| `specs/01-families/spec.md` | Updated | Specification with all 10 rules and acceptance criteria |
| `specs/01-families/tasks.md` | New | Ordered tasks for tests and implementation |
| `lib/ration-desk.ts` | New | Core business logic: validation, income-per-person calculation, eligibility |
| `app/(routes)/families/*.tsx` | New | UI components for family registration and display |
| `tests/families/*.test.ts` | New | Vitest test suite for all acceptance criteria |

## 3. Data
Families are represented with: headOfFamily (string), cnic (string), phone (string), area (string from approved list), members (number 1-20), monthlyIncome (number). Income per person = monthlyIncome / members. Eligibility: eligible (≤ 8000), review (> 8000 and ≤ 12000), not eligible (> 12000).

Example family: `{ headOfFamily: "Ahmed Khan", cnic: "42101-1234567-1", phone: "03001234567", area: "Korangi", members: 5, monthlyIncome: 50000 }` → income per person = 10000 → review.

## 4. Functions
| Function | Input | Output | Rules |
|---|---|---|---|
| `validateHeadOfFamily(name: string): { valid: boolean; message?: string }` | Head of family name | `{ valid: true }` or `{ valid: false, message: "Head of family name is required" }` | R1 |
| `validateCnic(cnic: string): { valid: boolean; message?: string }` | CNIC string | `{ valid: true }` or `{ valid: false, message: "CNIC must be in format 42101-1234567-1" }` | R2 |
| `validatePhone(phone: string): { valid: boolean; message?: string }` | Phone string | `{ valid: true }` or `{ valid: false, message: "Phone must be 11 digits starting with 03" }` | R3 |
| `validateArea(area: string): { valid: boolean; message?: string }` | Area string | `{ valid: true }` or `{ valid: false, message: "Area must be one of: Naya Nazimabad, Orangi, Korangi, Lyari, Malir" }` | R4 |
| `validateMembers(members: string): { valid: boolean; message?: string }` | Members string | `{ valid: true }` or `{ valid: false, message: "Family members must be a whole number between 1 and 20" }` | R5 |
| `validateIncome(income: string): { valid: boolean; message?: string }` | Income string | `{ valid: true }` or `{ valid: false, message: "Monthly income must be a positive whole number" }` | R6 |
| `isCnicDuplicate(cnic: string, existingCnics: string[]): boolean` | CNIC and list | `true` if duplicate | R7 |
| `calculateEligibility(monthlyIncome: number, members: number): { category: "eligible" | "review" | "not-eligible"; message: string }` | Income and members | Eligibility category and message | R8 |
| `maskCnic(cnic: string): string` | Full CNIC | Masked CNIC (42101-\*\*\*\*\*\*\*-1) | R9 |
| `submitFamily(formData): { success: boolean; errors: string[]; family?: }` | Form data | Result of submission | R10 |

## 5. Screens
- Family registration form with fields for head of family name, CNIC, phone, area selector, family members, monthly income
- Validation error messages displayed inline for each invalid field
- Eligibility result: "Eligible", "Under Review", or "Not Eligible" with explanation
- CNIC displayed masked: 42101-**\*\*\*\*\*\*-1
- Clear submit button and reset button

## 6. Test plan
| Test name | Checks criterion | Test file |
|---|---|---|
| `R1-a: empty head of family` | R1 — head of family required | `tests/families/validation.test.ts` |
| `R1-b: valid head of family` | R1 — head of family accepted | `tests/families/validation.test.ts` |
| `R2-a: valid CNIC format` | R2 — CNIC format accepted | `tests/families/validation.test.ts` |
| `R2-b: invalid CNIC too short` | R2 — CNIC format rejected | `tests/families/validation.test.ts` |
| `R2-c: invalid CNIC too long` | R2 — CNIC format rejected | `tests/families/validation.test.ts` |
| `R3-a: valid phone 03001234567` | R3 — phone accepted | `tests/families/validation.test.ts` |
| `R3-b: phone 10 digits` | R3 — phone rejected | `tests/families/validation.test.ts` |
| `R3-c: phone 12 digits` | R3 — phone rejected | `tests/families/validation.test.ts` |
| `R3-d: phone starts with 031` | R3 — phone rejected | `tests/families/validation.test.ts` |
| `R4-a: valid area Korangi` | R4 — area accepted | `tests/families/validation.test.ts` |
| `R4-b: invalid area Gulshan` | R4 — area rejected | `tests/families/validation.test.ts` |
| `R5-a: valid members 5` | R5 — members accepted | `tests/families/validation.test.ts` |
| `R5-b: members 0` | R5 — members below range | `tests/families/validation.test.ts` |
| `R5-c: members 21` | R5 — members above range | `tests/families/validation.test.ts` |
| `R5-d: members abc` | R5 — non-numeric members | `tests/families/validation.test.ts` |
| `R6-a: valid income 20000` | R6 — income accepted | `tests/families/validation.test.ts` |
| `R6-b: income -500` | R6 — negative income rejected | `tests/families/validation.test.ts` |
| `R6-c: income abc` | R6 — non-numeric income | `tests/families/validation.test.ts` |
| `R7-a: duplicate CNIC` | R7 — duplicate prevented | `tests/families/eligibility.test.ts` |
| `R8-a: income 30000, members 5 → eligible` | R8 — ≤ 8000 per person | `tests/families/eligibility.test.ts` |
| `R8-b: income 50000, members 5 → review` | R8 — > 8000 and ≤ 12000 | `tests/families/eligibility.test.ts` |
| `R8-c: income 50000, members 5 → eligible after approval` | R8 — review → eligible | `tests/families/eligibility.test.ts` |
| `R8-d: income 50000, members 5 → not eligible after rejection` | R8 — review → not eligible | `tests/families/eligibility.test.ts` |
| `R8-e: income 72000, members 5 → not eligible` | R8 — > 12000 per person | `tests/families/eligibility.test.ts` |
| `R8-f: income 60000, members 5 → not eligible (at 12000)` | R8 — at boundary | `tests/families/eligibility.test.ts` |
| `R8-g: income 48000, members 5 → eligible after approval` | R8 — just below 12000 | `tests/families/eligibility.test.ts` |
| `R8-h: income 48000, members 5 → not eligible after rejection` | R8 — just below 12000 | `tests/families/eligibility.test.ts` |
| `R9-a: CNIC masking 42101-1234567-1` | R9 — CNIC masked | `tests/families/masking.test.ts` |
| `R9-b: CNIC masking 42101-9876543-1` | R9 — CNIC masked | `tests/families/masking.test.ts` |
| `R10-a: form with errors saves nothing` | R10 — validation prevents save | `tests/families/submission.test.ts` |

## 7. Risks
- Form validation order: if validation runs out of order, some errors may be missed; tests will catch this.
- Income per person boundary edge cases: exactly Rs 8,000 or Rs 12,000 must be classified correctly (≤ 8000 = eligible, > 8000 and ≤ 12000 = review, > 12000 = not eligible).
- Supervisor approve/reject flow for "review" families must be clearly separated from automatic eligibility.
- Duplicate CNIC detection must work across form submissions.
