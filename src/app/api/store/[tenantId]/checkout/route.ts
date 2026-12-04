import { NextResponse } from "next/server";
import { createCustomerCookie, getCustomerSession } from "@/lib/auth";
import {
  createStorefrontOrder,
  hasRegisteredCustomerAccount,
  registerCustomerAccount,
} from "@/lib/data-service";
import { resolveApiStoreTenant } from "@/lib/tenant-context";
import { getTenantLockState } from "@/lib/tenant-lock";
import type { PaymentMethod } from "@/types/store";

export async function POST(
  request: Request,
  context: { params: Promise<{ tenantId: string }> }
) {
  try {
    const { tenantId } = await context.params;
    const resolved = await resolveApiStoreTenant(request, tenantId);
    if (!resolved.ok) return resolved.response;
    const { tenant } = resolved;

    const lock = getTenantLockState(tenant);
    if (lock.locked) {
      return NextResponse.json(
        {
          error:
            lock.message ||
            "Store checkout is locked because the store subscription is expired or suspended.",
        },
        { status: 403 }
      );
    }

    const body = (await request.json()) as {
      customer_name?: string;
      customer_email?: string;
      customer_phone?: string;
      shipping_address?: string;
      city?: string;
      postal_code?: string;
      payment_method?: PaymentMethod;
      promo_code?: string;
      courier_rule_id?: string;
      redeem_points?: number;
      account_password?: string;
      notes?: string;
      items?: { productId: string; variantId?: string | null; quantity: number }[];
    };

    if (
      !body.customer_name?.trim() ||
      !body.customer_email?.trim() ||
      !body.customer_phone?.trim() ||
      !body.shipping_address?.trim() ||
      !body.city?.trim()
    ) {
      return NextResponse.json(
        { error: "Please complete all required customer and shipping fields." },
        { status: 400 }
      );
    }

    const cleanEmail = body.customer_email.trim().toLowerCase();
    let customerSession = await getCustomerSession(tenant.id);
    let customerCreated = false;

    if (!customerSession) {
      if (await hasRegisteredCustomerAccount(tenant.id, cleanEmail)) {
        return NextResponse.json(
          {
            code: "ACCOUNT_EXISTS",
            error:
              "An account already exists for this email. Please sign in to complete checkout and redeem Rewards points.",
          },
          { status: 409 }
        );
      }

      const pwd = body.account_password?.trim() || "";
      if (pwd.length < 6) {
        return NextResponse.json(
          {
            error:
              "1st-time checkout creates your Customer Account — please enter a password (at least 6 characters).",
          },
          { status: 400 }
        );
      }

      const createdAccount = await registerCustomerAccount(tenant.id, {
        full_name: body.customer_name.trim(),
        email: cleanEmail,
        password: pwd,
        phone: body.customer_phone.trim(),
        city: body.city.trim(),
        address: body.shipping_address.trim(),
      });

      await createCustomerCookie({
        customerId: createdAccount.id,
        email: createdAccount.email,
        fullName: createdAccount.full_name,
        tenantId: tenant.id,
        tenantSlug: tenant.slug,
      });

      customerSession = {
        customerId: createdAccount.id,
        email: createdAccount.email,
        fullName: createdAccount.full_name,
        tenantId: tenant.id,
        tenantSlug: tenant.slug,
        role: "customer",
        exp: Date.now() + 7 * 86400_000,
      };
      customerCreated = true;
    }

    const order = await createStorefrontOrder({
      tenantId: tenant.id,
      customer_name: body.customer_name,
      customer_email: cleanEmail,
      customer_phone: body.customer_phone,
      shipping_address: body.shipping_address,
      city: body.city,
      postal_code: body.postal_code,
      payment_method: body.payment_method || "cod",
      promo_code: body.promo_code,
      courier_rule_id: body.courier_rule_id,
      redeem_points: body.redeem_points,
      authenticated_customer_email: customerSession.email,
      notes: body.notes,
      items: body.items ?? [],
    });

    return NextResponse.json(
      { order, customerCreated, authenticatedEmail: customerSession.email },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Checkout failed." },
      { status: 400 }
    );
  }
}
