import { NextResponse } from "next/server";
import { requireAdminApiAccess } from "@/lib/tenant-context";
import type { ContactMessage } from "@/types/store";

const contactStore = new Map<string, ContactMessage[]>();

function getTenantMessages(tenantId: string): ContactMessage[] {
  if (!contactStore.has(tenantId)) {
    contactStore.set(tenantId, [
      {
        id: "msg-1001",
        tenant_id: tenantId,
        name: "Sana Tariq",
        email: "sana@example.com",
        phone: "+92 321 9876543",
        subject: "Bulk order inquiry",
        message: "Hi, do you offer wholesale pricing on serums for salons?",
        status: "New",
        created_at: new Date(Date.now() - 7200_000).toISOString(),
      },
    ]);
  }
  return contactStore.get(tenantId)!;
}

export async function GET() {
  const guard = await requireAdminApiAccess("contact");
  if (!guard.ok) return guard.response;
  return NextResponse.json({ items: getTenantMessages(guard.tenant.id) });
}

export async function POST(request: Request) {
  const guard = await requireAdminApiAccess("contact");
  if (!guard.ok) return guard.response;
  const body = (await request.json()) as Partial<ContactMessage>;
  if (!body.name?.trim() || !body.email?.trim() || !body.message?.trim()) {
    return NextResponse.json(
      { error: "Name, email, and message are required." },
      { status: 400 }
    );
  }
  const created: ContactMessage = {
    id: `msg-${Date.now()}`,
    tenant_id: guard.tenant.id,
    name: body.name.trim(),
    email: body.email.trim(),
    phone: body.phone?.trim() || "",
    subject: body.subject?.trim() || "General Inquiry",
    message: body.message.trim(),
    status: "New",
    created_at: new Date().toISOString(),
  };
  const list = getTenantMessages(guard.tenant.id);
  list.unshift(created);
  return NextResponse.json({ item: created }, { status: 201 });
}

export async function PATCH(request: Request) {
  const guard = await requireAdminApiAccess("contact");
  if (!guard.ok) return guard.response;
  const body = (await request.json()) as { id?: string; status?: ContactMessage["status"] };
  if (!body.id || !body.status) {
    return NextResponse.json({ error: "id and status are required." }, { status: 400 });
  }
  const list = getTenantMessages(guard.tenant.id);
  const idx = list.findIndex((m) => m.id === body.id);
  if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });
  list[idx] = { ...list[idx], status: body.status };
  return NextResponse.json({ item: list[idx] });
}

export async function DELETE(request: Request) {
  const guard = await requireAdminApiAccess("contact");
  if (!guard.ok) return guard.response;
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id is required." }, { status: 400 });
  const list = getTenantMessages(guard.tenant.id);
  const idx = list.findIndex((m) => m.id === id);
  if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const [removed] = list.splice(idx, 1);
  return NextResponse.json({ deleted: removed });
}
