'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Dictionary } from '@/lib/i18n';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import type { Locale } from '@/lib/types';

interface AuthFormProps {
  locale: Locale;
  dict: Dictionary;
}

export function AuthForm({ locale, dict }: AuthFormProps) {
  const router = useRouter();
  const [tab, setTab] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [classCode, setClassCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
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
      if (tab === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          setIsError(true);
          setMessage(error.message);
          return;
        }
        router.push(`/${locale}`);
        router.refresh();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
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
      </form>
    </div>
  );
}
