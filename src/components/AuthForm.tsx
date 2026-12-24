'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Dictionary } from '@/lib/i18n';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import type { Locale } from '@/lib/types';

interface AuthFormProps {
  locale: Locale;
  dict: Dictionary;
  initialStatus?: string;
}

function getInitialFeedback(status: string | undefined, dict: Dictionary) {
  if (status === 'confirmed_sign_in') {
    return {
      message: dict.authExtra.emailConfirmedSignIn,
      isError: false,
      canResend: false,
    };
  }
  if (status === 'link_invalid') {
    return {
      message: dict.authExtra.linkInvalid,
      isError: true,
      canResend: true,
    };
  }
  if (status === 'config_error') {
    return {
      message: dict.authExtra.notConfigured,
      isError: true,
      canResend: false,
    };
  }
  return { message: '', isError: false, canResend: false };
}

export function AuthForm({ locale, dict, initialStatus }: AuthFormProps) {
  const router = useRouter();
  const initialFeedback = getInitialFeedback(initialStatus, dict);
  const [tab, setTab] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [classCode, setClassCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(initialFeedback.message);
  const [isError, setIsError] = useState(initialFeedback.isError);
  const [canResend, setCanResend] = useState(initialFeedback.canResend);

  function getEmailRedirectUrl() {
    return `${window.location.origin}/auth/callback?next=${encodeURIComponent(`/${locale}/login`)}`;
  }

  async function handleResendConfirmation() {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) return;
    setMessage('');
    setIsError(false);

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setIsError(true);
      setMessage(dict.authExtra.notConfigured);
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: trimmedEmail,
        options: {
          emailRedirectTo: getEmailRedirectUrl(),
        },
      });
      if (error) {
        setIsError(true);
        setMessage(error.message);
        return;
      }
      setMessage(dict.authExtra.resendSent);
    } catch {
      setIsError(true);
      setMessage(dict.authExtra.genericError);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');
    setIsError(false);
    setCanResend(false);

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setIsError(true);
      setMessage(dict.authExtra.notConfigured);
      return;
    }

    setLoading(true);
    try {
      if (tab === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          setIsError(true);
          setMessage(error.message);
          if (/email not confirmed/i.test(error.message)) {
            setCanResend(true);
          }
          return;
        }
        router.push(`/${locale}`);
        router.refresh();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: getEmailRedirectUrl(),
            data: { full_name: fullName.trim() },
          },
        });
        if (error) {
          setIsError(true);
          setMessage(error.message);
          return;
        }
        if (!data.session) {
          setMessage(dict.authExtra.confirmEmailNotice);
          setCanResend(true);
          return;
        }
        if (classCode.trim()) {
          const res = await fetch('/api/auth/redeem-code', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code: classCode.trim() }),
          });
          const payload = (await res.json()) as { ok?: boolean; error?: string };
          if (payload.ok) {
            setMessage(dict.authExtra.codeApplied);
          } else {
            setIsError(true);
            setMessage(`${dict.authExtra.codeFailed} ${payload.error ?? ''}`);
          }
        } else {
          setMessage(dict.authExtra.signUpSuccess);
        }
        router.refresh();
      }
    } catch {
      setIsError(true);
      setMessage(dict.authExtra.genericError);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="login-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'signin'}
          className={`filter-pill ${tab === 'signin' ? 'active' : ''}`}
          onClick={() => {
            setTab('signin');
            setMessage('');
            setIsError(false);
            setCanResend(false);
          }}
        >
          {dict.authExtra.tabSignIn}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'signup'}
          className={`filter-pill ${tab === 'signup' ? 'active' : ''}`}
          onClick={() => {
            setTab('signup');
            setMessage('');
            setIsError(false);
            setCanResend(false);
          }}
        >
          {dict.authExtra.tabSignUp}
        </button>
      </div>

      <form className="login-form" onSubmit={handleSubmit}>
        {tab === 'signup' && (
          <label>
            {dict.login.nameLabel}
            <input
              type="text"
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </label>
        )}

        <label>
          {dict.login.emailLabel}
          <input
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>

        <label>
          {dict.login.passwordLabel}
          <input
            type="password"
            autoComplete={tab === 'signin' ? 'current-password' : 'new-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={6}
            required
          />
        </label>

        {tab === 'signup' && (
          <label>
            {dict.authExtra.classCodeOptional}
            <input
              type="text"
              placeholder="COE766-2026-3"
              value={classCode}
              onChange={(e) => setClassCode(e.target.value)}
            />
          </label>
        )}

        <button type="submit" disabled={loading}>
          {loading
            ? dict.authExtra.loading
            : tab === 'signin'
              ? dict.authExtra.signInBtn
              : dict.authExtra.signUpBtn}
        </button>

        {message && (
          <p className={`login-message ${isError ? 'login-status' : 'login-ok'}`} aria-live="polite">
            {message}
          </p>
        )}

        {canResend && (
          <button
            type="button"
            className="btn-outline"
            style={{ justifySelf: 'start' }}
            disabled={loading || !email.trim()}
            onClick={handleResendConfirmation}
          >
            {dict.authExtra.resendBtn}
          </button>
        )}
      </form>
    </div>
  );
}
