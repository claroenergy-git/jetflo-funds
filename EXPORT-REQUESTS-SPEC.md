# Download All Requests (Excel) — Spec

**Status:** Done — built 2026-12-17 · no database change
**Related:** [PROPOSED-FEATURES.md](PROPOSED-FEATURES.md) §2d · [REVIEW-MODE-SPEC.md](REVIEW-MODE-SPEC.md)

## Overview

A **Download Excel** button gives an `.xlsx` file of every submitted fund request, from the
first one to today, oldest first. Each row shows the party (vendor), what was requested, the
outcome (approved / partially approved / rejected / sent back / pending) and the dates.

## Requirements

- [x] Button on **Requests** (`/requests`) and the **Dashboard** (`/dashboard`).
- [x] Downloads `JetFlo-requests-YYYY-MM-DD.xlsx` (date in IST).
- [x] All requests that were ever submitted — every status except `draft` — no date filter.
- [x] Each user gets what they can already see in the portal: the query runs under the user's
      own login context, so row-level security applies (requesters get their own requests,
      finance and leadership get everything). Nobody sees more than on screen.
- [x] Header row in bold, frozen, with filters on every column. Amounts are real numbers
      (sortable/summable), dates are real Excel dates (`dd-mmm-yyyy`).
- [x] Amounts are never converted: each row has its own **Currency** column (INR / USD).

## Columns

| Column | From |
|---|---|
| Request No | `request_no` |
| Raised On | `created_at` |
| Submitted On | `submitted_at` |
| Party / Vendor | vendor name |
| Type | request category: CAPEX / Raw Material |
| Material | what the party supplies, from the brackets at the end of the vendor name — "AFC ELASTOMERS … (RUBBER)" → RUBBER; nested brackets kept ("(CONSUMABLES (PASTE))" → CONSUMABLES (PASTE)); blank when the name has none (6 of 74 rows on 2026-12-17) |
| Item Description | `item_description` |
| Budget Head | budget head sub-head |
| Requested By | requester name |
| Urgency | `urgency` |
| Payment Type | advance / against invoice / balance |
| Currency | `currency` |
| Amount Requested | `amount_requested` |
| Amount Approved | `amount_approved` |
| Amount Paid | `amount_paid` |
| Decision | Approved · Partially approved · Rejected · Sent back · Pending (accounts) · Pending (2nd approval) |
| Decision Date | `decided_at` (blank while pending) |
| Approved By | first approver |
| 2nd Approver | second approver |
| Remarks / Reason | rejection reason if rejected, else approval remarks |
| Current Status | portal status label (e.g. Paid, Closed) |
| First Paid On | `first_paid_at` |
| Closed On | `closed_at` |
| PO Number | linked purchase order |

**Decision** for requests now Paid or Closed is the approval they got (Approved, or Partially
approved when the approved amount is below the requested amount).

## DB / API changes

No DB change. New route `GET /api/requests/export` → `.xlsx` (401/redirect to login when not
signed in). Uses the existing `getFundRequests` query.

## Code

- `src/lib/request-export.ts` — pure column list + row mapping (no imports; unit-tested).
- `src/app/api/requests/export/route.ts` — builds the workbook with `exceljs`.
- `src/components/export-requests-button.tsx` — the button (a plain download link).

## Tests

`npm test` → `scripts/tests/request-export.test.mjs`: decision labels for every status
(incl. paid/closed partial vs full), decision date blank while pending, remarks choice,
missing vendor/approver, number parsing, column/header alignment, Type + Material placed right
after the party, and Material extraction (trailing bracket only, nested brackets, unbalanced or
empty brackets, no brackets).

## Notes / Decisions

- 2026-12-17: "Type" asked for by the user = the request category, plus the material written in
  the vendor name. There is no separate type field (e.g. Scrap) on requests; adding new request
  types would be a form + database change with its own spec.
