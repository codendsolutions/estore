import { NextResponse } from "next/server";
import {
  createStoreUser,
  deleteStoreUser,
  listStoreUsers,
  updateStoreUser,
} from "@/lib/data-service";
import { hasAdminPermission } from "@/lib/rbac";
import { getActiveAdminContext } from "@/lib/tenant-context";
import { getTenantLockState } from "@/lib/tenant-lock";
import type { AdminPermission, AdminRole } from "@/types/store";

export async function GET() {
  const { tenant, session } = await getActiveAdminContext();
  if (!session || !tenant || session.tenantId !== tenant.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasAdminPermission(session, "users")) {
    return NextResponse.json({ error: "Access denied: missing Users & Rights permission." }, { status: 403 });
  }

  const users = await listStoreUsers(tenant.id);
  return NextResponse.json({ users });
}

export async function POST(request: Request) {
  const { tenant, session } = await getActiveAdminContext();
  if (!session || !tenant || session.tenantId !== tenant.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasAdminPermission(session, "users")) {
    return NextResponse.json({ error: "Access denied: missing Users & Rights permission." }, { status: 403 });
  }
  const lock = getTenantLockState(tenant);
  if (lock.locked) {
    return NextResponse.json({ error: lock.message }, { status: 403 });
  }

  try {
    const body = (await request.json()) as {
      full_name?: string;
      email?: string;
      password?: string;
      role?: AdminRole;
      permissions?: AdminPermission[];
    };

    const user = await createStoreUser(tenant.id, {
      full_name: body.full_name || "",
      email: body.email || "",
      password: body.password || "",
      role: body.role === "owner" || body.role === "manager" || body.role === "staff" ? body.role : "staff",
      permissions: Array.isArray(body.permissions) ? body.permissions : undefined,
    });
    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create team user." },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  const { tenant, session } = await getActiveAdminContext();
  if (!session || !tenant || session.tenantId !== tenant.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasAdminPermission(session, "users")) {
    return NextResponse.json({ error: "Access denied: missing Users & Rights permission." }, { status: 403 });
  }
  const lock = getTenantLockState(tenant);
  if (lock.locked) {
    return NextResponse.json({ error: lock.message }, { status: 403 });
  }

  try {
    const body = (await request.json()) as {
      id?: string;
      full_name?: string;
      role?: AdminRole;
      permissions?: AdminPermission[];
      is_active?: boolean;
      password?: string;
    };
    if (!body.id) {
      return NextResponse.json({ error: "User id is required." }, { status: 400 });
    }
    if (body.id === session.userId && body.is_active === false) {
      return NextResponse.json({ error: "You cannot deactivate your own active admin account." }, { status: 400 });
    }

    const user = await updateStoreUser(tenant.id, body.id, {
      full_name: body.full_name,
      role: body.role,
      permissions: Array.isArray(body.permissions) ? body.permissions : undefined,
      is_active: body.is_active,
      password: body.password,
    });
    return NextResponse.json({ user });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update team user." },
      { status: 400 }
    );
  }
}

export async function DELETE(request: Request) {
  const { tenant, session } = await getActiveAdminContext();
  if (!session || !tenant || session.tenantId !== tenant.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasAdminPermission(session, "users")) {
    return NextResponse.json({ error: "Access denied: missing Users & Rights permission." }, { status: 403 });
  }
  const lock = getTenantLockState(tenant);
  if (lock.locked) {
    return NextResponse.json({ error: lock.message }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "User id is required." }, { status: 400 });
    }
    if (id === session.userId) {
      return NextResponse.json({ error: "You cannot delete your own active admin account." }, { status: 400 });
    }

    await deleteStoreUser(tenant.id, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete team user." },
      { status: 400 }
    );
  }
}
