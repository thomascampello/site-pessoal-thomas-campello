import { createServerSupabaseClient } from '@/lib/supabase/server';
import type { AuthUser, UserRole } from '@/lib/types';

export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return null;

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user) return null;

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('full_name, role, email')
      .eq('id', user.id)
      .maybeSingle();

    if (profileError) {
      console.error('[auth] failed to read profile:', profileError.code, profileError.message);
    }

    const role: UserRole =
      profile?.role === 'admin' ||
      profile?.role === 'collaborator' ||
      profile?.role === 'student'
        ? profile.role
        : 'visitor';

    return {
      id: user.id,
      email: profile?.email ?? user.email ?? '',
      name:
        profile?.full_name ||
        (user.user_metadata?.full_name as string | undefined) ||
        user.email?.split('@')[0] ||
        'User',
      role,
    };
  } catch {
    return null;
  }
}

export async function requireAdminApi() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { error: 'Supabase not configured', status: 503 as const, supabase: null, user: null };
  }
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) {
    return { error: 'Unauthorized', status: 401 as const, supabase: null, user: null };
  }
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();
  if (profileError) {
    console.error('[auth] failed to read profile:', profileError.code, profileError.message);
  }
  if (profile?.role !== 'admin') {
    return { error: 'Forbidden', status: 403 as const, supabase: null, user: null };
  }
  return { error: null, status: 200 as const, supabase, user };
}
