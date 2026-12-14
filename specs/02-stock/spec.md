# Spec: (feature name)
- Feature: 02 Stock
- Status: Draft
<!-- Draft = being written. Checked = you checked it against the brief. Done = merged. -->

## 1. Goal
<!-- Why do we need this feature, and who uses it? 2 or 3 lines. -->
The ration desk needs to track monthly stock of 5 essential items (flour, rice, sugar, oil, daal) and ensure families receive appropriate package sizes based on family members. This prevents stock shortages and ensures fair distribution.

## 2. User stories
<!-- As a (user), I want (action), so that (reason). -->
- As a volunteer, I want to add stock quantities when ration arrives, so that the desk has accurate inventory.
- As a volunteer, I want to see which items are running low, so that I can request replenishment.
- As a supervisor, I want to distribute ration to families based on their size, so that each family gets an appropriate package.

## 3. Rules
<!-- Use the numbers from CLIENT-BRIEF.md. Write each rule in your own words. -->
- R11: The system tracks 5 stock items: flour (kg), rice (kg), sugar (kg), oil (litres), and daal (kg). Stock for each item starts at 0 when the system is initialized.
- R12: Only supervisors can add stock for any of the 5 items. The added quantity must be a whole number greater than 0 (i.e., 1, 2, 3, ...). A reason must be recorded for every stock adjustment.
- R13: Each family receives a ration package based on family size. The package contents are:
  - **Small** (1 to 4 members): 10 kg flour, 5 kg rice, 2 kg sugar, 2 litres oil, 2 kg daal
  - **Large** (5 or more members): 20 kg flour, 10 kg rice, 4 kg sugar, 4 litres oil, 4 kg daal
- R14: The system shows a warning when any stock item reaches or falls below one Small Package quantity for that item. Thresholds: flour ≤ 10 kg, rice ≤ 5 kg, sugar ≤ 2 kg, oil ≤ 2 litres, daal ≤ 2 kg.
- R15: Stock for each item can never go below 0. If a distribution would cause stock to go negative, the distribution is refused and stock remains unchanged.

## 4. Acceptance criteria
<!-- At least one Given/When/Then with real numbers for every rule. Each one becomes a test. -->
- R11-a: Given a new system, when stock is checked, then all 5 items (flour, rice, sugar, oil, daal) have a starting value of 0.
- R11-b: Given the system has been running, when stock levels are viewed, then each item shows a non-negative integer value.

- R12-a: Given stock at 0 kg flour, when a supervisor adds 5 kg flour with reason "stock delivery", then flour stock becomes 5 kg and reason is recorded.
- R12-b: Given stock at 10 kg rice, when a supervisor adds 3 kg rice with reason "stock delivery", then rice stock becomes 13 kg and reason is recorded.
- R12-c: Given stock at 0 kg oil, when a supervisor tries to add 0 oil with reason "invalid", then the add operation is rejected and stock remains 0 with no reason recorded.
- R12-d: Given stock at 7 kg sugar, when a supervisor tries to add -2 kg sugar with reason "invalid", then the add operation is rejected and stock remains 7 kg with no reason recorded.

- R12-e: Given stock at 5 kg flour, when a volunteer (non-supervisor) attempts to add 5 kg flour, then the add operation is refused and stock remains unchanged.
- R12-f: Given stock at 5 kg flour, when a supervisor adds 5 kg flour with a recorded reason, then the stock adjustment is accepted and the reason is stored with the stock change.

- R13-a: Given a family with 3 members, when ration is distributed, then the family receives Small package: 10 kg flour, 5 kg rice, 2 kg sugar, 2 litres oil, 2 kg daal.
- R13-b: Given a family with 6 members, when ration is distributed, then the family receives Large package: 20 kg flour, 10 kg rice, 4 kg sugar, 4 litres oil, 4 kg daal.
- R13-c: Given a family with 1 member, when ration is distributed, then the family receives Small package (not zero or fractional).
- R13-d: Given a family with 4 members, when ration is distributed, then the family receives Small package (boundary: 4 members → Small).
- R13-e: Given a family with 5 members, when ration is distributed, then the family receives Large package (boundary: 5 members → Large).

- R14-a: Given flour stock at 10 kg (just at threshold), when a volunteer views the stock screen, then a low-stock warning is displayed for flour.
- R14-b: Given flour stock at 11 kg (just above threshold), when a volunteer views the stock screen, then no low-stock warning is displayed for flour.
- R14-c: Given flour stock at 9 kg (just below threshold), when a volunteer views the stock screen, then a low-stock warning is displayed for flour.
- R14-d: Given rice stock at 5 kg (just at threshold), when a volunteer views the stock screen, then a low-stock warning is displayed for rice.
- R14-e: Given rice stock at 6 kg (just above threshold), when a volunteer views the stock screen, then no low-stock warning is displayed for rice.
- R14-f: Given rice stock at 4 kg (just below threshold), when a volunteer views the stock screen, then a low-stock warning is displayed for rice.
- R14-g: Given sugar stock at 2 kg (just at threshold), when a volunteer views the stock screen, then a low-stock warning is displayed for sugar.
- R14-h: Given sugar stock at 3 kg (just above threshold), when a volunteer views the stock screen, then no low-stock warning is displayed for sugar.
- R14-i: Given sugar stock at 1 kg (just below threshold), when a volunteer views the stock screen, then a low-stock warning is displayed for sugar.
- R14-j: Given oil stock at 2 litres (just at threshold), when a volunteer views the stock screen, then a low-stock warning is displayed for oil.
- R14-k: Given oil stock at 3 litres (just above threshold), when a volunteer views the stock screen, then no low-stock warning is displayed for oil.
- R14-l: Given oil stock at 1 litre (just below threshold), when a volunteer views the stock screen, then a low-stock warning is displayed for oil.
- R14-m: Given daal stock at 2 kg (just at threshold), when a volunteer views the stock screen, then a low-stock warning is displayed for daal.
- R14-n: Given daal stock at 3 kg (just above threshold), when a volunteer views the stock screen, then no low-stock warning is displayed for daal.
- R14-o: Given daal stock at 1 kg (just below threshold), when a volunteer views the stock screen, then a low-stock warning is displayed for daal.
- R14-p: Given flour stock at 15 kg, when a volunteer views the stock screen, then no low-stock warning is displayed for flour.

- R15-a: Given flour stock at 3 kg, when a Large package (20 kg flour) is requested for distribution, then the distribution is refused and flour stock remains 3 kg.
- R15-b: Given rice stock at 5 kg, when a Small package (5 kg rice) is requested for distribution, then the distribution succeeds and rice stock becomes 0 kg.
- R15-c: Given sugar stock at 2 kg, when a Small package (2 kg sugar) is requested for distribution, then the distribution succeeds and sugar stock becomes 0 kg.
- R15-d: Given daal stock at 1 kg, when a Large package (4 kg daal) is requested for distribution, then the distribution is refused and daal stock remains 1 kg.

## 5. Edge cases
<!-- Unusual inputs or situations, and what should happen. -->
- Adding stock with decimal quantities (e.g., 2.5 kg) should be rejected; only whole numbers are accepted.
- Distributing to a family with 0 members should be refused.
- Distributing when stock is exactly at the minimum needed should succeed (stock goes to 0, not below).
- Multiple consecutive distributions should correctly accumulate stock reductions.

## 6. Not included
- Editing existing family records
- Real-time stock synchronization with external systems
- Automatic reordering when stock is low

## 7. Questions and client answers
| Question | Client's answer |
|---|---|
| What exactly constitutes "running low"? What threshold triggers the warning? | One Small Package quantity for each item: flour ≤ 10 kg, rice ≤ 5 kg, sugar ≤ 2 kg, oil ≤ 2 litres, daal ≤ 2 kg |
| Should the low-stock warning have a specific numerical threshold (e.g., ≤ 10 kg for flour, ≤ 5 kg for rice)? | Yes — see thresholds above, confirmed by client |
| What should happen if a volunteer enters a non-numeric value for stock addition? | Rejected; only whole numbers > 0 accepted (per R12) |
| Is only supervisor allowed to adjust stock with a recorded reason? | Yes — per client requirements, only supervisors can make stock adjustments with a reason recorded |

## 8. Change log
- v1 (2026-12-14): first version — initial spec for Feature 2: Stock
