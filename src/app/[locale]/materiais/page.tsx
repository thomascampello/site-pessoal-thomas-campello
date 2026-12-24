import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Download, ExternalLink, FileText, Link2, StickyNote } from 'lucide-react';
import { RedeemClassCodeForm } from '@/components/RedeemClassCodeForm';
import { getCurrentUser } from '@/lib/auth';
import { getSiteDictionary } from '@/lib/data-repository';
import { isValidLocale } from '@/lib/i18n';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import type { CourseMaterialRecord, CourseRecord } from '@/lib/types';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  return { title: (await getSiteDictionary(locale)).sidebar.materials };
}

export default async function MateriaisPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const [dict, user] = await Promise.all([getSiteDictionary(locale), getCurrentUser()]);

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
        {user ? (
          <RedeemClassCodeForm />
        ) : (
          <Link href={`/${locale}/login`} className="btn-primary-link">
            {dict.sidebar.signIn} →
          </Link>
        )}
      </section>
    );
  }

  const supabase = await createServerSupabaseClient();
  let courses: CourseRecord[] = [];
  let materials: CourseMaterialRecord[] = [];

  if (supabase) {
    const { data: cData } = await supabase
      .from('courses')
      .select('*')
      .order('created_at', { ascending: false });
    courses = (cData ?? []) as CourseRecord[];

    const { data: mData, error: mErr } = await supabase
      .from('course_materials')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false });
    if (!mErr && mData) {
      materials = mData as CourseMaterialRecord[];
    }
  }

  return (
    <section className="page">
      <div className="eyebrow">ENSINO</div>
      <h1>
        Materiais de <em>aula.</em>
      </h1>
      <p className="intro">
        Bem-vindo, {user.name}. Aqui ficam suas turmas, avisos e materiais liberados por semestre.
      </p>

      <div className="records">
        {courses.length === 0 ? (
          <article>
            <small>SEM TURMAS</small>
            <h2>Nenhuma turma ativa disponível ainda.</h2>
            <p>
              Quando o professor cadastrar turmas e materiais no Painel Admin, eles aparecerão aqui.
            </p>
          </article>
        ) : (
          courses.map((c) => {
            const list = materials.filter((m) => m.course_id === c.id);
            return (
              <article key={c.id}>
                <small>
                  {c.code} · {c.term}
                </small>
                <h2>{c.title}</h2>
                {c.description && <p>{c.description}</p>}
                {c.announcements && (
                  <div className="course-announcement">
                    <strong>Avisos da turma:</strong> {c.announcements}
                  </div>
                )}

                {list.length === 0 ? (
                  <p style={{ fontSize: 13, color: '#7a8376' }}>
                    Nenhum arquivo ou aviso publicado nesta turma ainda.
                  </p>
                ) : (
                  <ul className="material-list">
                    {list.map((m) => (
                      <li key={m.id} className="material-item">
                        <div className="material-item-head">
                          {m.kind === 'file' ? (
                            <FileText size={14} aria-hidden="true" />
                          ) : m.kind === 'link' ? (
                            <Link2 size={14} aria-hidden="true" />
                          ) : (
                            <StickyNote size={14} aria-hidden="true" />
                          )}
                          <strong>{m.title}</strong>
                        </div>
                        {m.description && <p className="material-item-desc">{m.description}</p>}
                        {m.kind === 'file' && m.file_path && (
                          <a
                            href={`/api/materials/download?id=${encodeURIComponent(m.id)}`}
                            className="material-action-link"
                          >
                            <Download size={13} aria-hidden="true" />
                            <span>Baixar {m.file_name || 'arquivo'}</span>
                          </a>
                        )}
                        {m.kind === 'link' && m.external_url && (
                          <a
                            href={m.external_url}
                            target="_blank"
                            rel="noreferrer"
                            className="material-action-link"
                          >
                            <ExternalLink size={13} aria-hidden="true" />
                            <span>Abrir link</span>
                          </a>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
