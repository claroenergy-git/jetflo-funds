import { btnSecondary } from "@/components/ui";

/** Downloads every submitted request as Excel (EXPORT-REQUESTS-SPEC.md). Plain link: no JS needed. */
export function ExportRequestsButton() {
  return (
    <a href="/api/requests/export" download className={btnSecondary} title="All submitted requests, first to latest">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <path d="M7 10l5 5 5-5" />
        <path d="M12 15V3" />
      </svg>
      Download Excel
    </a>
  );
}
