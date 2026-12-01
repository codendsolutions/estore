import { redirect } from "next/navigation";
import { getSuperadminSession } from "@/lib/auth";
import { getPaginatedTenants } from "@/lib/data-service";
import { PaginationControls } from "@/components/PaginationControls";
import { SuperadminShell } from "@/components/superadmin/SuperadminShell";
import { TenantsTableClient } from "@/components/superadmin/TenantsTableClient";

export const dynamic = "force-dynamic";

export default async function SuperadminTenantsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getSuperadminSession();
  if (!session) {
    redirect("/superadmin/login");
  }

  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page || 1) || 1);
  const rawLimit = Number(sp.limit || 10) || 10;
  const limit = [10, 25, 50].includes(rawLimit) ? rawLimit : 10;
  const q = typeof sp.q === "string" ? sp.q : "";
  const status = typeof sp.status === "string" ? sp.status : "all";
  const plan = typeof sp.plan === "string" ? sp.plan : "all";

  const paginated = await getPaginatedTenants({ page, limit, q, status, plan });

  return (
    <SuperadminShell email={session.email}>
      <div className="space-y-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Tenants &amp; Subscriptions
          </h1>
          <p className="text-xs text-slate-500">
            Server-side paginated brand directory with subscription renewal, store suspension, and
            Vercel custom domain SSL verification.
          </p>
        </div>

        <TenantsTableClient
          key={`${paginated.page}-${paginated.limit}-${q}-${status}-${plan}`}
          initialData={paginated}
          basePath="/superadmin/tenants"
          initialQuery={{ q, status, plan }}
          paginationFooter={
            <PaginationControls
              page={paginated.page}
              limit={paginated.limit}
              total={paginated.total}
              totalPages={paginated.totalPages}
              basePath="/superadmin/tenants"
              queryParams={{ q, status, plan }}
              itemLabel="tenants"
              pageSizeOptions={[10, 25, 50]}
            />
          }
        />
      </div>
    </SuperadminShell>
  );
}
