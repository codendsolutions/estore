import { NextResponse } from "next/server";
import { authorizeSuperadminRequest } from "@/lib/auth";
import {
  resolveTenantByHost,
  resolveTenantByIdentifier,
  resolveTenantForAdminEmail,
  updateTenantSubscriptionOrState,
} from "@/lib/data-service";
import {
  addCustomDomainToVercel,
  inspectVercelDomainStatus,
  normalizeCustomDomainPair,
  removeCustomDomainFromVercel,
} from "@/lib/vercel-domains";

async function findTenant(identifier: string) {
  const clean = identifier.trim();
  const byIdOrSlug = await resolveTenantByIdentifier(clean);
  if (byIdOrSlug) return byIdOrSlug;
  if (clean.includes("@")) {
    return resolveTenantForAdminEmail(clean);
  }
  return null;
}

export async function GET(request: Request) {
  const session = await authorizeSuperadminRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const tenantRef = searchParams.get("tenantId") || searchParams.get("email") || "";
    let domain = searchParams.get("domain")?.trim().toLowerCase() || "";
    const tenant = tenantRef ? await findTenant(tenantRef) : null;

    if (tenantRef && !tenant && !domain) {
      return NextResponse.json({ error: "Tenant not found." }, { status: 404 });
    }
    if (tenant && !domain) {
      domain = tenant.custom_domain || tenant.root_domain || "";
    }

    if (!domain) {
      return NextResponse.json(
        { error: "Provide a domain or tenantId with a custom domain." },
        { status: 400 }
      );
    }

    const status = await inspectVercelDomainStatus(domain);

    if (tenant) {
      await updateTenantSubscriptionOrState(tenant.id, {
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
      email?: string;
      domain?: string;
      customDomain?: string;
      custom_domain?: string;
    };
    const tenantRef = (body.tenantId || body.tenant_id || body.email || "").trim();
    const rawDomain = (body.domain || body.customDomain || body.custom_domain || "").trim();

    if (!tenantRef || !rawDomain) {
      return NextResponse.json(
        { error: "Both tenantId (or email) and domain are required." },
        { status: 400 }
      );
    }

    const normalized = normalizeCustomDomainPair(rawDomain);
    const tenant = await findTenant(tenantRef);
    if (!tenant) {
      return NextResponse.json({ error: "Tenant not found." }, { status: 404 });
    }

    const existingOwner =
      (await resolveTenantByHost(normalized.customDomain)) ||
      (await resolveTenantByHost(normalized.rootDomain));
    if (existingOwner && existingOwner.id !== tenant.id) {
      return NextResponse.json(
        {
          error: `Custom domain "${normalized.customDomain}" is already assigned to "${existingOwner.name}" (${existingOwner.support_email || existingOwner.slug}). Remove it from that store first.`,
        },
        { status: 409 }
      );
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
    const tenantRef = searchParams.get("tenantId") || searchParams.get("email") || "";
    if (!tenantRef) {
      return NextResponse.json({ error: "tenantId or email is required." }, { status: 400 });
    }

    const tenant = await findTenant(tenantRef);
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
