import crypto from "crypto";
import { cookies } from "next/headers";
import { normalizeAdminPermissions } from "@/lib/rbac";
import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import type { AdminPermission, AdminRole } from "@/types/store";

const SUPERADMIN_COOKIE = "saas_superadmin_session";
const ADMIN_COOKIE = "saas_admin_session";
const CUSTOMER_COOKIE = "saas_customer_session";

function getSigningSecret(): string {
  return (
    process.env.SUPERADMIN_SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "dev-only-saas-session-signing-secret"
  );
}

function signPayload(payloadB64: string): string {
  return crypto.createHmac("sha256", getSigningSecret()).update(payloadB64).digest("base64url");
}

function encodeToken(data: Record<string, unknown>): string {
  const payloadB64 = Buffer.from(JSON.stringify(data)).toString("base64url");
  const sig = signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}

function decodeToken<T>(token: string | undefined): T | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  const expected = signPayload(payloadB64);
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as T & {
      exp?: number;
    };
    if (parsed.exp && parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export interface SuperadminSession {
  email: string;
  role: "superadmin";
  exp: number;
}

export interface TenantAdminSession {
  userId: string;
  email: string;
  fullName?: string;
  tenantId: string;
  tenantSlug: string;
  role: AdminRole;
  permissions: AdminPermission[];
  exp: number;
}

export interface CustomerSession {
  customerId: string;
  email: string;
  fullName: string;
  tenantId: string;
  tenantSlug: string;
  role: "customer";
  exp: number;
}

export function getSuperadminCredentials(): { email: string; password: string } {
  return {
    email: process.env.SUPERADMIN_EMAIL?.trim() || "superadmin@platform.local",
    password: process.env.SUPERADMIN_PASSWORD?.trim() || "superadmin123",
  };
}

export async function createSuperadminCookie(email: string): Promise<void> {
  const cookieStore = await cookies();
  const token = encodeToken({
    email,
    role: "superadmin",
    exp: Date.now() + 7 * 86400_000,
  });
  cookieStore.set(SUPERADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 7 * 86400,
  });
}

export async function clearSuperadminCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SUPERADMIN_COOKIE);
}

export async function getSuperadminSession(): Promise<SuperadminSession | null> {
  const cookieStore = await cookies();
  const cookieSession = decodeToken<SuperadminSession>(
    cookieStore.get(SUPERADMIN_COOKIE)?.value
  );
  if (cookieSession?.role === "superadmin") {
    return cookieSession;
  }

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const metaRole = user.app_metadata?.role;
        const allowedEmail = getSuperadminCredentials().email.toLowerCase();
        if (metaRole === "superadmin" || user.email?.toLowerCase() === allowedEmail) {
          return {
            email: user.email || allowedEmail,
            role: "superadmin",
            exp: Date.now() + 3600_000,
          };
        }
      }
    } catch {
      return null;
    }
  }

  return null;
}

function timingSafeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function authorizeSuperadminRequest(
  request?: Request
): Promise<(SuperadminSession & { viaApiKey?: boolean }) | null> {
  if (request) {
    const configuredKey = process.env.SUPERADMIN_APP_KEY?.trim();
    if (configuredKey) {
      const authHeader = request.headers.get("authorization") || "";
      const bearerToken = authHeader.toLowerCase().startsWith("bearer ")
        ? authHeader.slice(7).trim()
        : "";
      const headerCandidates = [
        bearerToken,
        request.headers.get("x-api-key")?.trim() || "",
        request.headers.get("x-app-key")?.trim() || "",
        request.headers.get("x-superadmin-key")?.trim() || "",
      ].filter(Boolean);

      if (headerCandidates.some((candidate) => timingSafeMatch(candidate, configuredKey))) {
        return {
          email: "external-superadmin@platform.local",
          role: "superadmin",
          viaApiKey: true,
          exp: Date.now() + 3600_000,
        };
      }
    }
  }

  return getSuperadminSession();
}

export async function createTenantAdminCookie(
  session: Omit<TenantAdminSession, "exp" | "permissions"> & { permissions?: AdminPermission[] }
): Promise<void> {
  const cookieStore = await cookies();
  const permissions = normalizeAdminPermissions(session.role, session.permissions);
  const token = encodeToken({
    ...session,
    permissions,
    exp: Date.now() + 7 * 86400_000,
  });
  cookieStore.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 7 * 86400,
  });
}

export async function clearTenantAdminCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_COOKIE);
}

export async function createCustomerCookie(
  session: Omit<CustomerSession, "exp" | "role">
): Promise<void> {
  const cookieStore = await cookies();
  const token = encodeToken({
    ...session,
    role: "customer",
    exp: Date.now() + 7 * 86400_000,
  });
  cookieStore.set(CUSTOMER_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 7 * 86400,
  });
}

export async function clearCustomerCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(CUSTOMER_COOKIE);
}

export async function getCustomerSession(
  expectedTenantId?: string
): Promise<CustomerSession | null> {
  const cookieStore = await cookies();
  const cookieSession = decodeToken<CustomerSession>(cookieStore.get(CUSTOMER_COOKIE)?.value);
  if (!cookieSession || cookieSession.role !== "customer") {
    return null;
  }
  if (expectedTenantId && cookieSession.tenantId !== expectedTenantId) {
    return null;
  }
  return cookieSession;
}

export async function getTenantAdminSession(
  expectedTenantId?: string
): Promise<TenantAdminSession | null> {
  const cookieStore = await cookies();
  const cookieSession = decodeToken<TenantAdminSession>(cookieStore.get(ADMIN_COOKIE)?.value);

  if (cookieSession) {
    if (!expectedTenantId || cookieSession.tenantId === expectedTenantId) {
      return {
        ...cookieSession,
        permissions: normalizeAdminPermissions(cookieSession.role, cookieSession.permissions),
      };
    }
  }

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const metaTenantId = user.app_metadata?.tenant_id as string | undefined;
        let tenantId = metaTenantId;
        let role: AdminRole = "owner";
        let fullName = (user.user_metadata?.full_name as string) || user.email || "";
        let explicitPermissions: AdminPermission[] | undefined;

        const fullProfileRes = await supabase
          .from("profiles")
          .select("tenant_id, full_name, role, permissions, is_active")
          .eq("id", user.id)
          .maybeSingle();

        const profile = (fullProfileRes.error
          ? (
              await supabase
                .from("profiles")
                .select("tenant_id, full_name, role")
                .eq("id", user.id)
                .maybeSingle()
            ).data
          : fullProfileRes.data) as {
          tenant_id?: string;
          full_name?: string;
          role?: string;
          permissions?: unknown;
          is_active?: boolean;
        } | null;

        if (profile) {
          if (profile.is_active === false) {
            return null;
          }
          tenantId = tenantId || (profile.tenant_id as string | undefined);
          if (profile.role === "manager" || profile.role === "staff" || profile.role === "owner") {
            role = profile.role;
          }
          if (typeof profile.full_name === "string" && profile.full_name.trim()) {
            fullName = profile.full_name;
          }
          if (Array.isArray(profile.permissions)) {
            explicitPermissions = profile.permissions as AdminPermission[];
          }
        }

        if (tenantId && (!expectedTenantId || tenantId === expectedTenantId)) {
          return {
            userId: user.id,
            email: user.email || "",
            fullName,
            tenantId,
            tenantSlug: (user.app_metadata?.tenant_slug as string) || "",
            role,
            permissions: normalizeAdminPermissions(role, explicitPermissions),
            exp: Date.now() + 3600_000,
          };
        }
      }
    } catch {
      return null;
    }
  }

  return null;
}
