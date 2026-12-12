# Tasks: 01 Families

- Plan: specs/01-families/plan.md

> Each task takes 30 minutes or less. Write tests before code. Tick [x] only when the check passes.

- [ ] 1 (R1-R3): Write validation test suite — `tests/families/validation.test.ts` with one test per acceptance criterion (R1-a through R6-c). All tests fail initially. | Done when: all 21 validation tests run and fail as expected per spec criteria
- [ ] 2 (R4-R5): Write remaining validation tests — R4-a/b, R5-a/d. | Done when: 4 more tests fail as expected
- [ ] 3 (R7-R8): Write eligibility test suite — `tests/families/eligibility.test.ts` with one test per R8 criterion (R8-a through R8-h) plus R7 duplicate check. | Done when: all 9 eligibility tests run and fail as expected
- [ ] 4 (R9): Write CNIC masking test suite — `tests/families/masking.test.ts` with R9-a and R9-b. | Done when: 2 tests fail as expected
- [ ] 5 (R10): Write form submission test suite — `tests/families/submission.test.ts` with R10-a. | Done when: test fails as expected (validation prevents save)
- [ ] 6 (R1-R6): Implement core validation functions in `lib/ration-desk.ts` — validateHeadOfFamily, validateCnic, validatePhone, validateArea, validateMembers, validateIncome. | Done when: all 21 validation tests pass
- [ ] 7 (R7-R8): Implement eligibility calculation in `lib/ration-desk.ts` — isCnicDuplicate, calculateEligibility. | Done when: all 9 eligibility tests pass
- [ ] 8 (R9): Implement CNIC masking in `lib/ration-desk.ts` — maskCnic. | Done when: 2 masking tests pass
- [ ] 9 (R10): Implement submitFamily function in `lib/ration-desk.ts` that saves nothing on validation errors. | Done when: R10-a test passes
- [ ] 10 (all): Run `npm test` and `npm run build`, set the spec status to Done | Done when: both are green
