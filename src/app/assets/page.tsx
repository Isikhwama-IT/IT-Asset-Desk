import { createSupabaseServerClient } from "@/lib/supabase-server";
import AssetsClientFilters, { type AssetListRow } from "@/components/AssetsClientFilters";
import AssetsDashboard, { getAssetsDashboardData } from "@/components/AssetsDashboard";
import Link from "next/link";
import { LayoutDashboard, List } from "lucide-react";

const PAGE_SIZE = 50;

interface SearchParams {
  view?: string;
  page?: string;
  q?: string;
  status?: string;
  cat?: string;
  dept?: string;
  site?: string;
  missing?: string;
  contact?: string;
}

async function getAssetsData(params: SearchParams) {
  const supabase = await createSupabaseServerClient();
  const page = Math.max(1, parseInt(params.page ?? "1", 10));
  const offset = (page - 1) * PAGE_SIZE;

  // Build filtered, paginated assets query
  let query = supabase.from("assets").select(
    `id, asset_code, description, serial_number, purchase_date,
    category:categories(name),
    status:statuses(name),
    owning_department:departments(name),
    assigned_to_contact:contacts!assets_assigned_to_contact_id_fkey(full_name),
    location:locations(name)`,
    { count: "exact" }
  );

  if (params.q) {
    query = query.or(
      `description.ilike.%${params.q}%,serial_number.ilike.%${params.q}%`
    );
  }
  if (params.status) {
    const ids = params.status.split(",").filter(Boolean);
    if (ids.length > 0) query = query.in("status_id", ids);
  }
  if (params.cat) {
    const ids = params.cat.split(",").filter(Boolean);
    if (ids.length > 0) query = query.in("category_id", ids);
  }
  if (params.dept) {
    const ids = params.dept.split(",").filter(Boolean);
    if (ids.length > 0) query = query.in("owning_department_id", ids);
  }
  if (params.site) {
    const ids = params.site.split(",").filter(Boolean);
    if (ids.length > 0) query = query.in("location_id", ids);
  }
  if (params.contact) {
    const ids = params.contact.split(",").filter(Boolean);
    if (ids.length > 0) query = query.in("assigned_to_contact_id", ids);
  }
  if (params.missing) {
    const fields = params.missing.split(",").filter(Boolean);
    if (fields.includes("dept")) query = query.is("owning_department_id", null);
    if (fields.includes("site")) query = query.is("location_id", null);
    if (fields.includes("contact")) query = query.is("assigned_to_contact_id", null);
  }

  const [
    { data: statuses },
    { data: categories },
    { data: departments },
    { data: locations },
    { data: jobLevels },
    { data: contacts },
    { data: assets, count },
  ] = await Promise.all([
    supabase.from("statuses").select("id, name").order("name"),
    supabase.from("categories").select("id, name").order("name"),
    supabase.from("departments").select("id, name").order("name"),
    supabase.from("locations").select("id, name").eq("is_active", true).order("name"),
    supabase.from("job_levels").select("id, name").order("name"),
    supabase.from("contacts").select("id, full_name, department_id, job_level_id").eq("is_active", true).order("full_name"),
    query.range(offset, offset + PAGE_SIZE - 1).order("asset_code")
      .overrideTypes<AssetListRow[], { merge: false }>(),
  ]);

  return {
    assets: assets ?? [],
    total: count ?? 0,
    page,
    pageSize: PAGE_SIZE,
    statuses: statuses ?? [],
    categories: categories ?? [],
    departments: departments ?? [],
    locations: locations ?? [],
    jobLevels: jobLevels ?? [],
    contacts: contacts ?? [],
  };
}

export default async function AssetsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const view = params.view === "list" ? "list" : "dashboard";
  const listData = view === "list" ? await getAssetsData(params) : null;
  const dashboardData = view === "dashboard" ? await getAssetsDashboardData() : null;
  const headerCount = listData?.total ?? dashboardData?.totalAssets ?? 0;

  return (
    <div className="p-4 sm:p-8">
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-1">
          <span className="w-1 h-3.5 rounded-full inline-block" style={{ background: "#C04F28" }} />
          <p className="text-[11px] font-medium uppercase tracking-widest" style={{ color: "#859474" }}>Inventory</p>
        </div>
        <h1
          className="text-2xl font-semibold"
          style={{ letterSpacing: "-0.03em", color: "#414042" }}
        >
          Assets
          <span className="ml-2 text-lg text-stone-400 font-normal">
            {headerCount}
          </span>
        </h1>
      </div>

      <div className="flex items-center bg-stone-100 rounded-lg p-0.5 gap-px w-fit mb-5">
        <Link
          href="/assets?view=dashboard"
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[12px] font-medium transition-colors ${
            view === "dashboard"
              ? "bg-white text-stone-800 shadow-sm"
              : "text-stone-500 hover:text-stone-700"
          }`}
        >
          <LayoutDashboard size={12} />
          Dashboard
        </Link>
        <Link
          href="/assets?view=list"
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[12px] font-medium transition-colors ${
            view === "list"
              ? "bg-white text-stone-800 shadow-sm"
              : "text-stone-500 hover:text-stone-700"
          }`}
        >
          <List size={12} />
          List
        </Link>
      </div>

      {dashboardData ? (
        <AssetsDashboard data={dashboardData} />
      ) : listData ? (
        <AssetsClientFilters
          assets={listData.assets}
          total={listData.total}
          page={listData.page}
          pageSize={listData.pageSize}
          statuses={listData.statuses}
          categories={listData.categories}
          departments={listData.departments}
          locations={listData.locations}
          jobLevels={listData.jobLevels}
          contacts={listData.contacts}
        />
      ) : null}
    </div>
  );
}
