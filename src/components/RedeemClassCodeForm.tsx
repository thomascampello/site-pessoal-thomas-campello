'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function RedeemClassCodeForm() {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim()) return;
    setLoading(true);
    setMessage('');
    setIsError(false);
    try {
      const res = await fetch('/api/auth/redeem-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code.trim() }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        course_code?: string;
        term?: string;
      };
      if (!res.ok || !data.ok) {
        setIsError(true);
        setMessage(
          data.error === 'invalid_or_expired_code'
            ? 'Código de turma inválido ou expirado.'
            : data.error || 'Não foi possível validar o código.'
        );
        return;
      }
      setCode('');
      setMessage(
        `Acesso liberado para ${data.course_code ?? 'turma'} (${data.term ?? ''})! Atualizando...`
      );
      router.refresh();
    } catch {
      setIsError(true);
      setMessage('Erro de conexão ao validar o código.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="login-form" onSubmit={handleSubmit} style={{ marginTop: 18 }}>
      <label>
        Possui um código de turma? Ative seu acesso de aluno:
        <input
          type="text"
          placeholder="Ex.: COE766-2026-3"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          required
        />
      </label>
      <button type="submit" disabled={loading}>
        {loading ? 'Validando...' : 'Validar código da turma'}
      </button>
      {message && (
        <p className={`login-message ${isError ? 'login-status' : 'login-ok'}`} aria-live="polite">
          {message}
        </p>
      )}
    </form>
  );
}
