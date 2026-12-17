// "Download Excel" row mapping — run with `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { EXPORT_COLUMNS, decisionLabel, toExportRow, exportFileName, materialFromVendorName } from "../../src/lib/request-export.ts";

const base = {
  request_no: "JF-CAP-0044",
  created_at: "2026-11-20T05:00:00Z",
  submitted_at: "2026-11-20T06:00:00Z",
  decided_at: "2026-11-21T08:00:00Z",
  vendor: { name: "AFC ELASTOMERS TECHNOLOGY PRIVATE LIMITED (RUBBER)" },
  item_description: "50 kW inverter",
  category: "capex",
  budget_head: { sub_head: "Electrical" },
  requester: { name: "Raju R" },
  urgency: "urgent",
  payment_type: "advance",
  currency: "INR",
  amount_requested: "100000.00",
  amount_approved: "100000.00",
  amount_paid: "0",
  approver: { name: "Moksha" },
  second_approver: null,
  approval_remarks: "OK",
  rejection_reason: null,
  status: "approved",
  first_paid_at: null,
  closed_at: null,
  po: { po_number: "PO-0012" },
};

test("decision label for every status", () => {
  const cases = {
    submitted: "Pending (accounts)",
    awaiting_second_approval: "Pending (2nd approval)",
    rejected: "Rejected",
    sent_back: "Sent back",
    partially_approved: "Partially approved",
    approved: "Approved",
    paid: "Approved",
    closed: "Approved",
  };
  for (const [status, label] of Object.entries(cases)) {
    assert.equal(decisionLabel({ ...base, status }), label, status);
  }
});

test("paid/closed after a partial approval still read as partially approved", () => {
  for (const status of ["paid", "closed", "approved"]) {
    assert.equal(decisionLabel({ ...base, status, amount_approved: "60000" }), "Partially approved", status);
  }
});

test("maps a full row with real numbers and readable labels", () => {
  const row = toExportRow(base);
  assert.equal(row.party, "AFC ELASTOMERS TECHNOLOGY PRIVATE LIMITED (RUBBER)");
  assert.equal(row.type, "CAPEX");
  assert.equal(row.material, "RUBBER");
  assert.equal(row.urgency, "Urgent");
  assert.equal(row.payment_type, "Advance");
  assert.equal(row.amount_requested, 100000);
  assert.equal(row.amount_paid, 0);
  assert.equal(row.decision, "Approved");
  assert.equal(row.decided_at, "2026-11-21T08:00:00Z");
  assert.equal(row.status, "Approved");
  assert.equal(row.po_number, "PO-0012");
  assert.equal(row.remarks, "OK");
});

test("pending requests have no decision date (even awaiting 2nd approval)", () => {
  assert.equal(toExportRow({ ...base, status: "submitted" }).decided_at, null);
  assert.equal(toExportRow({ ...base, status: "awaiting_second_approval" }).decided_at, null);
});

test("rejected rows show the rejection reason", () => {
  const row = toExportRow({ ...base, status: "rejected", rejection_reason: "Duplicate quote", approval_remarks: "x" });
  assert.equal(row.remarks, "Duplicate quote");
  assert.equal(row.decision, "Rejected");
});

test("missing vendor, approver, PO and amounts become blanks, not 'undefined'", () => {
  const row = toExportRow({
    ...base,
    vendor: null,
    approver: null,
    po: null,
    amount_approved: null,
    approval_remarks: "  ",
    currency: null,
    category: "raw_material",
  });
  assert.equal(row.party, null);
  assert.equal(row.approved_by, null);
  assert.equal(row.po_number, null);
  assert.equal(row.amount_approved, null);
  assert.equal(row.remarks, null);
  assert.equal(row.currency, "INR");
  assert.equal(row.type, "Raw Material");
  assert.equal(row.material, null);
  for (const v of Object.values(row)) assert.notEqual(v, "undefined");
});

test("USD stays USD — amounts are never converted", () => {
  const row = toExportRow({ ...base, currency: "usd", amount_requested: "12400" });
  assert.equal(row.currency, "USD");
  assert.equal(row.amount_requested, 12400);
});

test("every column has a value key in the row, and headers are unique", () => {
  const row = toExportRow(base);
  assert.deepEqual(Object.keys(row).sort(), EXPORT_COLUMNS.map((c) => c.key).sort());
  const headers = EXPORT_COLUMNS.map((c) => c.header);
  assert.equal(new Set(headers).size, headers.length);
  for (const h of ["Party / Vendor", "Type", "Material", "Decision", "Decision Date"]) assert.ok(headers.includes(h), h);
  // Type and Material sit right after the party
  const i = headers.indexOf("Party / Vendor");
  assert.deepEqual(headers.slice(i, i + 3), ["Party / Vendor", "Type", "Material"]);
});

test("file name", () => {
  assert.equal(exportFileName("2026-12-17"), "JetFlo-requests-2026-12-17.xlsx");
});

test("material comes only from a trailing bracket in the vendor name", () => {
  const cases = [
    ["AFC ELASTOMERS TECHNOLOGY PRIVATE LIMITED (RUBBER)", "RUBBER"],
    ["ABLE TECH (GUN METAL / BRASS)", "GUN METAL / BRASS"],
    ["SR FABRICATION (FABRICATION)  ", "FABRICATION"],
    ["FedEx Express TSCS (India) Pvt. Ltd. (TRANSPORT)", "TRANSPORT"],
    ["FedEx Express TSCS (India) Pvt. Ltd.", null],
    ["Supreme Industries", null],
    ["BROKEN (NAME", null],
    ["INDUSTRIAL AND CONSTRUCTION SOLUTIONS (CONSUMABLES (PASTE))", "CONSUMABLES (PASTE)"],
    ["UNBALANCED NAME)", null],
    ["EMPTY ( )", null],
    [null, null],
    [undefined, null],
  ];
  for (const [name, want] of cases) assert.equal(materialFromVendorName(name), want, String(name));
});
