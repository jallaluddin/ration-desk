# Spec: 03 Distribution

- Feature: 03 Distribution
- Status: Draft
<!-- Draft = being written. Checked = you checked it against the brief. Done = merged. -->

> A spec says WHAT and WHY. Do not write code, file names or libraries here.

## 1. Goal
On distribution day a volunteer enters a family's CNIC and the system decides whether ration can be given today. It checks that the family is registered and eligible, that it has not already received ration this month, and that all five stock items are sufficient. A successful ration gets a numbered slip and reduces stock; a refused one changes nothing.

## 2. User stories
- As a volunteer, I want to enter a CNIC on distribution day, so that only a registered, eligible family that has not yet received this month's ration gets a package.
- As a volunteer, I want a clear refusal message, so that I can explain to the family why no ration can be given and what to do next.
- As a volunteer, I want every ration to get a slip number, so that the desk can trace who received what.
- As a supervisor, I want stock to reduce only when a full package is handed out, so that stock counts stay accurate.

## 3. Rules
- **R16**: Only families whose status is **eligible** get ration. A family under **review** is refused with "This family is under review. No ration can be given until a supervisor approves." A family who is **not eligible** is refused with "This family is not eligible for ration." A review family approved by a supervisor becomes eligible and can then get ration; a rejected review family becomes not eligible. A refusal gives no ration, changes no stock and uses no slip number.
- **R17**: A CNIC that is not registered is refused with "This CNIC is not registered. Register the family first." A CNIC in the wrong format (see R2) is refused with the format message "CNIC must be in format 42101-1234567-1" and is not treated as "not registered". Nothing changes on a refusal: no ration, no stock change, no slip number.
- **R18**: A family gets ration only once per calendar month, using Karachi time (PKT). A family that already got ration in the current month is refused with "This family already received ration on YYYY-MM-DD, slip RD-YYYYMM-NNNN." A refused attempt is not a ration and does not stop the family trying again in the same month.
- **R19**: The family gets the package for its size (R13):
  - **Small** (1 to 4 members): 10 kg flour, 5 kg rice, 2 kg sugar, 2 litres oil, 2 kg daal
  - **Large** (5 to 20 members): 20 kg flour, 10 kg rice, 4 kg sugar, 4 litres oil, 4 kg daal

  All five items must have at least the package quantity. If any one item is short, the whole distribution is refused with a clear message naming the short item. Nothing changes on a refusal: every item's stock stays as it was, no ration is recorded and no slip number is used.
- **R20**: When a distribution succeeds, the package quantities are subtracted from stock for all five items. Stock never goes below 0 (R15). A refused distribution leaves all five items unchanged.
- **R21**: Every successful distribution gets a slip number in the form RD-YYYYMM-NNNN: "RD", the four-digit year and two-digit month of the distribution (Karachi time), then a four-digit sequence that starts at 0001 on the 1st of each month and increases by 1 with each successful ration. Slip numbers are never reused and never skipped by a refusal. Each ration also records the date, time (Karachi time) and the name of the volunteer who gave it.

## 4. Acceptance criteria
Fictional test families: **Ahmed Khan** (CNIC 42101-1234567-1, 3 members, eligible), **Bilal Ahmed** (CNIC 42101-7654321-3, 6 members, review), **Sana Malik** (CNIC 42201-1111111-9, 2 members, not eligible). Unregistered CNIC: 42101-9999999-9. Default stock: 100 kg flour, 50 kg rice, 20 kg sugar, 20 litres oil, 20 kg daal.

- **R16-a**: Given Ahmed Khan is eligible and has not received ration in December 2026, when the volunteer enters 42101-1234567-1 on 2026-12-05, then ration is approved as a Small package and slip RD-202612-0001 is issued.
- **R16-b**: Given Bilal Ahmed is under review, when the volunteer enters 42101-7654321-3 on 2026-12-05, then it is refused with "This family is under review. No ration can be given until a supervisor approves."; no ration is recorded, stock stays at 100/50/20/20/20 and no slip number is used.
- **R16-c**: Given Sana Malik is not eligible, when the volunteer enters 42201-1111111-9 on 2026-12-05, then it is refused with "This family is not eligible for ration."; no ration is recorded, stock stays at 100/50/20/20/20 and no slip number is used.
- **R16-d**: Given Bilal Ahmed (review) has been approved by a supervisor and is now eligible, when the volunteer enters 42101-7654321-3 on 2026-12-05, then ration is approved as a Large package with a slip number.
- **R16-e**: Given Bilal Ahmed (review) has been rejected by a supervisor and is now not eligible, when the volunteer enters 42101-7654321-3, then it is refused with "This family is not eligible for ration." and nothing changes.
- **R17-a**: Given CNIC 42101-9999999-9 is not registered, when the volunteer enters it on 2026-12-05, then it is refused with "This CNIC is not registered. Register the family first."; stock stays at 100/50/20/20/20 and no slip number is used.
- **R17-b**: Given the CNIC 42101-12345-1 (too short), when the volunteer enters it, then it is refused with "CNIC must be in format 42101-1234567-1", not "not registered"; stock is unchanged and no slip number is used.
- **R17-c**: Given Ahmed Khan is registered and eligible, when the volunteer enters 42101-1234567-1, then the family is found and the distribution is checked against R16, R18 and R19.
- **R18-a**: Given Ahmed Khan received ration on 2026-12-05 with slip RD-202612-0007, when the volunteer enters 42101-1234567-1 again on 2026-12-05, then it is refused with "This family already received ration on 2026-12-05, slip RD-202612-0007."; stock is unchanged and no new slip is issued.
- **R18-b**: Given Ahmed Khan received ration on 2026-12-05 (slip RD-202612-0007), when the volunteer enters 42101-1234567-1 on 2026-12-20, then it is refused with the same message and nothing changes.
- **R18-c**: Given Ahmed Khan received ration on 2026-12-05 (slip RD-202612-0007), when the volunteer enters 42101-1234567-1 on 2026-12-31 at 23:59 PKT, then it is refused with the same message (last minute of the same month).
- **R18-d**: Given Ahmed Khan received ration on 2026-12-31 at 23:59 PKT (slip RD-202612-0042), when the volunteer enters 42101-1234567-1 on 2027-01-01 at 00:01 PKT, then ration is approved and the slip is RD-202701-0001.
- **R18-e**: Given Ahmed Khan received ration on 2026-11-30 at 23:59 PKT (slip RD-202611-0031) and no ration has yet been given in December 2026, when the volunteer enters 42101-1234567-1 on 2026-12-01 at 00:00 PKT, then ration is approved and the slip is RD-202612-0001.
- **R18-f**: Given Ahmed Khan received ration on 2026-11-20 (slip RD-202611-0005) and again on 2026-12-05 (slip RD-202612-0007), when the volunteer enters 42101-1234567-1 on 2026-12-20, then it is refused with "This family already received ration on 2026-12-05, slip RD-202612-0007."
- **R18-g**: Given an attempt for Ahmed Khan in December 2026 was refused because stock was insufficient (no ration given), when the volunteer enters 42101-1234567-1 on 2026-12-06 after stock arrives, then ration is approved, because a refusal is not a ration.
- **R19-a**: Given a family with 3 members and stock 100/50/20/20/20, when ration is given, then the package is Small: 10 kg flour, 5 kg rice, 2 kg sugar, 2 litres oil, 2 kg daal.
- **R19-b**: Given a family with 1 member, when ration is given, then the package is Small (10/5/2/2/2).
- **R19-c**: Given a family with 4 members, when ration is given, then the package is Small (10/5/2/2/2) (boundary: 4 members).
- **R19-d**: Given a family with 5 members, when ration is given, then the package is Large (20/10/4/4/4) (boundary: 5 members).
- **R19-e**: Given a family with 20 members, when ration is given, then the package is Large (20/10/4/4/4).
- **R19-f**: Given a family with 3 members and stock exactly 10/5/2/2/2, when ration is given, then it is accepted and stock becomes 0/0/0/0/0.
- **R19-g**: Given a family with 3 members and stock 10/5/2/2/1 (daal is 1 short), when ration is attempted, then it is refused naming daal; stock stays at 10/5/2/2/1 (flour is not reduced either), no ration is recorded and no slip number is used.
- **R19-h**: Given a family with 6 members and stock 100/50/20/20/3 (daal is 3 short for Large), when ration is attempted, then it is refused naming daal; stock stays at 100/50/20/20/3 and no slip number is used.
- **R19-i**: Given a family with 6 members and stock 100/50/20/20/20, when ration is given, then the package is Large: 20 kg flour, 10 kg rice, 4 kg sugar, 4 litres oil, 4 kg daal.
- **R20-a**: Given stock 100/50/20/20/20, when a Small package is given, then stock becomes 90/45/18/18/18.
- **R20-b**: Given stock 100/50/20/20/20, when a Large package is given, then stock becomes 80/40/16/16/16.
- **R20-c**: Given stock 100/50/20/20/20, when two Small packages are given to two eligible families on 2026-12-05, then stock becomes 80/40/16/16/16.
- **R20-d**: Given stock 100/50/20/20/0, when any distribution is attempted, then it is refused and stock stays at 100/50/20/20/0.
- **R20-e**: Given stock exactly 10/5/2/2/2, when a Small package is given, then stock becomes 0/0/0/0/0 and never goes below 0.
- **R21-a**: Given no ration has yet been given in December 2026, when the first December ration succeeds on 2026-12-05, then the slip is RD-202612-0001.
- **R21-b**: Given RD-202612-0001 was issued, when the next ration succeeds in December 2026, then the slip is RD-202612-0002.
- **R21-c**: Given the last December slip was RD-202612-0042, when the first January 2027 ration succeeds on 2027-01-01 at 00:01 PKT, then the slip is RD-202701-0001.
- **R21-d**: Given the last slip issued was RD-202612-0002 and the next attempt is refused for any reason, when the following ration succeeds, then it gets RD-202612-0003 (a refusal uses no slip number and leaves no gap).
- **R21-e**: Given a successful ration, when its record is checked, then it stores the slip number, family, package, date, time (PKT) and volunteer name.
- **R21-f**: Given all rations given in December 2026, when their slips are checked, then every slip matches RD-202612-NNNN and no two slips are equal.

## 5. Edge cases
- Stock exactly enough for all five items: accepted; stock goes to 0 for each item.
- One item short by 1 (e.g. daal 3 when 4 is needed): the whole distribution is refused; no item is partly deducted.
- A refused attempt is not a ration: the family may try again in the same month (after stock arrives, or after a supervisor approves a review family).
- Month boundary: 2026-12-31 23:59 PKT belongs to December (refused if December was used; slip RD-202612-… otherwise); 2027-01-01 00:00 PKT belongs to January (slip RD-202701-…).
- Same CNIC entered twice in quick succession (double click): only one ration, one stock reduction and one slip are recorded; the second attempt is refused as already received.
- Family size exactly 4 is Small; exactly 5 and 20 are Large.
- CNIC in the wrong format (e.g. 42101-12345-1): format message, not "not registered".
- A family whose status changes from eligible to not eligible after registration: refused by R16.
- Sequence reaches 9999 in a month: not expected; if it happened, the sequence continues to 10000 rather than reusing a slip number.

## 6. Not included
- Cancelling, editing or reversing a ration once given
- Reprinting or reissuing a slip, or printing slips
- Partial packages or swapping one item for another
- Giving ration to someone other than the registered head of the family
- Backdated distributions (dated to an earlier day or month)
- Approving or rejecting review families at the distribution desk (Feature 1)
- Adding or adjusting stock at the distribution desk (Feature 2)
- SMS or WhatsApp confirmation
- Showing the full CNIC (R9 applies: 42101-*******-1)

## 7. Questions and client answers
| Question | Client's answer |
|---|---|
| What is the slip format? | RD-YYYYMM-0001, with the sequence restarting at 0001 each month. |
| What is a month for the once-a-month rule? | The calendar month, using Karachi time (PKT). |
| When a family already received ration this month, what should the refusal show? | The date and slip number of that ration. |
| What does each distribution record store besides family, package and slip number? | The date, time and volunteer name. |
| Can a review family ever get ration? | Yes, once a supervisor approves it, it becomes eligible and can get ration. A rejected review family becomes not eligible. (From the 01 Families spec.) |

## 8. Change log
- v1 (2026-12-14): first version, based on CLIENT-BRIEF.md and the client meeting answers for R16–R21
