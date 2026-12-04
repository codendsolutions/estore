import { NextResponse } from "next/server";
import { authorizeSuperadminRequest } from "@/lib/auth";
import {
  createBrandTenant,
  getPaginatedTenants,
  getSuperadminMetrics,
  resolveTenantForAdminEmail,
  updateTenantSubscriptionOrState,
} from "@/lib/data-service";
import { createSupabaseAdminClient, isServiceRoleConfigured } from "@/lib/supabase/server";
import { addCustomDomainToVercel } from "@/lib/vercel-domains";
import type { SubscriptionPlan } from "@/types/store";

export async function GET(request: Request) {
  const session = await authorizeSuperadminRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const page = Number(searchParams.get("page") || "1");
    const limit = Number(searchParams.get("limit") || "10");
    const q = searchParams.get("q") || "";
    const status = searchParams.get("status") || "all";
    const plan = searchParams.get("plan") || "all";

    const [tenants, metrics] = await Promise.all([
      getPaginatedTenants({ page, limit, q, status, plan }),
      getSuperadminMetrics(),
    ]);

    return NextResponse.json({ ...tenants, metrics });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load tenants." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const session = await authorizeSuperadminRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      name?: string;
      companyName?: string;
      company_name?: string;
      slug?: string;
      ownerEmail?: string;
      owner_email?: string;
      email?: string;
      ownerPassword?: string;
      owner_password?: string;
      password?: string;
      subscriptionPlan?: SubscriptionPlan;
      subscription_plan?: SubscriptionPlan;
      plan?: SubscriptionPlan;
      monthlyFee?: number;
      monthly_fee?: number;
      expiresAt?: string;
      expires_at?: string;
      subdomain?: string;
      customDomain?: string;
      custom_domain?: string;
      domain?: string;
      currency?: string;
      upsert?: boolean;
      isSuspended?: boolean;
      is_suspended?: boolean;
    };

    const name = (body.name || body.companyName || body.company_name || "").trim();
    const ownerEmail = (body.ownerEmail || body.owner_email || body.email || "").trim().toLowerCase();
    const ownerPassword = body.ownerPassword || body.owner_password || body.password || "";
    const rawPlan = body.subscriptionPlan || body.subscription_plan || body.plan;
    const rawMonthlyFee = body.monthlyFee ?? body.monthly_fee;
    const rawExpiresAt = body.expiresAt || body.expires_at;
    const rawCustomDomain = (body.customDomain || body.custom_domain || body.domain || "").trim();
    const shouldUpsert = body.upsert === true;
    const isSuspended = body.isSuspended ?? body.is_suspended;

    if (!ownerEmail || (!shouldUpsert && (!name || !ownerPassword))) {
      return NextResponse.json(
        { error: "Store Name, Owner Email, and Owner Password are required." },
        { status: 400 }
      );
    }

    const plan: SubscriptionPlan =
      rawPlan === "Pro" || rawPlan === "Growth" ? rawPlan : "Starter";

    const defaultFee = plan === "Pro" ? 199 : plan === "Growth" ? 79 : 29;
    const expiresAt =
      rawExpiresAt || new Date(Date.now() + 30 * 86400_000).toISOString();

    let tenant = shouldUpsert ? await resolveTenantForAdminEmail(ownerEmail) : null;
    const alreadyExisted = Boolean(tenant);

    if (tenant) {
      tenant = await updateTenantSubscriptionOrState(tenant.id, {
        ...(name ? { name } : {}),
        subscription_plan: plan,
        subscription_expires_at: expiresAt,
        ...(rawMonthlyFee !== undefined ? { monthly_fee: Number(rawMonthlyFee) } : {}),
        ...(isSuspended !== undefined ? { is_suspended: isSuspended } : {}),
        ...(rawCustomDomain ? { custom_domain: rawCustomDomain } : {}),
      });

      if (ownerPassword && ownerPassword.length >= 6 && isServiceRoleConfigured()) {
        const sb = createSupabaseAdminClient();
        const usersList = await sb.auth.admin.listUsers({ perPage: 200 });
        const existingAuthUser = usersList.data?.users?.find(
          (u) => u.email?.toLowerCase() === ownerEmail
        );
        if (existingAuthUser) {
          await sb.auth.admin.updateUserById(existingAuthUser.id, {
            password: ownerPassword,
            app_metadata: {
              tenant_id: tenant.id,
              tenant_slug: tenant.slug,
              role: "owner",
            },
          });
          await sb.from("profiles").upsert({
            id: existingAuthUser.id,
            tenant_id: tenant.id,
            full_name: `${tenant.name} Owner`,
            email: ownerEmail,
            role: "owner",
            is_active: true,
          });
        } else {
          const { data: createdAuth } = await sb.auth.admin.createUser({
            email: ownerEmail,
            password: ownerPassword,
            email_confirm: true,
            app_metadata: {
              tenant_id: tenant.id,
              tenant_slug: tenant.slug,
              role: "owner",
            },
          });
          if (createdAuth?.user) {
            await sb.from("profiles").upsert({
              id: createdAuth.user.id,
              tenant_id: tenant.id,
              full_name: `${tenant.name} Owner`,
              email: ownerEmail,
              role: "owner",
              is_active: true,
            });
          }
        }
      }
    } else {
      if (!name || !ownerPassword) {
        return NextResponse.json(
          { error: "Store Name, Owner Email, and Owner Password are required for new accounts." },
          { status: 400 }
        );
      }
      tenant = await createBrandTenant({
        name,
        slug: body.slug,
        ownerEmail,
        ownerPassword,
        subscriptionPlan: plan,
        monthlyFee: rawMonthlyFee !== undefined ? Number(rawMonthlyFee) : defaultFee,
        expiresAt,
        subdomain: body.subdomain,
        customDomain: rawCustomDomain || undefined,
        currency: body.currency,
      });
    }

    let domainStatus = null;
    if (tenant.custom_domain || tenant.root_domain) {
      try {
        domainStatus = await addCustomDomainToVercel(
          tenant.custom_domain || tenant.root_domain || ""
        );
        tenant = await updateTenantSubscriptionOrState(tenant.id, {
          custom_domain: domainStatus.domain,
          root_domain: domainStatus.rootDomain ?? tenant.root_domain ?? null,
          custom_domain_verified: domainStatus.verified,
          domain_verified: domainStatus.verified,
          domain_verification_json: {
            rootDomain: domainStatus.rootDomain,
            wwwDomain: domainStatus.wwwDomain,
            variants: domainStatus.variants,
            sslStatus: domainStatus.sslStatus,
            misconfigured: domainStatus.misconfigured,
            dnsInstructions: domainStatus.dnsInstructions,
            checkedAt: new Date().toISOString(),
          },
        });
      } catch (domainErr) {
        domainStatus = {
          domain: tenant.custom_domain,
          verified: false,
          sslStatus: "pending",
          error:
            domainErr instanceof Error
              ? domainErr.message
              : "Vercel domain registration failed",
        };
      }
    }

    const primaryOrigin = tenant.custom_domain
      ? `https://${tenant.custom_domain}`
      : tenant.root_domain
        ? `https://${tenant.root_domain}`
        : process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

    const storeUrl = tenant.custom_domain || tenant.root_domain
      ? primaryOrigin
      : `${primaryOrigin}/store/${tenant.slug}`;

    const adminUrl = tenant.custom_domain || tenant.root_domain
      ? `${primaryOrigin}/admin/login`
      : `${primaryOrigin}/store/${tenant.slug}/admin/login`;

    return NextResponse.json(
      {
        tenant,
        synced: alreadyExisted,
        domainStatus,
        urls: {
          storeUrl,
          adminUrl,
          fallbackStoreUrl: `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/store/${tenant.slug}`,
        },
      },
      { status: alreadyExisted ? 200 : 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create brand account." },
      { status: 400 }
    );
  }
}
