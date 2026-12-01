import { NextResponse } from "next/server";
import { getSuperadminSession } from "@/lib/auth";
import {
  resolveTenantByIdentifier,
  updateTenantSubscriptionOrState,
} from "@/lib/data-service";
import {
  addCustomDomainToVercel,
  inspectVercelDomainStatus,
  removeCustomDomainFromVercel,
} from "@/lib/vercel-domains";

export async function GET(request: Request) {
  const session = await getSuperadminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const tenantId = searchParams.get("tenantId") || "";
    let domain = searchParams.get("domain")?.trim().toLowerCase() || "";

    if (tenantId && !domain) {
      const tenant = await resolveTenantByIdentifier(tenantId);
      if (!tenant) {
        return NextResponse.json({ error: "Tenant not found." }, { status: 404 });
      }
      domain = tenant.custom_domain || "";
    }

    if (!domain) {
      return NextResponse.json(
        { error: "Provide a domain or tenantId with a custom domain." },
        { status: 400 }
      );
    }

    const status = await inspectVercelDomainStatus(domain);

    if (tenantId) {
      await updateTenantSubscriptionOrState(tenantId, {
        custom_domain_verified: status.verified,
        domain_verification_json: {
          sslStatus: status.sslStatus,
          misconfigured: status.misconfigured,
          dnsInstructions: status.dnsInstructions,
          checkedAt: new Date().toISOString(),
        },
      });
    }

    return NextResponse.json(status);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to verify domain." },
      { status: 400 }
    );
  }
}

export async function POST(request: Request) {
  const session = await getSuperadminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as { tenantId?: string; domain?: string };
    const tenantId = body.tenantId?.trim() || "";
    const rawDomain = body.domain?.trim().toLowerCase() || "";
    const cleanDomain = rawDomain.replace(/^https?:\/\//, "").replace(/\/.*$/, "");

    if (!tenantId || !cleanDomain) {
      return NextResponse.json(
        { error: "Both tenantId and domain are required." },
        { status: 400 }
      );
    }

    const tenant = await resolveTenantByIdentifier(tenantId);
    if (!tenant) {
      return NextResponse.json({ error: "Tenant not found." }, { status: 404 });
    }

    if (tenant.custom_domain && tenant.custom_domain !== cleanDomain) {
      await removeCustomDomainFromVercel(tenant.custom_domain);
    }

    const status = await addCustomDomainToVercel(cleanDomain);
    const updatedTenant = await updateTenantSubscriptionOrState(tenant.id, {
      custom_domain: cleanDomain,
      custom_domain_verified: status.verified,
      domain_verification_json: {
        sslStatus: status.sslStatus,
        misconfigured: status.misconfigured,
        dnsInstructions: status.dnsInstructions,
        checkedAt: new Date().toISOString(),
      },
    });

    return NextResponse.json({ tenant: updatedTenant, status });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to map custom domain." },
      { status: 400 }
    );
  }
}

export async function DELETE(request: Request) {
  const session = await getSuperadminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const tenantId = searchParams.get("tenantId") || "";
    if (!tenantId) {
      return NextResponse.json({ error: "tenantId is required." }, { status: 400 });
    }

    const tenant = await resolveTenantByIdentifier(tenantId);
    if (!tenant) {
      return NextResponse.json({ error: "Tenant not found." }, { status: 404 });
    }

    if (tenant.custom_domain) {
      await removeCustomDomainFromVercel(tenant.custom_domain);
    }

    const updatedTenant = await updateTenantSubscriptionOrState(tenant.id, {
      custom_domain: null,
      custom_domain_verified: false,
      domain_verification_json: {},
    });

    return NextResponse.json({ tenant: updatedTenant });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to remove custom domain." },
      { status: 400 }
    );
  }
}
