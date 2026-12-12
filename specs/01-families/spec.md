# Spec: 01 Families

- Feature: 01 Families
- Status: Draft
<!-- Draft = being written. Checked = you checked it against the brief. Done = merged. -->

## 1. Goal
A simple web app for the welfare desk in Karachi to register families, validate their details, and determine eligibility based on income per person. Families are registered with head-of-household name, CNIC, phone, area, family size, and monthly income. The system calculates income per person and classifies families as eligible, under review, or not eligible.

## 2. User stories
- As a volunteer, I want to register a family with their details, so that they can receive ration assistance.
- As a supervisor, I want to review families in the "review" category and approve or reject them, so that eligibility is determined correctly.
- As a user, I want to see clear validation messages when my input is invalid, so that I can correct it.

## 3. Rules
- **R1**: Every family needs the name of the head of the family.
- **R2**: CNIC must look like 42101-1234567-1 (5 digits, dash, 7 digits, dash, 1 digit).
- **R3**: Phone must be 11 digits and start with 03, like 03001234567.
- **R4**: Area must be one of: Naya Nazimabad, Orangi, Korangi, Lyari, Malir.
- **R5**: Family members: a whole number from 1 to 20.
- **R6**: Monthly income of the whole family: a whole number of rupees.
- **R7**: The same CNIC cannot be registered twice.
- **R8**: We decide by income per person (income divided by members):
  - up to Rs 8,000 per person: **eligible**
  - more than Rs 8,000 and up to Rs 12,000: **review** (a supervisor must check; no ration yet)
  - more than Rs 12,000: **not eligible**
- **R9**: Never show the full CNIC on the screen. Show it like 42101-\*\*\*\*\*\*\*-1.
- **R10**: If something is wrong, save nothing and show a clear message.

> **Supervisor note**: For families in the "review" category (income per person > 8,000 and ≤ 12,000), supervisors can approve or reject. Approved families become eligible; rejected families become not eligible.

## 4. Acceptance criteria
At least one Given/When/Then with real numbers for every rule, with criteria for limits (at, just below, just above):

- **R1-a**: Given the head of family field is empty, when the user submits the form, then a clear message "Head of family name is required" appears and nothing is saved.
- **R1-b**: Given the head of family name is "Ahmed Khan", when the user submits the form, then the family is registered successfully.
- **R2-a**: Given the CNIC is "42101-1234567-1", when the user submits the form, then the CNIC is accepted.
- **R2-b**: Given the CNIC is "42101-123456-A1" (invalid format), when the user submits the form, then a message "CNIC must be in format 42101-1234567-1" appears and nothing is saved.
- **R2-c**: Given the CNIC is "42101-12345-1" (too short), when the user submits the form, then a message "CNIC must be in format 42101-1234567-1" appears.
- **R2-d**: Given the CNIC is "42101-12345678-1" (too long), when the user submits the form, then a message "CNIC must be in format 42101-1234567-1" appears.
- **R3-a**: Given the phone is "03001234567", when the user submits the form, then the phone is accepted.
- **R3-b**: Given the phone is "0301234567" (10 digits), when the user submits the form, then a message "Phone must be 11 digits starting with 03" appears.
- **R3-c**: Given the phone is "030012345678" (12 digits), when the user submits the form, then a message "Phone must be 11 digits starting with 03" appears.
- **R3-d**: Given the phone is "03101234567" (starts with 031), when the user submits the form, then a message "Phone must be 11 digits starting with 03" appears.
- **R4-a**: Given the area is "Korangi", when the user submits the form, then the area is accepted.
- **R4-b**: Given the area is "Gulshan", when the user submits the form, then a message "Area must be one of: Naya Nazimabad, Orangi, Korangi, Lyari, Malir" appears.
- **R5-a**: Given family members is "5", when the user submits the form, then the family is registered.
- **R5-b**: Given family members is "0", when the user submits the form, then a message "Family members must be between 1 and 20" appears.
- **R5-c**: Given family members is "21", when the user submits the form, then a message "Family members must be between 1 and 20" appears.
- **R5-d**: Given family members is "abc", when the user submits the form, then a message "Family members must be a whole number" appears.
- **R6-a**: Given monthly income is "20000", when the user submits the form, then the income is accepted.
- **R6-b**: Given monthly income is "-500", when the user submits the form, then a message "Monthly income must be a positive number" appears.
- **R6-c**: Given monthly income is "abc", when the user submits the form, then a message "Monthly income must be a whole number" appears.
- **R7-a**: Given a CNIC "42101-1234567-1" is already registered, when the user tries to register another family with the same CNIC, then a message "CNIC already registered" appears and nothing is saved.
- **R8-a**: Given income 30000, members 5 (income per person = 6000), when the system calculates, then the family is eligible.
- **R8-b**: Given income 50000, members 5 (income per person = 10000), when the system calculates, then the family is under review.
- **R8-c**: Given income 50000, members 5 (income per person = 10000, just above 8000), when the supervisor approves, then the family becomes eligible.
- **R8-d**: Given income 50000, members 5 (income per person = 10000, just above 8000), when the supervisor rejects, then the family becomes not eligible.
- **R8-e**: Given income 72000, members 5 (income per person = 14400, just above 12000), when the system calculates, then the family is not eligible.
- **R8-f**: Given income 60000, members 5 (income per person = 12000, exactly at boundary), when the system calculates, then the family is not eligible (more than Rs 12,000).
- **R8-g**: Given income 48000, members 5 (income per person = 9600, just below 12000 but above 8000), when the supervisor approves, then the family becomes eligible.
- **R8-h**: Given income 48000, members 5 (income per person = 9600, just below 12000 but above 8000), when the supervisor rejects, then the family becomes not eligible.
- **R9-a**: Given the CNIC is "42101-1234567-1", when it is displayed on screen, then it shows as "42101-\*\*\*\*\*\*\*-1".
- **R9-b**: Given the CNIC is "42101-9876543-1", when it is displayed on screen, then it shows as "42101-\*\*\*\*\*\*\*-1".
- **R10-a**: Given the form has validation errors (e.g., invalid CNIC), when the user submits, then no data is saved and a clear message explaining the error is shown.

## 5. Edge cases
- Return date before the borrow date: refused.
- A book returned twice: the second return is refused.

## 6. Not included
- Deleting or editing families
- SMS or WhatsApp messages
- Printing

## 7. Questions and client answers
| Question | Client's answer |
|---|---|
| Is the fee charged on the due date itself? | N/A |
| Can a student return a book on a holiday? | N/A |

## 8. Change log
- v1 (2026-12-13): first version, based on CLIENT-BRIEF.md and supervisor note about review family approval/rejection
