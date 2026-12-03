import { NextResponse } from "next/server";
import { authorizeSuperadminRequest } from "@/lib/auth";
import {
  resolveTenantByIdentifier,
  updateTenantSubscriptionOrState,
} from "@/lib/data-service";
import {
  addCustomDomainToVercel,
  inspectVercelDomainStatus,
  normalizeCustomDomainPair,
  removeCustomDomainFromVercel,
} from "@/lib/vercel-domains";

export async function GET(request: Request) {
  const session = await authorizeSuperadminRequest(request);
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
      domain = tenant.custom_domain || tenant.root_domain || "";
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
        custom_domain: status.domain,
        root_domain: status.rootDomain ?? null,
        custom_domain_verified: status.verified,
        domain_verified: status.verified,
        domain_verification_json: {
          rootDomain: status.rootDomain,
          wwwDomain: status.wwwDomain,
          variants: status.variants,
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
  const session = await authorizeSuperadminRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      tenantId?: string;
      tenant_id?: string;
      domain?: string;
      customDomain?: string;
      custom_domain?: string;
    };
    const tenantId = (body.tenantId || body.tenant_id || "").trim();
    const rawDomain = (body.domain || body.customDomain || body.custom_domain || "").trim();

    if (!tenantId || !rawDomain) {
      return NextResponse.json(
        { error: "Both tenantId and domain are required." },
        { status: 400 }
      );
    }

    const normalized = normalizeCustomDomainPair(rawDomain);
    const tenant = await resolveTenantByIdentifier(tenantId);
    if (!tenant) {
      return NextResponse.json({ error: "Tenant not found." }, { status: 404 });
    }

    if (
      tenant.custom_domain &&
      tenant.custom_domain.toLowerCase() !== normalized.customDomain &&
      tenant.root_domain?.toLowerCase() !== normalized.rootDomain
    ) {
      await removeCustomDomainFromVercel(tenant.custom_domain);
    }

    const status = await addCustomDomainToVercel(normalized.customDomain);
    const updatedTenant = await updateTenantSubscriptionOrState(tenant.id, {
      custom_domain: normalized.customDomain,
      root_domain: normalized.rootDomain,
      custom_domain_verified: status.verified,
      domain_verified: status.verified,
      domain_verification_json: {
        rootDomain: status.rootDomain,
        wwwDomain: status.wwwDomain,
        variants: status.variants,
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
  const session = await authorizeSuperadminRequest(request);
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

    if (tenant.custom_domain || tenant.root_domain) {
      await removeCustomDomainFromVercel(tenant.custom_domain || tenant.root_domain || "");
    }

    const updatedTenant = await updateTenantSubscriptionOrState(tenant.id, {
      custom_domain: null,
      root_domain: null,
      custom_domain_verified: false,
      domain_verified: false,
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
