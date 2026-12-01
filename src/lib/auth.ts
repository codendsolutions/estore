import crypto from "crypto";
import { cookies } from "next/headers";
import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";

const SUPERADMIN_COOKIE = "saas_superadmin_session";
const ADMIN_COOKIE = "saas_admin_session";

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
  tenantId: string;
  tenantSlug: string;
  role: "owner" | "manager" | "staff";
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

export async function createTenantAdminCookie(session: Omit<TenantAdminSession, "exp">): Promise<void> {
  const cookieStore = await cookies();
  const token = encodeToken({
    ...session,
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

export async function getTenantAdminSession(
  expectedTenantId?: string
): Promise<TenantAdminSession | null> {
  const cookieStore = await cookies();
  const cookieSession = decodeToken<TenantAdminSession>(cookieStore.get(ADMIN_COOKIE)?.value);

  if (cookieSession) {
    if (!expectedTenantId || cookieSession.tenantId === expectedTenantId) {
      return cookieSession;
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
        let role: TenantAdminSession["role"] = "owner";

        if (!tenantId) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("tenant_id, role")
            .eq("id", user.id)
            .maybeSingle();
          tenantId = profile?.tenant_id;
          if (profile?.role === "manager" || profile?.role === "staff") {
            role = profile.role;
          }
        }

        if (tenantId && (!expectedTenantId || tenantId === expectedTenantId)) {
          return {
            userId: user.id,
            email: user.email || "",
            tenantId,
            tenantSlug: (user.app_metadata?.tenant_slug as string) || "",
            role,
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
