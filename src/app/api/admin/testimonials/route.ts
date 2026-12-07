import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import {
  createTenantTestimonial,
  deleteTenantTestimonial,
  getTenantTestimonials,
  updateTenantTestimonial,
} from "@/lib/data-service";
import { requireAdminApiAccess } from "@/lib/tenant-context";
import { getTenantLockState } from "@/lib/tenant-lock";

export async function GET() {
  const guard = await requireAdminApiAccess("testimonials");
  if (!guard.ok) return guard.response;
  const testimonials = await getTenantTestimonials(guard.tenant.id);
  return NextResponse.json({ testimonials });
}

export async function POST(request: Request) {
  const guard = await requireAdminApiAccess("testimonials");
  if (!guard.ok) return guard.response;
  const { tenant } = guard;
  const lock = getTenantLockState(tenant);
  if (lock.locked) {
    return NextResponse.json({ error: lock.message }, { status: 403 });
  }

  try {
    const body = (await request.json()) as {
      customer_id?: string | null;
      customer_name?: string;
      customer_location?: string;
      product_title?: string;
      rating?: number;
      quote?: string;
      is_published?: boolean;
    };

    const result = await createTenantTestimonial(tenant.id, {
      customer_id: body.customer_id,
      customer_name: body.customer_name || "",
      customer_location: body.customer_location,
      product_title: body.product_title,
      rating: body.rating,
      quote: body.quote || "",
      is_published: body.is_published,
    });
    revalidatePath("/", "layout");
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to add testimonial." },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  const guard = await requireAdminApiAccess("testimonials");
  if (!guard.ok) return guard.response;
  const { tenant } = guard;
  const lock = getTenantLockState(tenant);
  if (lock.locked) {
    return NextResponse.json({ error: lock.message }, { status: 403 });
  }

  try {
    const body = (await request.json()) as {
      id?: string;
      customer_id?: string | null;
      customer_name?: string;
      customer_location?: string;
      product_title?: string;
      rating?: number;
      quote?: string;
      is_published?: boolean;
    };
    if (!body.id) {
      return NextResponse.json({ error: "Testimonial id is required." }, { status: 400 });
    }
    const result = await updateTenantTestimonial(tenant.id, body.id, body);
    revalidatePath("/", "layout");
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update testimonial." },
      { status: 400 }
    );
  }
}

export async function DELETE(request: Request) {
  const guard = await requireAdminApiAccess("testimonials");
  if (!guard.ok) return guard.response;
  const { tenant } = guard;
  const lock = getTenantLockState(tenant);
  if (lock.locked) {
    return NextResponse.json({ error: lock.message }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Testimonial id is required." }, { status: 400 });
    }
    const testimonials = await deleteTenantTestimonial(tenant.id, id);
    revalidatePath("/", "layout");
    return NextResponse.json({ testimonials });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete testimonial." },
      { status: 400 }
    );
  }
}
