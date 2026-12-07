import { NextResponse } from "next/server";
import { getTenantTestimonials } from "@/lib/data-service";
import { resolveApiStoreTenant } from "@/lib/tenant-context";

export async function GET(
  request: Request,
  context: { params: Promise<{ tenantId: string }> }
) {
  const { tenantId } = await context.params;
  const resolved = await resolveApiStoreTenant(request, tenantId);
  if (!resolved.ok) return resolved.response;

  const testimonials = await getTenantTestimonials(resolved.tenant.id, {
    onlyPublished: true,
  });

  return NextResponse.json(
    { testimonials },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}
