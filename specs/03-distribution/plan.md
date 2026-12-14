# Plan: 03 Distribution

- Spec: specs/03-distribution/spec.md

> A plan says HOW. Do not add new rules here. If a rule is missing, add it to the spec first.

## 1. Approach
Implement distribution inside the existing `createRationDesk()` object in `lib/ration-desk.ts`, keeping the protected `RationDesk` type and every exported name unchanged. One `distribute(cnic, date)` call runs a fixed order of gates: CNIC format and registration (R17), family status (R16), once-per-month check (R18), package and full stock check (R19). Only when every gate passes does it commit: subtract all five items (R20), issue the next slip `RD-YYYYMM-NNNN` for that month (R21) and save the distribution record. All gates run before any change, so a refusal cannot touch stock, slip counters or records. Vitest tests come first, one test per acceptance criterion.

## 2. Files
| File | New or changed | What it does |
|---|---|---|
| lib/ration-desk.ts | changed | `distribute` gates, per-month slip counter, distribution records, `getData` persistence |
| tests/03-distribution-helpers.ts | new | Fictional families, a seeded desk and expected package constants shared by the tests |
| tests/03-distribution-eligibility.test.ts | new | Acceptance tests R16-a to R16-e and R17-a to R17-c |
| tests/03-distribution-month.test.ts | new | Acceptance tests R18-a to R18-g |
| tests/03-distribution-package.test.ts | new | Acceptance tests R19-a to R19-i and R20-a to R20-e |
| tests/03-distribution-slip.test.ts | new | Acceptance tests R21-a to R21-f |
| tests/03-distribution-edge.test.ts | new | Edge cases from spec section 5 |
| specs/03-distribution/spec.md | unchanged | Source of the rules |

## 3. Data
A distribution record, one example:

`{ slip: "RD-202612-0001", cnic: "42101-1234567-1", package: { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 }, date: "2026-12-05", volunteer: "Fatima Noor" }`

`DeskData` gains two entries: `distributions` (the array of records above) and `slipCounters` (month key to last number used, for example `"202612": 1`). The current per-CNIC `slips` counter is replaced by `slipCounters`; `getData()` returns both new entries so `createRationDesk(saved)` continues the same month sequence. Stock keeps its existing shape `{ flour, rice, sugar, oil, daal }`.

## 4. Functions
| Function | Input | Output | Rules |
|---|---|---|---|
| distribute(cnic, date) — lookup gate | cnic: string, date: "YYYY-MM-DD" (PKT date) | `{ ok: false, error }` or continue | R17: CNIC format checked first, then registered family |
| distribute(cnic, date) — eligibility gate | family from the store | `{ ok: false, error }` or continue | R16: only `eligible` passes; `review` and `not_eligible` get their own message |
| hasReceivedThisMonth(distributions, cnic, month) | distributions, cnic, month "YYYY-MM" | the earlier distribution or nothing | R18: one ration per family per PKT calendar month; refusal names its date and slip |
| getPackageForSize(members) | members: 1 to 20 | `Record<Item, number>` | R19: Small for 1 to 4 members, Large for 5 to 20 |
| hasEnoughStock(package, stock) | package, stock | enough or the list of short items | R19: every one of the five items must be sufficient; all-or-nothing |
| distribute(cnic, date) — commit | checked package | stock reduced, slip issued, record saved | R20: subtract all five items, never below 0; R21: slip `RD-YYYYMM-NNNN` from the month counter |
| issueSlip(month, slipCounters) | month "202612", counters | `"RD-202612-0001"` | R21: sequence starts at 0001 each month, no reuse, no gap on refusal |
| getStock() | none | `Record<Item, number>` | R20: returns stock after the last committed distribution |
| getData() | none | DeskData with families, stock, distributions, slipCounters | R18, R21: lets a saved desk continue the month check and the slip sequence |

## 5. Screens
A distribution desk screen for volunteers: a CNIC field, the date (today in PKT by default), the volunteer's name, and a "Give ration" button. On success it shows the slip number and the package items; on refusal it shows the exact refusal message from the spec. The stock summary under the form refreshes after each attempt. The page records the time and volunteer name with the saved distribution, because the protected `distribute(cnic, date)` signature has no input for them.

## 6. Test plan
| Test name | Checks criterion | Test file |
|---|---|---|
| R16-a | Eligible Ahmed Khan (3 members) gets Small package and slip RD-202612-0001 | tests/03-distribution-eligibility.test.ts |
| R16-b | Review Bilal Ahmed refused with "under review"; stock 100/50/20/20/20 unchanged; no slip | tests/03-distribution-eligibility.test.ts |
| R16-c | Not eligible Sana Malik refused with "not eligible"; stock unchanged; no slip | tests/03-distribution-eligibility.test.ts |
| R16-d | Supervisor-approved review family becomes eligible and gets a Large package with a slip | tests/03-distribution-eligibility.test.ts |
| R16-e | Supervisor-rejected review family is refused as not eligible and nothing changes | tests/03-distribution-eligibility.test.ts |
| R17-a | Unregistered CNIC 42101-9999999-9 refused with "not registered"; stock unchanged; no slip | tests/03-distribution-eligibility.test.ts |
| R17-b | Malformed CNIC 42101-12345-1 gets the format message, not "not registered" | tests/03-distribution-eligibility.test.ts |
| R17-c | Registered eligible CNIC is found and checked by R16, R18 and R19 | tests/03-distribution-eligibility.test.ts |
| R18-a | Same-day second attempt refused with "received ration on 2026-12-05, slip RD-202612-0007" | tests/03-distribution-month.test.ts |
| R18-b | Second attempt on 2026-12-20 refused with the same message | tests/03-distribution-month.test.ts |
| R18-c | Attempt on 2026-12-31 at 23:59 PKT refused (same month) | tests/03-distribution-month.test.ts |
| R18-d | Attempt on 2027-01-01 at 00:01 PKT accepted with slip RD-202701-0001 | tests/03-distribution-month.test.ts |
| R18-e | Attempt on 2026-12-01 at 00:00 PKT accepted with slip RD-202612-0001 after a November ration | tests/03-distribution-month.test.ts |
| R18-f | November and December served; December repeat refused naming the December slip | tests/03-distribution-month.test.ts |
| R18-g | A stock refusal does not count as a ration; a retry after restock is accepted | tests/03-distribution-month.test.ts |
| R19-a | 3 members gets Small quantities 10/5/2/2/2 | tests/03-distribution-package.test.ts |
| R19-b | 1 member gets Small | tests/03-distribution-package.test.ts |
| R19-c | 4 members gets Small (boundary) | tests/03-distribution-package.test.ts |
| R19-d | 5 members gets Large (boundary) | tests/03-distribution-package.test.ts |
| R19-e | 20 members gets Large | tests/03-distribution-package.test.ts |
| R19-f | Exact stock 10/5/2/2/2 accepted; stock becomes 0/0/0/0/0 | tests/03-distribution-package.test.ts |
| R19-g | Daal short by 1 refuses everything; stock stays 10/5/2/2/1; no slip | tests/03-distribution-package.test.ts |
| R19-h | Large package with daal 3 refused; stock stays 100/50/20/20/3; no slip | tests/03-distribution-package.test.ts |
| R19-i | 6 members gets Large quantities 20/10/4/4/4 | tests/03-distribution-package.test.ts |
| R20-a | Small package turns 100/50/20/20/20 into 90/45/18/18/18 | tests/03-distribution-package.test.ts |
| R20-b | Large package turns 100/50/20/20/20 into 80/40/16/16/16 | tests/03-distribution-package.test.ts |
| R20-c | Two Small packages turn 100/50/20/20/20 into 80/40/16/16/16 | tests/03-distribution-package.test.ts |
| R20-d | Distribution with daal 0 refused; stock stays 100/50/20/20/0 | tests/03-distribution-package.test.ts |
| R20-e | Exact stock 10/5/2/2/2 becomes 0/0/0/0/0, never negative | tests/03-distribution-package.test.ts |
| R21-a | First December ration gets RD-202612-0001 | tests/03-distribution-slip.test.ts |
| R21-b | Next December ration gets RD-202612-0002 | tests/03-distribution-slip.test.ts |
| R21-c | After RD-202612-0042 the first January ration gets RD-202701-0001 | tests/03-distribution-slip.test.ts |
| R21-d | A refusal leaves no gap: next slip is RD-202612-0003 | tests/03-distribution-slip.test.ts |
| R21-e | Saved record stores slip, family, package, date, time and volunteer name | tests/03-distribution-slip.test.ts |
| R21-f | All December slips match RD-202612-NNNN and no two are equal | tests/03-distribution-slip.test.ts |
| E1 | Exactly enough stock is accepted and reaches 0 | tests/03-distribution-edge.test.ts |
| E2 | One item short by 1 refuses everything, no partial deduction | tests/03-distribution-edge.test.ts |
| E3 | A refused attempt can be retried in the same month | tests/03-distribution-edge.test.ts |
| E4 | 23:59:59 on the last day and 00:00:00 on the 1st fall in different months | tests/03-distribution-edge.test.ts |
| E5 | Double entry gives one ration, one stock change and one slip | tests/03-distribution-edge.test.ts |
| E6 | 4 members is Small; 5 and 20 are Large | tests/03-distribution-edge.test.ts |
| E7 | Malformed CNIC gets the format message | tests/03-distribution-edge.test.ts |
| E8 | A family changed from eligible to not eligible is refused | tests/03-distribution-edge.test.ts |
| E9 | Sequence past 9999 continues to 10000 instead of reusing a slip | tests/03-distribution-edge.test.ts |

## 7. Risks
- The protected `distribute(cnic, date)` signature has no time or volunteer input. Month and slip logic use the PKT date; the desk screen records the time and volunteer name with the saved record. Adding an input would need owner approval (AGENTS.md section 10).
- `registerFamily` currently validates but does not save families into the store, so the distribution tests seed families through `createRationDesk(saved)` and do not change Feature 1 behaviour.
- The current per-CNIC counter produces `Slip-1`, `Slip-2`. Replacing it with `RD-YYYYMM-NNNN` means old saved data has no usable slip counter; the new shape starts from zero.
- The brief does not define behaviour for a malformed date. The plan reads the month only from a `YYYY-MM-DD` date and will ask the owner before adding a date-format rule.
- When a family fails several rules at once, the check order R17, R16, R18, R19 decides which message is shown. The order follows the spec's rule order.
- A double click could give two rations. The first call saves its record before returning, so the second call is refused by R18; test E5 proves it.
