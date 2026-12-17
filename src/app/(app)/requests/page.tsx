import Link from "next/link";
import { requireProfile, getFundRequests } from "@/lib/data";
import { PageTitle } from "@/components/ui";
import { RequestTable } from "@/components/request-table";
import { RequestFilters } from "@/components/request-filters";
import { ExportRequestsButton } from "@/components/export-requests-button";

export default async function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; category?: string }>;
}) {
  const { status, category } = await searchParams;
  const profile = await requireProfile();

  const allRows: any[] = await getFundRequests(profile, { orderBy: "fr.created_at DESC" });
  const rows = allRows.filter(
    (r) => (!status || r.status === status) && (!category || r.category === category)
  );

  const isDraft = status === "draft";
  const isAllStatuses = !status || status !== "draft";

  return (
    <div className="space-y-6">
      <PageTitle
        title={profile.role === "requester" ? "My Fund Requests" : "All Fund Requests"}
        sub={`${rows?.length ?? 0} request${(rows?.length ?? 0) === 1 ? "" : "s"} logged in ledger`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <ExportRequestsButton />
            {profile.role === "requester" && (
            <Link
              href="/requests/new"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1e3e30] px-4 py-2.5 text-xs font-bold text-white shadow-[0_2px_8px_rgba(30,62,48,0.2)] hover:bg-[#142d21] hover:scale-[1.02] transition cursor-pointer"
            >
              + Raise New Request
            </Link>
            )}
          </div>
        }
      />

      {/* Primary Section Tabs: All Statuses & Drafts */}
      <div className="flex items-center gap-2 border-b border-[#e5decb] pb-3">
        <Link
          href={category ? `/requests?category=${category}` : "/requests"}
          className={`rounded-xl px-4 py-2 text-xs font-bold transition-all ${
            isAllStatuses
              ? "bg-[#1e3e30] text-white shadow-xs"
              : "text-[#536658] hover:bg-[#f0ebd9] hover:text-[#14261c]"
          }`}
        >
          All Statuses
        </Link>
        <Link
          href={category ? `/requests?status=draft&category=${category}` : "/requests?status=draft"}
          className={`rounded-xl px-4 py-2 text-xs font-bold transition-all ${
            isDraft
              ? "bg-[#1e3e30] text-white shadow-xs"
              : "text-[#536658] hover:bg-[#f0ebd9] hover:text-[#14261c]"
          }`}
        >
          Drafts
        </Link>
      </div>

      {/* Dropdown Filters for Category & Status */}
      {isAllStatuses && (
        <RequestFilters currentCategory={category} currentStatus={status} />
      )}

      {/* Requests Ledger Table */}
      <RequestTable rows={rows ?? []} showRequester={profile.role !== "requester"} />
    </div>
  );
}
