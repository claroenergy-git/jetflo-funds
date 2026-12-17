// GET /api/requests/export — every submitted fund request as an .xlsx. Spec: EXPORT-REQUESTS-SPEC.md
import ExcelJS from "exceljs";
import { requireProfile, getFundRequests } from "@/lib/data";
import { istDateKey } from "@/lib/format";
import { EXPORT_COLUMNS, exportFileName, toExportRow, type ExportCell } from "@/lib/request-export";

/** Excel dates carry no timezone: store the IST calendar day so the sheet matches the portal. */
function istExcelDate(v: ExportCell): Date | null {
  if (v === null || v === "") return null;
  const d = v instanceof Date ? v : new Date(String(v));
  if (Number.isNaN(d.getTime())) return null;
  const [y, m, day] = istDateKey(d).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, day));
}

export async function GET() {
  // Runs under the user's own login context, so RLS limits rows to what they can see on screen.
  const profile = await requireProfile();
  const rows = await getFundRequests(profile, {
    statusNotIn: ["draft"],
    orderBy: "fr.created_at ASC",
  });

  const wb = new ExcelJS.Workbook();
  wb.creator = "JetFlo Funds Portal";
  wb.created = new Date();
  const ws = wb.addWorksheet("Requests", { views: [{ state: "frozen", ySplit: 1 }] });

  ws.columns = EXPORT_COLUMNS.map((c) => ({
    key: c.key,
    header: c.header,
    width: c.width,
    style:
      c.kind === "date"
        ? { numFmt: "dd-mmm-yyyy" }
        : c.kind === "money"
          ? { numFmt: "#,##0.00" }
          : {},
  }));

  for (const r of rows) {
    const row = toExportRow(r);
    for (const c of EXPORT_COLUMNS) {
      if (c.kind === "date") row[c.key] = istExcelDate(row[c.key]);
    }
    ws.addRow(row);
  }

  const header = ws.getRow(1);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E3E30" } };
  header.alignment = { vertical: "middle" };
  header.height = 20;
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: EXPORT_COLUMNS.length } };

  const buffer = await wb.xlsx.writeBuffer();
  const fileName = exportFileName(istDateKey(new Date()));

  return new Response(buffer as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "no-store",
    },
  });
}
