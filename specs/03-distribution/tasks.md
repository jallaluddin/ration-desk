# Tasks: 03 Distribution

- Plan: specs/03-distribution/plan.md

> Each task takes 30 minutes or less. Write tests before code. Tick [x] only when the check passes.

- [x] 1 (R16, R17): Create shared fixtures (Ahmed Khan eligible 3 members, Bilal Ahmed review 6 members, Sana Malik not eligible 2 members, unregistered CNIC) and write tests R16-a to R16-e and R17-a to R17-c | Files: tests/03-distribution-helpers.ts, tests/03-distribution-eligibility.test.ts | Done when: 8 tests run and fail because the checks are missing, not because of setup errors, and each failure names its criterion
- [x] 2 (R18): Write tests R18-a to R18-g, including the 2026-12-31 23:59 and 2027-01-01 00:01 PKT boundary and the no-ration-on-refusal retry | Files: tests/03-distribution-month.test.ts | Done when: 7 tests run and fail for the missing once-a-month check
- [x] 3 (R19): Write tests R19-a to R19-i (Small/Large boundaries, 20 members, exact stock, one item short) | Files: tests/03-distribution-package.test.ts | Done when: 9 tests run and fail for the missing package or stock check
- [ ] 4 (R20): Write tests R20-a to R20-e (stock after Small, after Large, after two Small, unchanged on refusal, exact stock to 0) | Files: tests/03-distribution-package.test.ts | Done when: 5 tests run and fail because stock is not reduced correctly
- [ ] 5 (R21): Write tests R21-a to R21-f (RD-YYYYMM-NNNN, monthly reset, no gap after a refusal, record fields, uniqueness) | Files: tests/03-distribution-slip.test.ts | Done when: 6 tests run and fail because slips are not in the RD-YYYYMM-NNNN form
- [ ] 6 (R16 to R21): Write the section 5 edge-case tests E1 to E9 | Files: tests/03-distribution-edge.test.ts | Done when: 9 tests exist and fail for the expected reasons
- [ ] 7 (R17): Implement the CNIC gate: format check first, then registered-family lookup, with the "not registered" message | Files: lib/ration-desk.ts | Done when: R17-a, R17-b and R17-c pass and a refusal changes no stock and no slip
- [ ] 8 (R16): Implement the status gate with separate "under review" and "not eligible" messages | Files: lib/ration-desk.ts | Done when: R16-a to R16-e pass
- [ ] 9 (R18): Implement the once-per-month check by PKT calendar month and the refusal message showing the earlier date and slip | Files: lib/ration-desk.ts | Done when: R18-a to R18-g pass
- [ ] 10 (R19): Implement the package by family size and the all-or-nothing stock check that names the short item | Files: lib/ration-desk.ts | Done when: R19-a to R19-i pass
- [ ] 11 (R20): Subtract all five items only after every gate passes, never letting an item go below 0 | Files: lib/ration-desk.ts | Done when: R20-a to R20-e pass
- [ ] 12 (R21): Implement the per-month slip counter RD-YYYYMM-NNNN, save each distribution record, and persist distributions and counters through getData and createRationDesk(saved) | Files: lib/ration-desk.ts | Done when: R21-a to R21-f pass and a reloaded desk continues the same month sequence
- [ ] 13 (R16 to R21): Make the edge-case suite pass without weakening any test | Files: lib/ration-desk.ts, tests/03-distribution-edge.test.ts | Done when: E1 to E9 pass
- [ ] Last: run `npm test` and `npm run build` | Files: none | Done when: both are green, then set spec.md status to Done
