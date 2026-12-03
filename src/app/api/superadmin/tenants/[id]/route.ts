import { NextResponse } from "next/server";
import { authorizeSuperadminRequest } from "@/lib/auth";
import {
  resolveTenantByIdentifier,
  updateTenantSubscriptionOrState,
} from "@/lib/data-service";
import {
  addCustomDomainToVercel,
  normalizeCustomDomainPair,
  removeCustomDomainFromVercel,
} from "@/lib/vercel-domains";
import type { SubscriptionPlan, SubscriptionStatus } from "@/types/store";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await authorizeSuperadminRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const tenant = await resolveTenantByIdentifier(id);
  if (!tenant) {
    return NextResponse.json({ error: "Tenant not found." }, { status: 404 });
  }
  return NextResponse.json({ tenant });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await authorizeSuperadminRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const body = (await request.json()) as {
      name?: string;
      is_suspended?: boolean;
      subscription_plan?: SubscriptionPlan;
      subscription_status?: SubscriptionStatus;
      subscription_expires_at?: string;
      monthly_fee?: number;
      extendDays?: number;
      subdomain?: string | null;
      custom_domain?: string | null;
      customDomain?: string | null;
      domain?: string | null;
    };

    const incomingDomain =
      body.custom_domain !== undefined
        ? body.custom_domain
        : body.customDomain !== undefined
          ? body.customDomain
          : body.domain;

    if (incomingDomain !== undefined) {
      const existing = await resolveTenantByIdentifier(id);
      if (!existing) {
        return NextResponse.json({ error: "Tenant not found." }, { status: 404 });
      }

      if (!incomingDomain || !incomingDomain.trim()) {
        if (existing.custom_domain || existing.root_domain) {
          await removeCustomDomainFromVercel(existing.custom_domain || existing.root_domain || "");
        }
        const updated = await updateTenantSubscriptionOrState(id, {
          ...body,
          custom_domain: null,
          root_domain: null,
          custom_domain_verified: false,
          domain_verified: false,
          domain_verification_json: {},
        });
        return NextResponse.json({ tenant: updated });
      }

      const normalized = normalizeCustomDomainPair(incomingDomain);
      if (
        existing.custom_domain &&
        existing.custom_domain.toLowerCase() !== normalized.customDomain
      ) {
        await removeCustomDomainFromVercel(existing.custom_domain);
      }

      const status = await addCustomDomainToVercel(normalized.customDomain);
      const updated = await updateTenantSubscriptionOrState(id, {
        ...body,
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
      return NextResponse.json({ tenant: updated, domainStatus: status });
    }

    const updated = await updateTenantSubscriptionOrState(id, body);
    return NextResponse.json({ tenant: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update tenant." },
      { status: 400 }
    );
  }
}
