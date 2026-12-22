'use client';

import { useState } from 'react';
import type { Dictionary } from '@/lib/i18n';

interface LoginPreviewFormProps {
  dict: Dictionary;
}

export function LoginPreviewForm({ dict }: LoginPreviewFormProps) {
  const [tab, setTab] = useState<'account' | 'student'>('account');
  const [statusMessage, setStatusMessage] = useState<string>(dict.login.statusIdle);
  const [submitted, setSubmitted] = useState(false);

  function handleTabChange(nextTab: 'account' | 'student') {
    setTab(nextTab);
    setSubmitted(false);
    setStatusMessage(dict.login.statusIdle);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    setStatusMessage(
      tab === 'account'
        ? dict.login.statusSubmittedAccount
        : dict.login.statusSubmittedStudent
    );
  }

  return (
    <div>
      <div className="login-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'account'}
          className={`filter-pill ${tab === 'account' ? 'active' : ''}`}
          onClick={() => handleTabChange('account')}
        >
          {dict.login.tabAccount}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'student'}
          className={`filter-pill ${tab === 'student' ? 'active' : ''}`}
          onClick={() => handleTabChange('student')}
        >
          {dict.login.tabStudent}
        </button>
      </div>

      <form className="login-form" onSubmit={handleSubmit}>
        {tab === 'student' && (
          <label>
            {dict.login.nameLabel}
            <input type="text" autoComplete="name" required />
          </label>
        )}

        <label>
          {dict.login.emailLabel}
          <input type="email" autoComplete="username" required />
        </label>

        {tab === 'account' ? (
          <label>
            {dict.login.passwordLabel}
            <input type="password" autoComplete="current-password" required />
          </label>
        ) : (
          <label>
            {dict.login.classCodeLabel}
            <input type="text" placeholder="COE766-2026-3" required />
          </label>
        )}

        <button type="submit">
          {tab === 'account' ? dict.login.submitSignIn : dict.login.submitStudent}
        </button>

        <p className={`login-message ${submitted ? 'login-status' : ''}`} aria-live="polite">
          {statusMessage}
        </p>
      </form>
    </div>
  );
}
