import { AdminOrdersClient } from "@/components/admin/AdminOrdersClient";
import { AdminShell } from "@/components/admin/AdminShell";
import { PaginationControls } from "@/components/PaginationControls";
import { getPaginatedOrders } from "@/lib/data-service";
import { requireAdminPageAccess } from "@/lib/tenant-context";
import { getTenantLockState } from "@/lib/tenant-lock";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { tenant, session, isCustomDomain } = await requireAdminPageAccess("orders");

  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page || 1) || 1);
  const rawLimit = Number(sp.limit || 10) || 10;
  const limit = [10, 25, 50].includes(rawLimit) ? rawLimit : 10;
  const q = typeof sp.q === "string" ? sp.q : "";
  const status = typeof sp.status === "string" ? sp.status : "all";

  const paginated = await getPaginatedOrders({
    tenantId: tenant.id,
    page,
    limit,
    q,
    status,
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
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Orders Management</h1>
          <p className="text-xs text-slate-500">
            Server-side paginated orders strictly isolated to {tenant.name}.
          </p>
        </div>

        <AdminOrdersClient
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
              basePath={isCustomDomain ? "/admin/orders" : `/store/${tenant.slug}/admin/orders`}
              queryParams={{ q, status }}
              itemLabel="orders"
              pageSizeOptions={[10, 25, 50]}
            />
          }
        />
      </div>
    </AdminShell>
  );
}
