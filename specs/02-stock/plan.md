# Plan: 02 Stock

- Spec: specs/02-stock/spec.md

> A plan says HOW. Do not add new rules here. If a rule is missing, add it to the spec first.

## 1. Approach
Use a pure TypeScript module in lib/ration-desk.ts with exported functions for stock management: initializeStock(), addStock(), distributeRation(). Keep business logic independent of React, database, and UI. Package sizes (Small/Large) defined by family member count. Low-stock threshold = one Small Package per item. All functions return success/failure with descriptive messages. Tests written first in tests/ directory using Vitest.

## 2. Files
| File | New or changed | What it does |
|---|---|---|
| lib/ration-desk.ts | new | Core business logic: initializeStock, addStock, distributeRation, getLowStockItems, getPackageForSize |
| tests/02-stock.test.ts | new | Vitest acceptance tests for R11-R15 |
| tests/02-stock-edge.test.ts | new | Edge case tests: decimal rejection, 0 members, exact boundary |

## 3. Data
Stock item shape: `{ flour: number, rice: number, sugar: number, oil: number, daal: number }` all starting at 0. Package shapes: Small = {flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2}, Large = {flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4}.

## 4. Functions
| Function | Input | Output | Rules |
|---|---|---|---|
| initializeStock() | — | Stock item { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 } | R11: all items start at 0 |
| addStock(item, quantity, reason) | item: 'flour'|'rice'|'sugar'|'oil'|'daal', quantity: whole number > 0, reason: string | { success: true, newStock: number } or { success: false, error: string } | R12: only whole > 0; reason required; supervisor-only enforced in app |
| distributeRation(familySize) | familySize: 1 to 20 | { success: true, stock: Stock, packages: Package } or { success: false, error: string } | R13: Small 1-4 members, Large 5+ members; R15: stock never below 0 |
| getLowStockItems() | — | array of { item, current, threshold } | R14: threshold = one Small Package per item |
| getPackageForSize(size) | size: number | Package or null | R13: boundary 4/5 members |

## 5. Screens
<!-- Stock management UI: stock display table with low-stock warnings (red highlighting), package selection (Small/Large by member count), supervisor prompt for stock additions with reason field -->

## 6. Test plan
| Test name | Checks criterion | Test file |
|---|---|---|
| R11-a | Given new system, stock starts at 0 for all 5 items | tests/02-stock.test.ts |
| R11-b | Stock values are always non-negative integers | tests/02-stock.test.ts |
| R12-a | Supervisor adds 5 kg flour, stock becomes 5 kg | tests/02-stock.test.ts |
| R12-b | Supervisor adds 3 kg rice, stock becomes 13 kg | tests/02-stock.test.ts |
| R12-c | Adding 0 oil rejected, stock remains 0 | tests/02-stock.test.ts |
| R12-d | Adding -2 kg sugar rejected, stock remains 7 kg | tests/02-stock.test.ts |
| R12-e | Volunteer adding stock refused, stock unchanged | tests/02-stock.test.ts |
| R13-a | Family of 3 gets Small package quantities | tests/02-stock.test.ts |
| R13-b | Family of 6 gets Large package quantities | tests/02-stock.test.ts |
| R13-c | Family of 1 gets Small package (not zero/fractional) | tests/02-stock.test.ts |
| R13-d | Family of 4 gets Small package (boundary) | tests/02-stock.test.ts |
| R13-e | Family of 5 gets Large package (boundary) | tests/02-stock.test.ts |
| R14-a | Flour at 10 kg shows low-stock warning | tests/02-stock.test.ts |
| R14-b | Flour at 11 kg no warning | tests/02-stock.test.ts |
| R14-c | Rice at 5 kg shows warning | tests/02-stock.test.ts |
| R14-d | Rice at 4 kg shows warning | tests/02-stock.test.ts |
| R14-e | Sugar at 2 kg shows warning | tests/02-stock.test.ts |
| R14-f | Sugar at 1 kg shows warning | tests/02-stock.test.ts |
| R14-g | Oil at 2 litres shows warning | tests/02-stock.test.ts |
| R14-h | Oil at 1 litre shows warning | tests/02-stock.test.ts |
| R14-i | Daal at 2 kg shows warning | tests/02-stock.test.ts |
| R14-j | Daal at 1 kg shows warning | tests/02-stock.test.ts |
| R15-a | Large package (20 kg flour) refused when stock 3 kg | tests/02-stock.test.ts |
| R15-b | Small package (5 kg rice) succeeds, stock → 0 | tests/02-stock.test.ts |
| R15-c | Small package (2 kg sugar) succeeds, stock → 0 | tests/02-stock.test.ts |
| R15-d | Large package (4 kg daal) refused when stock 1 kg | tests/02-stock.test.ts |

## 7. Risks
- Stock logic errors could allow negative stock (mitigated by R15 enforcement in all distribution paths)
- Threshold miscalculation for low-stock warnings (mitigated by explicit Small Package quantity thresholds)
- Supervisor-only enforcement bypassed in UI (mitigated by backend validation, not just frontend)