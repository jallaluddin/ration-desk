# Spec: 04 Report

- Feature: 04 Report (rules R22 to R26)
- Status: Done
<!-- Draft = being written. Checked = you checked it against the brief. Done = merged. -->

> A spec says WHAT and WHY. Do not write code, file names or libraries here.

## 1. Goal
At the end of each month the welfare desk cannot say how many families it helped, where they came from, how much stock went out, or who was missed. This feature shows the whole month's report on one screen after the user picks a month, and lets the desk download it as a CSV file to keep and share.

## 2. User stories
- As a volunteer, I want to pick a month and see how many families got ration in it, so that the desk can report what it did.
- As a supervisor, I want the number of families served in each of the five areas, including areas with 0, so that I can see which areas we did not reach.
- As a supervisor, I want to see how much of each of the five items was used in the month, so that I can plan the next stock request.
- As a volunteer, I want the list of eligible families who did not get ration this month, with name and masked CNIC, so that we can follow up with them.
- As a supervisor, I want to download the month's report as a CSV file that opens in Excel, so that I can keep a copy and share it.

## 3. Rules
- **R22**: The report covers one calendar month, chosen by the user with a **month picker**, using Karachi time (PKT) — the same month rule as R18. It shows **families served**: how many families received a ration dated in that month. Because a family gets at most one ration in a month (R18), this is also the number of rations. A refused attempt is not a ration and never counts (R16–R19). Rations from any other month are never added to the selected month. The screen opens on the current PKT month, and every figure recalculates as soon as another month is chosen.
- **R23**: The report shows a table of families served in each area. The table always has **all five areas**, in the R4 order: Naya Nazimabad, Orangi, Korangi, Lyari, Malir. An area where nobody was served is still shown, with 0. A family counts in the area saved on its family record. The five area numbers always add up to families served (R22).
- **R24**: The report shows **how much of each item was used** in the month, for **all five items** in the R11 order: flour (kg), rice (kg), sugar (kg), oil (litres), daal (kg). An item with no use is still shown, with 0 and its unit. Each figure is a whole number: the total of that item in the packages of the month's successful rations (R13/R19: Small 10/5/2/2/2, Large 20/10/4/4/4). Stock added in the month is not "used"; only ration handed out counts. Refused attempts count nothing.
- **R25**: The report shows **eligible families that did not get ration in the selected month**. A family is listed when it is eligible *and* has no successful ration dated in that month. Eligibility is the family's saved status when the report is viewed; a review family approved by a supervisor is eligible (R16) and can be listed, while review and not-eligible families are never listed. Each listed family shows the head-of-family name and the **masked CNIC in the R9 form** (`42101-*******-1`); the full CNIC is never shown. Families are listed in the order they were registered. When nobody is missing, the screen says clearly that every eligible family was served.
- **R26**: The report can be **downloaded as a CSV file** for the selected month. The file has the same figures and the same not-served list as the screen and opens in Excel with readable names and one value per cell. It always contains these four parts, in this order:
  1. **Report heading**: "Ration Desk monthly report", then `Month` (`YYYY-MM`, for example 2026-12) and `Families served`.
  2. **Families served by area**: a heading; column headings `Area` and `Families served`; one row for each of the five areas in the R23 order, zeros included.
  3. **Stock used**: a heading; column headings `Item`, `Unit` and `Quantity used`; one row for each of the five items in the R24 order, zeros included.
  4. **Eligible families not served**: a heading; column headings `Name` and `CNIC`; one row per family in the R25 order. The CNIC column holds only the masked CNIC, exactly as on the screen.

  The downloaded file is named `ration-report-YYYY-MM.csv` for the selected month (for example `ration-report-2026-12.csv`). A name containing a comma, quote or other punctuation stays in one cell and does not shift the other columns. When a part has no rows (for example nobody was missed), its heading and column headings are still written. Downloading twice gives the same content, and changing the month gives a file for the new month with no figures left over from the old one. The file never contains a full CNIC.

## 4. Acceptance criteria
Fictional test families (all made up), in registration order, all registered before October 2026: **Ahmed Khan** (42101-1234567-1, Naya Nazimabad, 3 members, eligible), **Bilal Ahmed** (42101-7654321-3, Orangi, 6 members, review, approved by a supervisor on 2026-12-12), **Sana Malik** (42201-1111111-9, Korangi, 2 members, not eligible), **Fatima Noor** (42101-2222222-2, Lyari, 4 members, eligible), **Imran Sheikh** (42101-3333333-7, Malir, 5 members, eligible), **Zainab Bibi** (42101-4444444-4, Naya Nazimabad, 1 member, eligible).

Rations used below, unless a criterion says otherwise: Ahmed Khan Small on 2026-11-30 (slip RD-202611-0001); Ahmed Khan Small on 2026-12-05 (RD-202612-0001); Fatima Noor Small on 2026-12-10 (RD-202612-0002); Bilal Ahmed Large on 2026-12-12 (RD-202612-0003); Imran Sheikh Large on 2027-01-08 (RD-202701-0001).

- **R22-a**: Given the rations above, when the user picks December 2026, then families served is 3 (Ahmed Khan, Fatima Noor, Bilal Ahmed).
- **R22-b**: Given the rations above, when the user picks November 2026, then families served is 1 (Ahmed Khan's ration on 2026-11-30) and none of the December rations is counted.
- **R22-c**: Given Sana Malik is refused on 2026-12-06 as not eligible and Imran Sheikh is refused on 2026-12-07 because stock is short, when the December 2026 report is shown, then families served is still 3.
- **R22-d**: Given the report screen is opened on 2026-12-15 (PKT), when it loads, then the month picker shows 2026-12 and only December figures; when the user picks 2026-11, then only November figures are shown (families served 1).
- **R22-e (limit, just below the month)**: Given a ration dated 2026-11-30 at 23:59 PKT, when the December 2026 report is shown, then it is not counted.
- **R22-f (limit, at the start of the month)**: Given a ration dated 2026-12-01 at 00:00 PKT, when the December 2026 report is shown, then it is counted.
- **R22-g (limit, at the end of the month)**: Given a ration dated 2026-12-31 at 23:59 PKT, when the December 2026 report is shown, then it is counted.
- **R22-h (limit, just above the month)**: Given a ration dated 2027-01-01 at 00:00 PKT, when the December 2026 report is shown, then it is not counted.
- **R22-i (limit, at zero)**: Given October 2026 has no rations at all, when it is shown, then families served is 0.
- **R23-a**: Given the rations above, when the December 2026 area table is shown, then it has exactly five rows in this order: Naya Nazimabad 1, Orangi 1, Korangi 0, Lyari 1, Malir 0.
- **R23-b**: Given Malir has an eligible family (Imran Sheikh) who got no ration in December 2026, when the area table is shown, then Malir is shown with 0, not hidden.
- **R23-c**: Given the December 2026 area table, when the five numbers are added, then the total is 3, equal to families served.
- **R23-d**: Given October 2026 has no rations, when its area table is shown, then all five areas show 0.
- **R23-e (limit, at 0 and just above 0)**: Given Orangi has exactly one family served (Bilal Ahmed) and Korangi has none, when the December 2026 table is shown, then Orangi is 1 and Korangi is 0.
- **R24-a**: Given the rations above (two Small and one Large in December 2026), when December 2026 stock used is shown, then it is flour 40 kg, rice 20 kg, sugar 8 kg, oil 8 litres, daal 8 kg.
- **R24-b**: Given Imran Sheikh's Large ration is the only January 2027 ration, when January 2027 stock used is shown, then it is flour 20 kg, rice 10 kg, sugar 4 kg, oil 4 litres, daal 4 kg.
- **R24-c**: Given 100 kg of flour is added to stock in December 2026 and one Small package is given that month, when December 2026 stock used is shown, then flour used is 10 kg, because added stock is not used stock.
- **R24-d**: Given November 2026 had one Small ration, when the December 2026 report is shown, then November's 10/5/2/2/2 is not included and December shows 40/20/8/8/8.
- **R24-e**: Given October 2026 has no rations, when its stock used is shown, then flour 0 kg, rice 0 kg, sugar 0 kg, oil 0 litres and daal 0 kg are shown with their units.
- **R24-f (limit, at one package)**: Given exactly one Small package was given in the month, when stock used is shown, then it is 10/5/2/2/2.
- **R24-g (limit, just below one package)**: Given no ration was given in the month, when stock used is shown, then it is 0/0/0/0/0.
- **R24-h (limit, just above one package)**: Given exactly two Small packages were given in the month, when stock used is shown, then it is 20/10/4/4/4.
- **R24-i (limit, mixed packages)**: Given one Small and one Large package were given in the month, when stock used is shown, then it is 30/15/6/6/6.
- **R25-a**: Given the rations above and Bilal Ahmed's approval, when the December 2026 not-served list is shown, then it contains exactly Imran Sheikh (42101-*******-7) and then Zainab Bibi (42101-*******-4), in registration order.
- **R25-b**: Given Ahmed Khan got ration on 2026-11-30 and none in December 2026, when the December 2026 report is shown, then he appears in the not-served list, because last month's ration does not count as served this month.
- **R25-c**: Given Ahmed Khan, Fatima Noor and Bilal Ahmed each got ration in December 2026, when the December 2026 not-served list is shown, then none of the three appears in it.
- **R25-d**: Given Sana Malik is not eligible, when any month's not-served list is shown, then she never appears; given Bilal Ahmed's saved status is still review (a variant where no supervisor decision was made), when the December 2026 list is shown, then he does not appear either.
- **R25-e**: Given Bilal Ahmed was approved in December 2026 and got no ration in January 2027, when the January 2027 report is shown, then he appears in the not-served list as an eligible family.
- **R25-f**: Given Imran Sheikh is in the not-served list, when the row is shown, then it shows the name "Imran Sheikh" and the masked CNIC 42101-*******-7, and the full CNIC 42101-3333333-7 is not shown anywhere on the screen.
- **R25-g (limit, at zero)**: Given every eligible family got ration in the selected month, when the report is shown, then the not-served list is empty and the screen says clearly that no eligible family was missed.
- **R25-h (limit, just above zero)**: Given exactly one eligible family did not get ration in the month, when the report is shown, then the list has exactly that one family.
- **R25-i (limit, everyone)**: Given October 2026 has no rations, when it is shown, then every eligible family is listed: Ahmed Khan, Bilal Ahmed, Fatima Noor, Imran Sheikh and Zainab Bibi, with none served.
- **R26-a**: Given the December 2026 report is on screen, when Download CSV is clicked, then a file named ration-report-2026-12.csv is downloaded.
- **R26-b**: Given ration-report-2026-12.csv is opened in Excel, when it is read, then it shows Month 2026-12, Families served 3, the five area rows (Naya Nazimabad 1, Orangi 1, Korangi 0, Lyari 1, Malir 0), the five item rows (flour 40 kg, rice 20 kg, sugar 8 kg, oil 8 litres, daal 8 kg) and the two not-served families (Imran Sheikh 42101-*******-7, Zainab Bibi 42101-*******-4) — the same figures as the screen.
- **R26-c**: Given October 2026 has no rations, when its CSV is downloaded, then it shows 0 families served, all five areas 0, all five items 0, and the five eligible not-served families.
- **R26-d**: Given the downloaded CSV, when it is searched for a full CNIC such as 42101-3333333-7, then no full CNIC is found; the CNIC column holds 42101-*******-7.
- **R26-e**: Given a not-served family named "Khan, Ahmed", when the CSV is opened in Excel, then the whole name is in one cell and the CNIC stays in its own column.
- **R26-f**: Given the report is on screen for December 2026, when the user changes the picker to November 2026 and downloads, then the file is ration-report-2026-11.csv and contains only November's figures.
- **R26-g (limit, at zero rows)**: Given a month in which every eligible family was served, when the CSV is downloaded, then the "Eligible families not served" part still has its heading and its Name/CNIC column headings, with no data rows.
- **R26-h (limit, many rows)**: Given December 2026 has two not-served families, when the CSV is opened, then the not-served part has exactly two rows, Imran Sheikh first and Zainab Bibi second.
- **R26-i (limit, all zeros)**: Given October 2026 has no rations, when its CSV is opened, then every figure is written as 0 (never blank) for the five areas and the five items.
- **R26-j (limit, repeated download)**: Given the same month and data, when the CSV is downloaded twice, then both files have the same content.
- **R26-k (limit, formula-like name)**: Given a not-served family named "=Sum(A1:A2)", when the CSV is opened in Excel, then the name is shown as text and is not calculated as a formula.

## 5. Edge cases
- A month with no rations at all: 0 families served, all five areas 0, all five items 0, and every eligible family is listed as not served. Zeros are shown, never blanks.
- A ration dated on the last day of the previous month (2026-11-30) belongs to November only: it never adds to December's count, area table or stock used, and it does not keep the family out of December's not-served list.
- A ration dated on the first day of the next month (2027-01-01) never appears in the December report.
- Refused attempts (not registered, under review, not eligible, already received, not enough stock) appear nowhere: no families served, no area count, no stock used, and they do not remove a family from the not-served list.
- Stock added during the month is not "stock used"; only packages of successful rations count.
- Last minute of the month (23:59 PKT on the last day) belongs to that month; the first minute of the next month (00:00 PKT) belongs to the next month.
- A future month has no rations yet, so it shows zeros and lists every eligible family as not served.
- Every eligible family served: the not-served list is empty, with a clear message on screen, and the CSV keeps that part's headings with no rows.
- A family registered after the selected month still appears in that month's not-served list, because the desk records no registration date. (Question 7.1.)
- A family approved after the selected month appears in that month's not-served list, because the desk keeps no history of status changes. (Question 7.2.)
- No families registered at all: 0 families served, five area zeros, five item zeros, and an empty not-served list with a clear message.
- Two different families can share the same masked CNIC (only the area code and last digit stay visible); the name is always shown next to it and both rows are kept.
- Names containing a comma, a quote, a line break or a formula-like start (=, +, -) must not break the CSV columns or turn into a formula in Excel.
- Long lists must stay complete: the five area rows and five item rows are always shown, and no family is dropped from the not-served list.
- An invalid month value (for example 2026-13) can only come from outside the month picker; the expected behaviour is not decided yet. (Question 7.6.)

## 6. Not included
- Printing the report (printing is not in this version)
- A slip-level or ration-by-ration listing in the report (only the R22–R25 figures)
- Charts, month-to-month comparisons, or a whole-year total
- Reports by volunteer, by package size, or by eligibility status
- Stock added or stock remaining in the month (only stock used, R24)
- Editing or correcting a report after it is shown
- Export formats other than CSV (no PDF or Excel file)
- Sending the report by SMS or WhatsApp
- Showing the full CNIC anywhere on the screen or in the file (R9)

## 7. Questions and client answers
| Question | Client's answer |
|---|---|
| 7.1 The desk keeps no registration date. Should a family registered after the selected month appear in that month's not-served list? | Not answered yet — ask the client. |
| 7.2 The desk keeps no history of status changes. Should the not-served list use the family's status today or its status during the selected month? | Not answered yet — ask the client. |
| 7.3 Should the CSV keep the full CNIC for desk records, or the masked CNIC only? | Answered by the owner on 2026-12-15: masked CNIC only, in the R9 form `42101-*******-1`. `maskCnic` was changed to that form and the two Feature 1 masking tests were updated to match. |
| 7.4 Should the CSV also list every ration (slip number, date, family), or only the R22–R25 figures? | Not answered yet — this spec reports only the R22–R25 figures. |
| 7.5 Which month should the screen open on? | Not answered yet — this spec opens on the current PKT month. |
| 7.6 What should the report do if it is given an invalid month (for example 2026-13)? | Not answered yet — ask the client. |

## 8. Change log
- v1 (2026-12-15): first version, based on CLIENT-BRIEF.md (R22–R26), the assignment's Feature 4 screen requirements, and the 01–03 specs. Decisions recorded here: the month picker opens on the current PKT month; the CSV parts, columns and file name; masked CNIC only on screen and in the CSV; not-served list in registration order using current status; other months never count.
- v2 (2026-12-15): the owner confirmed the masking form (question 7.3): `maskCnic` now returns `42101-*******-1` (R9), and the two Feature 1 masking tests were updated to match.
