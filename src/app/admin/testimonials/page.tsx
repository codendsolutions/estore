import { AdminShell } from "@/components/admin/AdminShell";
import { AdminTestimonialsClient } from "@/components/admin/AdminTestimonialsClient";
import {
  getPaginatedProducts,
  getTenantTestimonials,
  listTenantCustomers,
} from "@/lib/data-service";
import { requireAdminPageAccess } from "@/lib/tenant-context";
import { getTenantLockState } from "@/lib/tenant-lock";

export const dynamic = "force-dynamic";

export default async function AdminTestimonialsPage() {
  const { tenant, session, isCustomDomain } = await requireAdminPageAccess("testimonials");

  const [testimonials, customersResult, productsResult, lock] = await Promise.all([
    getTenantTestimonials(tenant.id),
    listTenantCustomers({ tenantId: tenant.id, page: 1, limit: 100, source: "all" }),
    getPaginatedProducts({ tenantId: tenant.id, page: 1, limit: 100, onlyActive: true }),
    Promise.resolve(getTenantLockState(tenant)),
  ]);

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
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Customer Testimonials
          </h1>
          <p className="text-xs text-slate-500">
            Create and manage customer testimonials displayed below Our Ingredient Promise on your
            Home page.
          </p>
        </div>

        <AdminTestimonialsClient
          initialTestimonials={testimonials}
          customers={customersResult.items}
          productTitles={productsResult.items.map((p) => p.title)}
          locked={lock.locked}
        />
      </div>
    </AdminShell>
  );
}
