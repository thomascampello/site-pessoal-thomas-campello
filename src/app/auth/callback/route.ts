import { createServerClient, type CookieOptions } from '@supabase/ssr';
import type { EmailOtpType } from '@supabase/supabase-js';
import { NextResponse, type NextRequest } from 'next/server';
import { isValidLocale } from '@/lib/i18n';
import { getSupabaseEnv } from '@/lib/supabase/server';

const VALID_OTP_TYPES = new Set<string>([
  'signup',
  'email',
  'recovery',
  'invite',
  'magiclink',
  'email_change',
]);

function sanitizeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\')) {
    return '/pt/login';
  }
  return raw;
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const { searchParams, origin } = url;
  const nextPath = sanitizeNextPath(searchParams.get('next'));
  const firstSegment = nextPath.split('/')[1] ?? '';
  const locale = isValidLocale(firstSegment) ? firstSegment : 'pt';

  if (searchParams.get('error') || searchParams.get('error_code')) {
    return NextResponse.redirect(new URL(`/${locale}/login?auth_status=link_invalid`, origin));
  }

  const { url: supabaseUrl, publishableKey } = getSupabaseEnv();
  if (!supabaseUrl || !publishableKey) {
    return NextResponse.redirect(new URL(`/${locale}/login?auth_status=config_error`, origin));
  }

  const pendingCookies: { name: string; value: string; options: CookieOptions }[] = [];
  const supabase = createServerClient(supabaseUrl, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach((cookie) => pendingCookies.push(cookie));
      },
    },
  });

  function redirectWithCookies(target: URL) {
    const res = NextResponse.redirect(target);
    pendingCookies.forEach(({ name, value, options }) => {
      res.cookies.set(name, value, options);
    });
    return res;
  }

  const code = searchParams.get('code');
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const target = new URL(nextPath, origin);
      target.searchParams.set('auth_status', 'confirmed');
      return redirectWithCookies(target);
    }
    const isPkceMissing = /code verifier|pkce/i.test(error.message);
    return NextResponse.redirect(
      new URL(
        `/${locale}/login?auth_status=${isPkceMissing ? 'confirmed_sign_in' : 'link_invalid'}`,
        origin
      )
    );
  }

  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type');
  if (tokenHash && type) {
    if (!VALID_OTP_TYPES.has(type)) {
      return NextResponse.redirect(new URL(`/${locale}/login?auth_status=link_invalid`, origin));
    }
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: type as EmailOtpType,
    });
    if (!error) {
      const target = new URL(nextPath, origin);
      target.searchParams.set('auth_status', 'confirmed');
      return redirectWithCookies(target);
    }
    return NextResponse.redirect(new URL(`/${locale}/login?auth_status=link_invalid`, origin));
  }

  return NextResponse.redirect(new URL(`/${locale}/login`, origin));
}
