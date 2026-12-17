/**
 * "Download Excel" — columns and row mapping for the all-requests export.
 * No imports on purpose: shared by the export route and the tests. Spec: EXPORT-REQUESTS-SPEC.md
 */

export type ExportCell = string | number | Date | null;
export type ExportColumn = { key: string; header: string; width: number; kind: "text" | "date" | "money" };

export const EXPORT_COLUMNS: ExportColumn[] = [
  { key: "request_no", header: "Request No", width: 14, kind: "text" },
  { key: "created_at", header: "Raised On", width: 13, kind: "date" },
  { key: "submitted_at", header: "Submitted On", width: 13, kind: "date" },
  { key: "party", header: "Party / Vendor", width: 30, kind: "text" },
  { key: "type", header: "Type", width: 14, kind: "text" },
  { key: "material", header: "Material", width: 22, kind: "text" },
  { key: "item", header: "Item Description", width: 42, kind: "text" },
  { key: "budget_head", header: "Budget Head", width: 20, kind: "text" },
  { key: "requested_by", header: "Requested By", width: 18, kind: "text" },
  { key: "urgency", header: "Urgency", width: 10, kind: "text" },
  { key: "payment_type", header: "Payment Type", width: 16, kind: "text" },
  { key: "currency", header: "Currency", width: 9, kind: "text" },
  { key: "amount_requested", header: "Amount Requested", width: 16, kind: "money" },
  { key: "amount_approved", header: "Amount Approved", width: 16, kind: "money" },
  { key: "amount_paid", header: "Amount Paid", width: 14, kind: "money" },
  { key: "decision", header: "Decision", width: 22, kind: "text" },
  { key: "decided_at", header: "Decision Date", width: 13, kind: "date" },
  { key: "approved_by", header: "Approved By", width: 18, kind: "text" },
  { key: "second_approver", header: "2nd Approver", width: 18, kind: "text" },
  { key: "remarks", header: "Remarks / Reason", width: 40, kind: "text" },
  { key: "status", header: "Current Status", width: 20, kind: "text" },
  { key: "first_paid_at", header: "First Paid On", width: 13, kind: "date" },
  { key: "closed_at", header: "Closed On", width: 13, kind: "date" },
  { key: "po_number", header: "PO Number", width: 16, kind: "text" },
];

const STATUS_TEXT: Record<string, string> = {
  draft: "Draft",
  submitted: "Submitted",
  sent_back: "Sent back",
  awaiting_second_approval: "Awaiting 2nd approval",
  approved: "Approved",
  partially_approved: "Partially approved",
  rejected: "Rejected",
  paid: "Paid",
  closed: "Closed",
};

const PAYMENT_TYPE_TEXT: Record<string, string> = {
  advance: "Advance",
  against_invoice: "Against Invoice",
  balance: "Balance Payment",
};

function num(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function text(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  return s === "" ? null : s;
}

/**
 * What the party supplies, as written in brackets at the end of the vendor name:
 * "AFC ELASTOMERS TECHNOLOGY PRIVATE LIMITED (RUBBER)" → "RUBBER". Only a trailing group counts,
 * so "FedEx Express TSCS (India) Pvt. Ltd." gives nothing rather than "India".
 */
export function materialFromVendorName(name: unknown): string | null {
  const s = text(name);
  if (!s || !s.endsWith(")")) return null;
  // Walk back to the "(" that matches the final ")" — handles "(CONSUMABLES (PASTE))".
  let depth = 0;
  for (let i = s.length - 1; i >= 0; i--) {
    if (s[i] === ")") depth++;
    else if (s[i] === "(" && --depth === 0) return text(s.slice(i + 1, -1));
  }
  return null;
}

const PENDING = new Set(["submitted", "awaiting_second_approval"]);

/** The outcome a person reads in the sheet, independent of later payment/closure. */
export function decisionLabel(r: { status: string; amount_requested?: unknown; amount_approved?: unknown }): string {
  switch (r.status) {
    case "submitted":
      return "Pending (accounts)";
    case "awaiting_second_approval":
      return "Pending (2nd approval)";
    case "rejected":
      return "Rejected";
    case "sent_back":
      return "Sent back";
    case "partially_approved":
      return "Partially approved";
    case "approved":
    case "paid":
    case "closed": {
      const req = num(r.amount_requested);
      const appr = num(r.amount_approved);
      return req !== null && appr !== null && appr < req ? "Partially approved" : "Approved";
    }
    default:
      return STATUS_TEXT[r.status] ?? r.status;
  }
}

/* eslint-disable @typescript-eslint/no-explicit-any */
/** One sheet row, keyed by EXPORT_COLUMNS[].key. Dates are left as the DB gave them. */
export function toExportRow(r: any): Record<string, ExportCell> {
  const pending = PENDING.has(r.status);
  return {
    request_no: text(r.request_no),
    created_at: r.created_at ?? null,
    submitted_at: r.submitted_at ?? null,
    party: text(r.vendor?.name),
    type: r.category === "capex" ? "CAPEX" : r.category === "raw_material" ? "Raw Material" : text(r.category),
    material: materialFromVendorName(r.vendor?.name),
    item: text(r.item_description),
    budget_head: text(r.budget_head?.sub_head),
    requested_by: text(r.requester?.name),
    urgency: r.urgency ? String(r.urgency).replace(/^\w/, (c: string) => c.toUpperCase()) : null,
    payment_type: PAYMENT_TYPE_TEXT[r.payment_type] ?? text(r.payment_type),
    currency: (text(r.currency) ?? "INR").toUpperCase(),
    amount_requested: num(r.amount_requested),
    amount_approved: num(r.amount_approved),
    amount_paid: num(r.amount_paid),
    decision: decisionLabel(r),
    decided_at: pending ? null : r.decided_at ?? null,
    approved_by: text(r.approver?.name),
    second_approver: text(r.second_approver?.name),
    remarks: r.status === "rejected" ? text(r.rejection_reason) : text(r.approval_remarks),
    status: STATUS_TEXT[r.status] ?? text(r.status),
    first_paid_at: r.first_paid_at ?? null,
    closed_at: r.closed_at ?? null,
    po_number: text(r.po?.po_number),
  };
}

export function exportFileName(istDate: string): string {
  return `JetFlo-requests-${istDate}.xlsx`;
}
