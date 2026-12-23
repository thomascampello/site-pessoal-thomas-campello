import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { getDictionary, isValidLocale } from '@/lib/i18n';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  return { title: getDictionary(locale).sidebar.materials };
}

export default async function MateriaisPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const [dict, user] = await Promise.all([getDictionary(locale), getCurrentUser()]);

  if (!user || (user.role !== 'student' && user.role !== 'admin')) {
    return (
      <section className="page">
        <div className="eyebrow">ÁREA RESTRITA</div>
        <h1>
          Acesso <em>restrito.</em>
        </h1>
        <p className="intro">
          Esta página é exclusiva para alunos matriculados por código de turma e administradores.
        </p>
        <Link href={`/${locale}/login`} className="btn-primary-link">
          {dict.sidebar.signIn} →
        </Link>
      </section>
    );
  }

  const supabase = await createServerSupabaseClient();
  const { data: courses } = supabase
    ? await supabase.from('courses').select('id, code, term, title').order('created_at', { ascending: false })
    : { data: [] };

  return (
    <section className="page">
      <div className="eyebrow">ENSINO</div>
      <h1>
        Materiais de <em>aula.</em>
      </h1>
      <p className="intro">
        Bem-vindo, {user.name}. Aqui ficam suas turmas e os materiais liberados por semestre.
      </p>

      <div className="records">
        {!courses || courses.length === 0 ? (
          <article>
            <small>SEM TURMAS</small>
            <h2>Nenhuma turma ativa disponível ainda.</h2>
            <p>
              Quando o professor cadastrar turmas e materiais no Painel Admin, eles aparecerão aqui.
            </p>
          </article>
        ) : (
          courses.map((c) => (
            <article key={c.id}>
              <small>
                {c.code} · {c.term}
              </small>
              <h2>{c.title}</h2>
              <p>Arquivos da disciplina podem ser anexados pelo professor nas próximas atualizações.</p>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
