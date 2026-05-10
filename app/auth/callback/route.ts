import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");
  const next = url.searchParams.get("next") ?? "/";
  const errorParam = url.searchParams.get("error_description");

  const supabase = await createClient();

  if (errorParam) {
    return NextResponse.redirect(
      `${url.origin}/sign-in?error=${encodeURIComponent(errorParam)}`,
    );
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      return NextResponse.redirect(
        `${url.origin}/sign-in?error=${encodeURIComponent(error.message)}`,
      );
    }
    return NextResponse.redirect(`${url.origin}${next}`);
  }

  // Email link confirmation path (older flow / signup confirm)
  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: type as "magiclink" | "signup" | "recovery" | "email_change",
    });
    if (error) {
      return NextResponse.redirect(
        `${url.origin}/sign-in?error=${encodeURIComponent(error.message)}`,
      );
    }
    return NextResponse.redirect(`${url.origin}${next}`);
  }

  return NextResponse.redirect(
    `${url.origin}/sign-in?error=auth_callback_missing_params`,
  );
}
