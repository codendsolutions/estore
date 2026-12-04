import { NextResponse } from "next/server";
import {
  authorizeSuperadminRequest,
  clearSuperadminCookie,
  createSuperadminCookie,
  getSuperadminCredentials,
} from "@/lib/auth";
import {
  createSupabaseAuthVerifierClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";

export async function GET(request: Request) {
  const session = await authorizeSuperadminRequest(request);
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
  return NextResponse.json({ authenticated: true, session });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string; password?: string };
    const email = body.email?.trim().toLowerCase() || "";
    const password = body.password || "";

    const configured = getSuperadminCredentials();
    if (email === configured.email.toLowerCase() && password === configured.password) {
      await createSuperadminCookie(email);
      return NextResponse.json({ ok: true, email });
    }

    if (isSupabaseServerConfigured()) {
      const supabase = createSupabaseAuthVerifierClient();
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (!error && data.user && data.user.app_metadata?.role === "superadmin") {
        await createSuperadminCookie(data.user.email || email);
        return NextResponse.json({ ok: true, email: data.user.email || email });
      }
    }

    return NextResponse.json({ error: "Invalid Super Admin email or password." }, { status: 401 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Authentication failed." },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  await clearSuperadminCookie();
  return NextResponse.json({ ok: true });
}
