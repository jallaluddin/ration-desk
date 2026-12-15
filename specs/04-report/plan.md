# Plan: 04 Report

- Spec: specs/04-report/spec.md

> A plan says HOW. Do not add new rules here. If a rule is missing, add it to the spec first.

## 1. Approach
Implement `getMonthlyReport(month)` inside the existing `createRationDesk()` object in `lib/ration-desk.ts`, keeping the protected `RationDesk` type, the `MonthlyReport` shape and every exported name unchanged. The function filters the saved distributions by the month part of their date (`date.slice(0, 7)`), then counts distinct families (R22), groups them by the family's area with all five areas (R23), sums the package items (R24), and lists eligible families without a ration in registration order (R25). A new pure module `lib/report-csv.ts` turns a month and a report into the four CSV parts plus the file name, so R26 is tested without a browser. The `/report` page reads the shared saved desk, offers a month picker (current PKT month by default), shows the numbers and the not-served list, and downloads the CSV. Vitest tests come first, one test per acceptance criterion.

## 2. Files
| File | New or changed | What it does |
|---|---|---|
| lib/ration-desk.ts | changed | Implements `getMonthlyReport(month)` inside the desk; signature and `MonthlyReport` type unchanged. `maskCnic` may change to the R9 form only with owner approval (task 12). |
| lib/report-csv.ts | new | Pure CSV builder for R26: four parts, fixed orders, zeros, masked CNICs, quoting, formula-safe cells and the file name |
| app/report/page.tsx | new | Report screen: month picker, families served, area table, stock table, not-served list and Download CSV |
| tests/04-report.test.ts | new | One Vitest test per R22–R26 acceptance criterion plus the E edge cases |
| tests/01-families.test.ts | changed only with owner approval | The two R9 expectations, if `maskCnic` is aligned with the brief's `42101-*******-1` |
| specs/04-report/spec.md | unchanged | Source of the rules |
| components/use-desk.ts, lib/desk-storage.ts, app/page.tsx | unchanged | Shared saved desk; the home page already links to `/report` |

## 3. Data
Nothing new is stored. The report is computed from the saved desk data that already exists: `families` (a CNIC-keyed record, kept in registration order) and `distributions` (successful rations only, each with `date`). Shortened example of the existing saved data:

```
families: {
  "42101-1234567-1": { name: "Ahmed Khan", cnic: "42101-1234567-1", phone: "03001234567", area: "Naya Nazimabad", members: 3, income: 24000, status: "eligible" },
  "42101-7654321-3": { name: "Bilal Ahmed", cnic: "42101-7654321-3", phone: "03007654321", area: "Orangi", members: 6, income: 48000, status: "eligible" },
  "42101-2222222-2": { name: "Fatima Noor", cnic: "42101-2222222-2", phone: "03002222222", area: "Lyari", members: 4, income: 20000, status: "eligible" },
  // also: Sana Malik (Korangi, not eligible), Imran Sheikh (Malir, eligible), Zainab Bibi (Naya Nazimabad, eligible)
},
distributions: [
  { slip: "RD-202611-0001", cnic: "42101-1234567-1", package: { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 }, date: "2026-11-30" },
  { slip: "RD-202612-0001", cnic: "42101-1234567-1", package: { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 }, date: "2026-12-05" },
  { slip: "RD-202612-0002", cnic: "42101-2222222-2", package: { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 }, date: "2026-12-10" },
  { slip: "RD-202612-0003", cnic: "42101-7654321-3", package: { flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 }, date: "2026-12-12" }
]
```

`getMonthlyReport("2026-12")` returns exactly:

```
{
  familiesServed: 3,
  byArea: { "Naya Nazimabad": 1, "Orangi": 1, "Korangi": 0, "Lyari": 1, "Malir": 0 },
  stockUsed: { flour: 40, rice: 20, sugar: 8, oil: 8, daal: 8 },
  notServed: ["42101-3333333-7", "42101-4444444-4"]
}
```

The CSV is not stored either: it is built from the month, the report and the family names each time it is downloaded.

## 4. Functions
| Function | Input | Output | Rules |
|---|---|---|---|
| getMonthlyReport(month) | month "YYYY-MM" | MonthlyReport | R22–R25: the protected contract, unchanged |
| rationsInMonth(distributions, month) | saved records, month | records whose `date.slice(0, 7)` is the month | R22: other months never count |
| countFamiliesServed(rations) | month records | number, distinct CNICs | R22: one ration per family per month (R18) |
| countByArea(rations, families) | month records, family record | `Record<Area, number>` with all five areas | R23: area from the family record, 0 shown |
| sumStockUsed(rations) | month records | `Record<Item, number>` with all five items | R24: sum of package items only |
| listNotServed(families, rations) | family record, month records | `string[]` of CNICs in registration order | R25: eligible, no ration in month |
| currentMonthInPkt(now?) | date, default today | "YYYY-MM" | R22: picker default, Karachi time |
| buildReportCsv(month, report, families) | month, report, family record | `{ filename, content }` | R26: four parts, masked CNICs, `ration-report-YYYY-MM.csv` |
| csvCell(value) | text or number | one safe cell | R26: quote comma/quote/newline; neutralise `=`, `+`, `-`, `@` |
| maskCnic(cnic) | existing | R9 form `42101-*******-1` | R9, R25, R26: currently returns `42101-***-*-1`; owner decision needed (task 12) |

## 5. Screens
One `/report` page, used by volunteers and supervisors:
- A **month picker** that starts on the current PKT month. Every part of the page recalculates when it changes.
- **Families served** as a single number for the month.
- **Families served by area** table: five rows in the fixed order, zeros included.
- **Stock used** table: five rows with item, quantity and unit, zeros included.
- **Eligible families not served** list: name and masked CNIC for each family, in registration order, with a clear message when the list is empty.
- A **Download CSV** button that downloads `ration-report-YYYY-MM.csv` for the month on screen.

The page loads the shared desk from the browser (the saved desk arrives after the first render), shows zeros for an empty month, and never displays a full CNIC.

## 6. Test plan
| Test name | Checks criterion | Test file |
|---|---|---|
| R22-a | December 2026: families served = 3 | tests/04-report.test.ts |
| R22-b | November 2026: families served = 1; December rations not counted | tests/04-report.test.ts |
| R22-c | Refused attempts (not eligible, stock short) do not change 3 | tests/04-report.test.ts |
| R22-d | Picker defaults to 2026-12 on 2026-12-15 PKT; switching to 2026-11 shows November | tests/04-report.test.ts |
| R22-e | Limit: a ration on 2026-11-30 23:59 PKT is not in December | tests/04-report.test.ts |
| R22-f | Limit: a ration on 2026-12-01 00:00 PKT is in December | tests/04-report.test.ts |
| R22-g | Limit: a ration on 2026-12-31 23:59 PKT is in December | tests/04-report.test.ts |
| R22-h | Limit: a ration on 2027-01-01 00:00 PKT is not in December | tests/04-report.test.ts |
| R22-i | Limit: October 2026 has no rations, families served = 0 | tests/04-report.test.ts |
| R23-a | December area table: Naya Nazimabad 1, Orangi 1, Korangi 0, Lyari 1, Malir 0 | tests/04-report.test.ts |
| R23-b | Malir 0 is still shown (not hidden) | tests/04-report.test.ts |
| R23-c | The five area numbers add up to 3 = families served | tests/04-report.test.ts |
| R23-d | October: all five areas 0 | tests/04-report.test.ts |
| R23-e | Limit: Orangi exactly 1, Korangi at 0 | tests/04-report.test.ts |
| R24-a | December: 40/20/8/8/8 (kg, kg, kg, litres, kg) | tests/04-report.test.ts |
| R24-b | January 2027: 20/10/4/4/4 (Large only) | tests/04-report.test.ts |
| R24-c | 100 kg flour added in the month is not used stock; used flour = 10 | tests/04-report.test.ts |
| R24-d | November's 10/5/2/2/2 is not in December | tests/04-report.test.ts |
| R24-e | October: all five items 0 with their units | tests/04-report.test.ts |
| R24-f | Limit at one package: 10/5/2/2/2 | tests/04-report.test.ts |
| R24-g | Limit just below: no ration = 0/0/0/0/0 | tests/04-report.test.ts |
| R24-h | Limit just above: two Small = 20/10/4/4/4 | tests/04-report.test.ts |
| R24-i | Limit mixed: Small + Large = 30/15/6/6/6 | tests/04-report.test.ts |
| R25-a | December list: Imran Sheikh, then Zainab Bibi | tests/04-report.test.ts |
| R25-b | Ahmed Khan (November ration only) appears in December | tests/04-report.test.ts |
| R25-c | Families served in December do not appear | tests/04-report.test.ts |
| R25-d | Not-eligible Sana never appears; a review family is not listed | tests/04-report.test.ts |
| R25-e | Approved Bilal appears in January 2027 | tests/04-report.test.ts |
| R25-f | Row shows name and 42101-*******-7; full CNIC absent | tests/04-report.test.ts |
| R25-g | Limit at zero: empty list plus the clear message | tests/04-report.test.ts |
| R25-h | Limit just above zero: exactly one missing family | tests/04-report.test.ts |
| R25-i | Limit everyone: October lists all five eligible families | tests/04-report.test.ts |
| R26-a | File name is ration-report-2026-12.csv | tests/04-report.test.ts |
| R26-b | CSV content matches the screen: month, 3 served, area rows, item rows, two families | tests/04-report.test.ts |
| R26-c | October CSV: all zeros and the five not-served families | tests/04-report.test.ts |
| R26-d | No full CNIC in the CSV; CNIC column is masked | tests/04-report.test.ts |
| R26-e | A name with a comma stays in one cell | tests/04-report.test.ts |
| R26-f | Switching to November gives ration-report-2026-11.csv with November only | tests/04-report.test.ts |
| R26-g | Limit at zero rows: empty not-served part keeps heading and column headings | tests/04-report.test.ts |
| R26-h | Limit many rows: two rows, Imran first, Zainab second | tests/04-report.test.ts |
| R26-i | Limit all zeros: figures written as 0, never blank | tests/04-report.test.ts |
| R26-j | Limit repeated download: identical content | tests/04-report.test.ts |
| R26-k | Limit formula-like name "=Sum(A1:A2)" stays text | tests/04-report.test.ts |
| E1 | Future month: zeros and every eligible family | tests/04-report.test.ts |
| E2 | No families registered: zeros and an empty list with a message | tests/04-report.test.ts |
| E3 | Two families with the same masked CNIC keep both rows and their names | tests/04-report.test.ts |
| E4 | A family registered or approved after the selected month is listed (current-status rule; questions 7.1 and 7.2) | tests/04-report.test.ts |

## 7. Risks
- **Masking conflict (R9):** `maskCnic` returns `42101-***-*-1`, and the two Feature 1 tests expect that, but R9 and the 04 spec require `42101-*******-1`. Fixing `maskCnic` changes a protected function's behaviour and two existing tests, so task 12 asks the owner first. Until then R25-f cannot pass.
- **No registration date and no status history:** questions 7.1 and 7.2 are open. The plan follows the spec's current rule: current saved status, and registration order taken from the key order of the families record (stable for CNIC-like string keys). If the client wants historic status, the saved data needs a new field and an approved contract change.
- **Malformed saved data:** a distribution with a missing or malformed `date` is ignored by the month filter instead of crashing the report. A ration whose family is missing from the families record is counted in families served but skipped in the area table. Neither can happen through the normal rules (R2, R17), and the spec does not define them.
- **CSV in Excel:** comma CSV, UTF-8 and CRLF line endings are used; a machine whose Excel uses `;` as list separator may open everything in one column. Task 16 checks this by hand on the real machine. Names that look like formulas (`=`, `+`, `-`, `@`) are neutralised so Excel cannot run them.
- **Masked CNICs are not unique:** two families can share `42101-*******-1`. The name is always shown beside it and both rows are kept.
- **Invalid month (7.6):** `getMonthlyReport` receives any string. The page only sends `YYYY-MM` from the picker, and no behaviour is defined for `2026-13` until the client answers; no test covers it yet.
- **Contract drift:** `getMonthlyReport` and `MonthlyReport` are protected. The work adds no input or output to `lib/ration-desk.ts`, and the hidden tests keep calling the same names.
- **Timezone:** months come from the saved `YYYY-MM-DD` dates, which are already PKT dates; no time conversion is done in the report.
