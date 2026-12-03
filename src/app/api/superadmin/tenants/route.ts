import { NextResponse } from "next/server";
import { getSuperadminSession } from "@/lib/auth";
import {
  createBrandTenant,
  getPaginatedTenants,
  getSuperadminMetrics,
  updateTenantSubscriptionOrState,
} from "@/lib/data-service";
import { addCustomDomainToVercel } from "@/lib/vercel-domains";
import type { SubscriptionPlan } from "@/types/store";

export async function GET(request: Request) {
  const session = await getSuperadminSession();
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
  const session = await getSuperadminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      name?: string;
      slug?: string;
      ownerEmail?: string;
      ownerPassword?: string;
      subscriptionPlan?: SubscriptionPlan;
      monthlyFee?: number;
      expiresAt?: string;
      subdomain?: string;
      customDomain?: string;
      currency?: string;
    };

    if (!body.name?.trim() || !body.ownerEmail?.trim() || !body.ownerPassword) {
      return NextResponse.json(
        { error: "Store Name, Owner Email, and Owner Password are required." },
        { status: 400 }
      );
    }

    const plan: SubscriptionPlan =
      body.subscriptionPlan === "Pro" || body.subscriptionPlan === "Growth"
        ? body.subscriptionPlan
        : "Starter";

    const defaultFee = plan === "Pro" ? 199 : plan === "Growth" ? 79 : 29;
    const expiresAt =
      body.expiresAt || new Date(Date.now() + 30 * 86400_000).toISOString();

    let tenant = await createBrandTenant({
      name: body.name,
      slug: body.slug,
      ownerEmail: body.ownerEmail,
      ownerPassword: body.ownerPassword,
      subscriptionPlan: plan,
      monthlyFee: body.monthlyFee !== undefined ? Number(body.monthlyFee) : defaultFee,
      expiresAt,
      subdomain: body.subdomain,
      customDomain: body.customDomain,
      currency: body.currency,
    });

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
          error: domainErr instanceof Error ? domainErr.message : "Vercel domain registration failed",
        };
      }
    }

    return NextResponse.json({ tenant, domainStatus }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create brand account." },
      { status: 400 }
    );
  }
}
