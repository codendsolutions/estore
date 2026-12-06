import { AdminProductsClient } from "@/components/admin/AdminProductsClient";
import { AdminShell } from "@/components/admin/AdminShell";
import { PaginationControls } from "@/components/PaginationControls";
import { getPaginatedProducts } from "@/lib/data-service";
import { requireAdminPageAccess } from "@/lib/tenant-context";
import { getTenantLockState } from "@/lib/tenant-lock";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { tenant, session, isCustomDomain } = await requireAdminPageAccess("products");

  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page || 1) || 1);
  const rawLimit = Number(sp.limit || 10) || 10;
  const limit = [10, 25, 50].includes(rawLimit) ? rawLimit : 10;
  const q = typeof sp.q === "string" ? sp.q : "";
  const status = typeof sp.status === "string" ? sp.status : "all";

  const paginated = await getPaginatedProducts({
    tenantId: tenant.id,
    page,
    limit,
    q,
    statusFilter: status as "all" | "active" | "inactive" | "low_stock",
  });

  const lock = getTenantLockState(tenant);

  return (
    <AdminShell
      tenant={tenant}
      email={session.email}
      fullName={session.fullName}
      role={session.role}
      permissions={session.permissions}
      lockedMessage={lock.locked ? lock.message : null}
      isCustomDomain={isCustomDomain}
    >
      <div className="space-y-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Products Catalog</h1>
          <p className="text-xs text-slate-500">
            Server-side paginated inventory isolated by tenant_id ({paginated.total} products).
          </p>
        </div>

        <AdminProductsClient
          key={`${paginated.page}-${paginated.limit}-${q}-${status}`}
          initialData={paginated}
          currency={tenant.currency}
          locked={lock.locked}
          initialQuery={{ q, status }}
          paginationFooter={
            <PaginationControls
              page={paginated.page}
              limit={paginated.limit}
              total={paginated.total}
              totalPages={paginated.totalPages}
              basePath={isCustomDomain ? "/admin/products" : `/store/${tenant.slug}/admin/products`}
              queryParams={{ q, status }}
              itemLabel="products"
              pageSizeOptions={[10, 25, 50]}
            />
          }
        />
      </div>
    </AdminShell>
  );
}
