import { NextResponse } from "next/server";
import { authorizeSuperadminRequest } from "@/lib/auth";
import {
  hashCustomerPassword,
  resolveTenantByIdentifier,
  resolveTenantForAdminEmail,
  updateTenantSubscriptionOrState,
} from "@/lib/data-service";
import { getDemoStore } from "@/lib/demo-store";
import { createSupabaseAdminClient, isServiceRoleConfigured } from "@/lib/supabase/server";
import {
  addCustomDomainToVercel,
  normalizeCustomDomainPair,
  removeCustomDomainFromVercel,
} from "@/lib/vercel-domains";
import type { SubscriptionPlan, SubscriptionStatus } from "@/types/store";

async function findTenantByIdSlugOrEmail(rawIdentifier: string) {
  const decoded = decodeURIComponent(rawIdentifier).trim();
  const byIdOrSlug = await resolveTenantByIdentifier(decoded);
  if (byIdOrSlug) return byIdOrSlug;
  if (decoded.includes("@")) {
    return resolveTenantForAdminEmail(decoded);
  }
  return null;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await authorizeSuperadminRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const tenant = await findTenantByIdSlugOrEmail(id);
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
    const existing = await findTenantByIdSlugOrEmail(id);
    if (!existing) {
      return NextResponse.json({ error: "Tenant not found." }, { status: 404 });
    }

    const body = (await request.json()) as {
      name?: string;
      ownerEmail?: string;
      owner_email?: string;
      email?: string;
      ownerPassword?: string;
      owner_password?: string;
      password?: string;
      is_suspended?: boolean;
      isSuspended?: boolean;
      subscription_plan?: SubscriptionPlan;
      subscriptionPlan?: SubscriptionPlan;
      plan?: SubscriptionPlan;
      subscription_status?: SubscriptionStatus;
      subscription_expires_at?: string;
      expiresAt?: string;
      expires_at?: string;
      monthly_fee?: number;
      monthlyFee?: number;
      extendDays?: number;
      subdomain?: string | null;
      custom_domain?: string | null;
      customDomain?: string | null;
      domain?: string | null;
    };

    const nextOwnerEmail = (body.ownerEmail || body.owner_email || body.email || "")
      .trim()
      .toLowerCase();
    const nextOwnerPassword =
      (body.ownerPassword || body.owner_password || body.password || "").trim();

    const normalizedUpdates = {
      name: body.name,
      ...(nextOwnerEmail ? { support_email: nextOwnerEmail } : {}),
      is_suspended: body.is_suspended ?? body.isSuspended,
      subscription_plan: body.subscription_plan ?? body.subscriptionPlan ?? body.plan,
      subscription_status: body.subscription_status,
      subscription_expires_at:
        body.subscription_expires_at ?? body.expiresAt ?? body.expires_at,
      monthly_fee: body.monthly_fee ?? body.monthlyFee,
      extendDays: body.extendDays,
      subdomain: body.subdomain,
    };

    if (nextOwnerPassword.length >= 6 && isServiceRoleConfigured()) {
      const sb = createSupabaseAdminClient();
      const targetEmail = nextOwnerEmail || existing.support_email?.toLowerCase() || "";
      if (targetEmail) {
        let authUser = null;
        let page = 1;
        while (page <= 10 && !authUser) {
          const { data: listData } = await sb.auth.admin.listUsers({ page, perPage: 200 });
          authUser =
            listData?.users?.find((u) => u.email?.toLowerCase() === targetEmail) ?? null;
          if (!listData?.users || listData.users.length < 200) break;
          page += 1;
        }
        if (authUser) {
          await sb.auth.admin.updateUserById(authUser.id, {
            password: nextOwnerPassword,
            email_confirm: true,
            app_metadata: {
              ...(authUser.app_metadata ?? {}),
              tenant_id: existing.id,
              tenant_slug: existing.slug,
              role: "owner",
              admin_password_hash: hashCustomerPassword(nextOwnerPassword),
            },
          });
          const profileRow = {
            id: authUser.id,
            tenant_id: existing.id,
            full_name: `${body.name?.trim() || existing.name} Owner`,
            email: targetEmail,
            role: "owner",
          };
          const { error: profErr } = await sb.from("profiles").upsert({
            ...profileRow,
            is_active: true,
          });
          if (profErr) {
            await sb.from("profiles").upsert(profileRow);
          }
        }
      }
    }

    const incomingDomain =
      body.custom_domain !== undefined
        ? body.custom_domain
        : body.customDomain !== undefined
          ? body.customDomain
          : body.domain;

    if (incomingDomain !== undefined) {
      if (!incomingDomain || !incomingDomain.trim()) {
        if (existing.custom_domain || existing.root_domain) {
          await removeCustomDomainFromVercel(existing.custom_domain || existing.root_domain || "");
        }
        const updated = await updateTenantSubscriptionOrState(existing.id, {
          ...normalizedUpdates,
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
      const updated = await updateTenantSubscriptionOrState(existing.id, {
        ...normalizedUpdates,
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

    const updated = await updateTenantSubscriptionOrState(existing.id, normalizedUpdates);
    return NextResponse.json({ tenant: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update tenant." },
      { status: 400 }
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await authorizeSuperadminRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const existing = await findTenantByIdSlugOrEmail(id);
    if (!existing) {
      return NextResponse.json({ error: "Tenant not found." }, { status: 404 });
    }
    if (existing.slug === "demo") {
      return NextResponse.json(
        { error: "Cannot delete primary seeded demo tenant." },
        { status: 400 }
      );
    }

    if (existing.custom_domain || existing.root_domain) {
      await removeCustomDomainFromVercel(existing.custom_domain || existing.root_domain || "");
    }

    if (!isServiceRoleConfigured()) {
      const store = getDemoStore();
      store.tenants = store.tenants.filter((t) => t.id !== existing.id);
      store.storeUsers = store.storeUsers.filter((u) => u.tenant_id !== existing.id);
      return NextResponse.json({ ok: true, deletedId: existing.id });
    }

    const supabase = createSupabaseAdminClient();
    const { data: profs } = await supabase
      .from("profiles")
      .select("id")
      .eq("tenant_id", existing.id);

    await supabase.from("tenants").delete().eq("id", existing.id);

    if (profs) {
      for (const p of profs) {
        await supabase.auth.admin.deleteUser(p.id as string).catch(() => undefined);
      }
    }

    return NextResponse.json({ ok: true, deletedId: existing.id });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete tenant." },
      { status: 400 }
    );
  }
}
