import { NextResponse } from "next/server";
import { createStorefrontOrder, resolveTenantByIdentifier } from "@/lib/data-service";
import { getTenantLockState } from "@/lib/tenant-lock";
import type { PaymentMethod } from "@/types/store";

export async function POST(
  request: Request,
  context: { params: Promise<{ tenantId: string }> }
) {
  try {
    const { tenantId } = await context.params;
    const tenant = await resolveTenantByIdentifier(tenantId);
    if (!tenant) {
      return NextResponse.json({ error: "Store not found." }, { status: 404 });
    }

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

    const order = await createStorefrontOrder({
      tenantId: tenant.id,
      customer_name: body.customer_name,
      customer_email: body.customer_email,
      customer_phone: body.customer_phone,
      shipping_address: body.shipping_address,
      city: body.city,
      postal_code: body.postal_code,
      payment_method: body.payment_method || "cod",
      promo_code: body.promo_code,
      courier_rule_id: body.courier_rule_id,
      notes: body.notes,
      items: body.items ?? [],
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Checkout failed." },
      { status: 400 }
    );
  }
}
