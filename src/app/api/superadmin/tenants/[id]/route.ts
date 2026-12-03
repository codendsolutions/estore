import { NextResponse } from "next/server";
import { getSuperadminSession } from "@/lib/auth";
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

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSuperadminSession();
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
    };

    if (body.custom_domain !== undefined) {
      const existing = await resolveTenantByIdentifier(id);
      if (!existing) {
        return NextResponse.json({ error: "Tenant not found." }, { status: 404 });
      }

      if (!body.custom_domain || !body.custom_domain.trim()) {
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

      const normalized = normalizeCustomDomainPair(body.custom_domain);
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
