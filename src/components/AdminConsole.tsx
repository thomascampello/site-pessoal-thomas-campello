'use client';

import { useState } from 'react';
import { Database, Plus, Search, Trash2, Upload } from 'lucide-react';
import type {
  CourseRecord,
  LocalizedText,
  ProductivityMetrics,
  ProfileRecord,
  Publication,
  UserRole,
} from '@/lib/types';

interface AdminConsoleProps {
  initialProfile: {
    email: string;
    currentCourseCode: string;
    researchGateUrl: string;
    roleLine: LocalizedText;
    homeBio: LocalizedText[];
    profileIntro: LocalizedText;
    profileBody: LocalizedText;
    productivityMetrics: ProductivityMetrics;
  };
  initialPublications: Publication[];
  initialUsers: ProfileRecord[];
  initialCourses: CourseRecord[];
}

type TabId = 'profile' | 'publications' | 'career' | 'users';

function makeLocalized(pt: string, en: string): LocalizedText {
  return { pt, en: en || pt, zh: en || pt, hi: en || pt, es: pt, ar: en || pt, fr: en || pt };
}

export function AdminConsole({
  initialProfile,
  initialPublications,
  initialUsers,
  initialCourses,
}: AdminConsoleProps) {
  const [tab, setTab] = useState<TabId>('profile');
  const [status, setStatus] = useState<string>('');
  const [isErr, setIsErr] = useState(false);

  // Settings state
  const [email, setEmail] = useState(initialProfile.email);
  const [courseCode, setCourseCode] = useState(initialProfile.currentCourseCode);
  const [rgUrl, setRgUrl] = useState(initialProfile.researchGateUrl);
  const [rolePt, setRolePt] = useState(initialProfile.roleLine.pt);
  const [roleEn, setRoleEn] = useState(initialProfile.roleLine.en);
  const [introPt, setIntroPt] = useState(initialProfile.profileIntro.pt);
  const [introEn, setIntroEn] = useState(initialProfile.profileIntro.en);
  const [metrics, setMetrics] = useState<ProductivityMetrics>(initialProfile.productivityMetrics);

  // Publications state
  const [pubs, setPubs] = useState<Publication[]>(initialPublications);
  const [doiInput, setDoiInput] = useState('');
  const [pubForm, setPubForm] = useState({
    id: '',
    cite_key: '',
    type: 'journal' as 'journal' | 'conference',
    scope: 'international' as 'national' | 'international',
    year: new Date().getFullYear(),
    title: '',
    authorsText: 'Thomas M. Campello',
    venue: '',
    volume: '',
    issue: '',
    pages: '',
    doi: '',
    url: '',
    open_access_url: '',
    research_gate_url: initialProfile.researchGateUrl,
    code_url: '',
    preview_image_url: '',
    tagsText: 'emt, fdne',
    summaryPt: '',
    summaryEn: '',
  });

  // Career item form
  const [careerForm, setCareerForm] = useState({
    id: '',
    section: 'experience' as 'education' | 'experience' | 'leadership' | 'award',
    period: '2026',
    titlePt: '',
    titleEn: '',
    institutionPt: '',
    institutionEn: '',
    descriptionPt: '',
    descriptionEn: '',
    url: '',
    sort_order: 1,
  });

  // Users & Courses state
  const [users, setUsers] = useState<ProfileRecord[]>(initialUsers);
  const [courses, setCourses] = useState<CourseRecord[]>(initialCourses);
  const [newCourse, setNewCourse] = useState({
    code: 'COE766',
    term: '2026.3',
    title: 'Modelos de Componentes de Redes Elétricas',
    join_code: 'COE766-2026-3',
  });

  function notify(msg: string, error = false) {
    setIsErr(error);
    setStatus(msg);
  }

  async function handleSeed() {
    notify('Importando dados iniciais verificados...');
    const res = await fetch('/api/admin/seed', { method: 'POST' });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || 'Falha ao importar dados. Execute supabase/schema.sql primeiro.', true);
      return;
    }
    notify(
      `Importação concluída: ${data.imported.publications} publicações e ${data.imported.careerItems} itens de currículo gravados no Supabase.`
    );
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    const payload = {
      ...initialProfile,
      email,
      currentCourseCode: courseCode,
      researchGateUrl: rgUrl,
      roleLine: makeLocalized(rolePt, roleEn),
      profileIntro: makeLocalized(introPt, introEn),
      productivityMetrics: metrics,
    };
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) notify(data.error || 'Erro ao salvar perfil.', true);
    else notify('Perfil e métricas salvos com sucesso! As páginas públicas já foram revalidadas.');
  }

  async function handleDoiLookup() {
    if (!doiInput.trim()) return;
    notify('Buscando metadados na API Crossref...');
    const res = await fetch(`/api/admin/doi-lookup?doi=${encodeURIComponent(doiInput.trim())}`);
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || 'DOI não encontrado.', true);
      return;
    }
    const authorsStr = (data.authors ?? [])
      .map((a: { first: string; last: string }) => `${a.first} ${a.last}`.trim())
      .join(', ');
    setPubForm((prev) => ({
      ...prev,
      id: prev.id || `doi-${String(data.doi).replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`,
      cite_key: prev.cite_key || `campello${data.year}`,
      type: data.type === 'conference' ? 'conference' : 'journal',
      year: Number(data.year) || prev.year,
      title: data.title || prev.title,
      authorsText: authorsStr || prev.authorsText,
      venue: data.venue || prev.venue,
      volume: data.volume || '',
      issue: data.issue || '',
      pages: data.pages || '',
      doi: data.doi || prev.doi,
      url: data.url || prev.url,
    }));
    notify('Campos preenchidos automaticamente via Crossref! Revise e clique em Salvar publicação.');
  }

  async function handleUploadPreview(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    fd.append('pubId', pubForm.id || pubForm.cite_key || 'paper');
    notify('Enviando imagem da 1ª página...');
    const res = await fetch('/api/admin/upload-preview', { method: 'POST', body: fd });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || 'Erro no upload da prévia.', true);
      return;
    }
    setPubForm((prev) => ({ ...prev, preview_image_url: data.url }));
    notify('Imagem da 1ª página enviada! Clique em Salvar publicação para vincular.');
  }

  async function handleSavePublication(e: React.FormEvent) {
    e.preventDefault();
    const id = (pubForm.id || pubForm.cite_key || `pub-${Date.now()}`)
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-');
    const authors = pubForm.authorsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((full) => {
        const parts = full.split(/\s+/);
        const last = parts.pop() || full;
        return { first: parts.join(' ') || '', last };
      });
    const tags = pubForm.tagsText
      .split(',')
      .map((s) => s.trim())
      .filter((t) => ['emt', 'fdne', 'scicomp', 'pq', 'hvdc'].includes(t));

    const payload = {
      id,
      cite_key: pubForm.cite_key || id,
      type: pubForm.type,
      scope: pubForm.scope,
      year: Number(pubForm.year),
      title: pubForm.title,
      authors,
      venue: pubForm.venue,
      volume: pubForm.volume || null,
      issue: pubForm.issue || null,
      pages: pubForm.pages || null,
      doi: pubForm.doi || null,
      url: pubForm.url || (pubForm.doi ? `https://doi.org/${pubForm.doi}` : '#'),
      open_access_url: pubForm.open_access_url || null,
      research_gate_url: pubForm.research_gate_url || null,
      code_url: pubForm.code_url || null,
      preview_image_url: pubForm.preview_image_url || null,
      tags,
      summary: makeLocalized(pubForm.summaryPt, pubForm.summaryEn),
    };

    const res = await fetch('/api/admin/publications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || 'Erro ao salvar publicação.', true);
      return;
    }
    notify(`Publicação "${payload.title}" salva com sucesso!`);
    setPubs((prev) => [
      {
        id,
        citeKey: payload.cite_key,
        type: payload.type,
        scope: payload.scope,
        year: payload.year,
        title: payload.title,
        authors: payload.authors,
        venue: payload.venue,
        volume: payload.volume ?? undefined,
        issue: payload.issue ?? undefined,
        pages: payload.pages ?? undefined,
        doi: payload.doi ?? undefined,
        url: payload.url,
        openAccessUrl: payload.open_access_url ?? undefined,
        researchGateUrl: payload.research_gate_url ?? undefined,
        codeUrl: payload.code_url ?? undefined,
        previewImageUrl: payload.preview_image_url ?? undefined,
        tags: payload.tags as Publication['tags'],
        summary: payload.summary,
      },
      ...prev.filter((p) => p.id !== id),
    ]);
  }

  async function handleDeletePub(id: string) {
    const res = await fetch(`/api/admin/publications?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      notify('Falha ao excluir publicação.', true);
      return;
    }
    setPubs((prev) => prev.filter((p) => p.id !== id));
    notify('Publicação removida.');
  }

  async function handleSaveCareer(e: React.FormEvent) {
    e.preventDefault();
    const id = (careerForm.id || `${careerForm.section}-${Date.now()}`)
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-');
    const payload = {
      id,
      section: careerForm.section,
      period: careerForm.period,
      badge: makeLocalized(careerForm.period, careerForm.period),
      title: makeLocalized(careerForm.titlePt, careerForm.titleEn),
      institution: makeLocalized(careerForm.institutionPt, careerForm.institutionEn),
      description: makeLocalized(careerForm.descriptionPt, careerForm.descriptionEn),
      url: careerForm.url || null,
      sort_order: Number(careerForm.sort_order) || 1,
    };
    const res = await fetch('/api/admin/career', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) notify(data.error || 'Erro ao salvar item de currículo.', true);
    else notify('Item de currículo salvo com sucesso!');
  }

  async function handleRoleChange(userId: string, role: UserRole) {
    const res = await fetch('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: userId, role }),
    });
    if (!res.ok) {
      notify('Não foi possível alterar o perfil.', true);
      return;
    }
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role } : u)));
    notify('Perfil de usuário atualizado.');
  }

  async function handleCreateCourse(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/admin/courses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newCourse),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || 'Erro ao criar turma.', true);
      return;
    }
    const listRes = await fetch('/api/admin/courses');
    const listJson = await listRes.json();
    setCourses(listJson.courses ?? []);
    notify('Turma e código de acesso criados!');
  }

  async function handleToggleCourse(id: string, active: boolean) {
    const res = await fetch('/api/admin/courses', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, active: !active }),
    });
    if (!res.ok) return notify('Erro ao atualizar turma.', true);
    setCourses((prev) => prev.map((c) => (c.id === id ? { ...c, active: !active } : c)));
    notify(!active ? 'Código reativado.' : 'Código desativado.');
  }

  return (
    <div className="admin-console">
      <div className="admin-top-bar">
        <div className="login-tabs" style={{ marginTop: 0 }}>
          {(
            [
              ['profile', 'Perfil & Métricas'],
              ['publications', 'Publicações'],
              ['career', 'Currículo'],
              ['users', 'Usuários & Turmas'],
            ] as [TabId, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`filter-pill ${tab === id ? 'active' : ''}`}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </div>

        <button type="button" className="btn-outline" onClick={handleSeed}>
          <Database size={14} aria-hidden="true" />
          <span>Importar dados iniciais</span>
        </button>
      </div>

      {status && (
        <div className={`admin-status ${isErr ? 'err' : 'ok'}`} role="status">
          {status}
        </div>
      )}

      {tab === 'profile' && (
        <form className="admin-form" onSubmit={handleSaveSettings}>
          <div className="admin-grid-2">
            <label>
              E-mail público
              <input value={email} onChange={(e) => setEmail(e.target.value)} required />
            </label>
            <label>
              Disciplina atual
              <input value={courseCode} onChange={(e) => setCourseCode(e.target.value)} required />
            </label>
            <label>
              Perfil ResearchGate
              <input value={rgUrl} onChange={(e) => setRgUrl(e.target.value)} />
            </label>
            <label>
              Data dos índices
              <input
                value={metrics.updatedLabel}
                onChange={(e) => setMetrics({ ...metrics, updatedLabel: e.target.value })}
              />
            </label>
            <label>
              Cargo (PT)
              <input value={rolePt} onChange={(e) => setRolePt(e.target.value)} />
            </label>
            <label>
              Cargo (EN)
              <input value={roleEn} onChange={(e) => setRoleEn(e.target.value)} />
            </label>
          </div>
          <label>
            Introdução do Perfil (PT)
            <textarea rows={2} value={introPt} onChange={(e) => setIntroPt(e.target.value)} />
          </label>
          <label>
            Introdução do Perfil (EN)
            <textarea rows={2} value={introEn} onChange={(e) => setIntroEn(e.target.value)} />
          </label>

          <h3>Índices de produtividade</h3>
          <div className="admin-grid-3">
            <label>
              Citações (Scholar)
              <input
                type="number"
                value={metrics.scholarCitations}
                onChange={(e) =>
                  setMetrics({ ...metrics, scholarCitations: Number(e.target.value) || 0 })
                }
              />
            </label>
            <label>
              Citações desde 2021
              <input
                type="number"
                value={metrics.scholarSince2021}
                onChange={(e) =>
                  setMetrics({ ...metrics, scholarSince2021: Number(e.target.value) || 0 })
                }
              />
            </label>
            <label>
              Índice h
              <input
                type="number"
                value={metrics.hIndex}
                onChange={(e) => setMetrics({ ...metrics, hIndex: Number(e.target.value) || 0 })}
              />
            </label>
            <label>
              Índice i10
              <input
                type="number"
                value={metrics.i10Index}
                onChange={(e) => setMetrics({ ...metrics, i10Index: Number(e.target.value) || 0 })}
              />
            </label>
            <label>
              Obras (OpenAlex)
              <input
                type="number"
                value={metrics.openAlexWorks}
                onChange={(e) =>
                  setMetrics({ ...metrics, openAlexWorks: Number(e.target.value) || 0 })
                }
              />
            </label>
            <label>
              Citações (OpenAlex)
              <input
                type="number"
                value={metrics.openAlexCitations}
                onChange={(e) =>
                  setMetrics({ ...metrics, openAlexCitations: Number(e.target.value) || 0 })
                }
              />
            </label>
          </div>
          <button type="submit" className="btn-primary-link">
            Salvar perfil e métricas
          </button>
        </form>
      )}

      {tab === 'publications' && (
        <div className="admin-section">
          <div className="admin-doi-bar">
            <input
              type="text"
              placeholder="Cole um DOI (ex.: 10.1109/TLA.2025.11119492) para autopreencher..."
              value={doiInput}
              onChange={(e) => setDoiInput(e.target.value)}
            />
            <button type="button" className="btn-outline" onClick={handleDoiLookup}>
              <Search size={14} aria-hidden="true" />
              <span>Buscar DOI</span>
            </button>
          </div>

          <form className="admin-form" onSubmit={handleSavePublication}>
            <div className="admin-grid-3">
              <label>
                ID único
                <input
                  value={pubForm.id}
                  onChange={(e) => setPubForm({ ...pubForm, id: e.target.value })}
                  placeholder="ieee-2026-exemplo"
                />
              </label>
              <label>
                Tipo
                <select
                  value={pubForm.type}
                  onChange={(e) =>
                    setPubForm({ ...pubForm, type: e.target.value as 'journal' | 'conference' })
                  }
                >
                  <option value="journal">Periódico</option>
                  <option value="conference">Congresso</option>
                </select>
              </label>
              <label>
                Escopo
                <select
                  value={pubForm.scope}
                  onChange={(e) =>
                    setPubForm({
                      ...pubForm,
                      scope: e.target.value as 'national' | 'international',
                    })
                  }
                >
                  <option value="international">Internacional</option>
                  <option value="national">Nacional</option>
                </select>
              </label>
              <label>
                Ano
                <input
                  type="number"
                  value={pubForm.year}
                  onChange={(e) => setPubForm({ ...pubForm, year: Number(e.target.value) })}
                  required
                />
              </label>
              <label>
                Chave BibTeX
                <input
                  value={pubForm.cite_key}
                  onChange={(e) => setPubForm({ ...pubForm, cite_key: e.target.value })}
                  placeholder="campello2026"
                />
              </label>
              <label>
                Tags (emt, fdne, scicomp, pq, hvdc)
                <input
                  value={pubForm.tagsText}
                  onChange={(e) => setPubForm({ ...pubForm, tagsText: e.target.value })}
                />
              </label>
            </div>

            <label>
              Título
              <input
                value={pubForm.title}
                onChange={(e) => setPubForm({ ...pubForm, title: e.target.value })}
                required
              />
            </label>
            <label>
              Autores (separados por vírgula)
              <input
                value={pubForm.authorsText}
                onChange={(e) => setPubForm({ ...pubForm, authorsText: e.target.value })}
                required
              />
            </label>
            <div className="admin-grid-3">
              <label>
                Revista / Congresso
                <input
                  value={pubForm.venue}
                  onChange={(e) => setPubForm({ ...pubForm, venue: e.target.value })}
                  required
                />
              </label>
              <label>
                Volume / Nº
                <input
                  value={pubForm.volume}
                  onChange={(e) => setPubForm({ ...pubForm, volume: e.target.value })}
                />
              </label>
              <label>
                Páginas
                <input
                  value={pubForm.pages}
                  onChange={(e) => setPubForm({ ...pubForm, pages: e.target.value })}
                />
              </label>
            </div>
            <div className="admin-grid-2">
              <label>
                DOI
                <input
                  value={pubForm.doi}
                  onChange={(e) => setPubForm({ ...pubForm, doi: e.target.value })}
                />
              </label>
              <label>
                Link oficial / Download
                <input
                  value={pubForm.url}
                  onChange={(e) => setPubForm({ ...pubForm, url: e.target.value })}
                />
              </label>
              <label>
                Link ResearchGate
                <input
                  value={pubForm.research_gate_url}
                  onChange={(e) => setPubForm({ ...pubForm, research_gate_url: e.target.value })}
                />
              </label>
              <label>
                Código GitHub (opcional)
                <input
                  value={pubForm.code_url}
                  onChange={(e) => setPubForm({ ...pubForm, code_url: e.target.value })}
                />
              </label>
            </div>
            <label>
              Resumo editorial (PT)
              <textarea
                rows={2}
                value={pubForm.summaryPt}
                onChange={(e) => setPubForm({ ...pubForm, summaryPt: e.target.value })}
              />
            </label>
            <label>
              Resumo editorial (EN)
              <textarea
                rows={2}
                value={pubForm.summaryEn}
                onChange={(e) => setPubForm({ ...pubForm, summaryEn: e.target.value })}
              />
            </label>

            <div className="admin-upload-row">
              <label className="btn-outline" style={{ cursor: 'pointer' }}>
                <Upload size={14} aria-hidden="true" />
                <span>Enviar imagem da 1ª página (PNG/JPG/WEBP)</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleUploadPreview}
                  hidden
                />
              </label>
              {pubForm.preview_image_url && (
                <small style={{ color: '#6e8618' }}>Prévia anexada: pronto para salvar</small>
              )}
            </div>

            <button type="submit" className="btn-primary-link">
              <Plus size={14} aria-hidden="true" />
              <span>Salvar publicação</span>
            </button>
          </form>

          <div className="records" style={{ marginTop: 28 }}>
            {pubs.map((p) => (
              <article key={p.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                <div>
                  <small>
                    {p.year} · {p.type} · {p.scope ?? '-'}
                  </small>
                  <h2 style={{ fontSize: 15 }}>{p.title}</h2>
                </div>
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => handleDeletePub(p.id)}
                  title="Remover publicação"
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </article>
            ))}
          </div>
        </div>
      )}

      {tab === 'career' && (
        <form className="admin-form" onSubmit={handleSaveCareer}>
          <div className="admin-grid-3">
            <label>
              Seção
              <select
                value={careerForm.section}
                onChange={(e) =>
                  setCareerForm({
                    ...careerForm,
                    section: e.target.value as 'education' | 'experience' | 'leadership' | 'award',
                  })
                }
              >
                <option value="education">Formação</option>
                <option value="experience">Experiência</option>
                <option value="leadership">Liderança</option>
                <option value="award">Prêmio</option>
              </select>
            </label>
            <label>
              Período / Ano
              <input
                value={careerForm.period}
                onChange={(e) => setCareerForm({ ...careerForm, period: e.target.value })}
                required
              />
            </label>
            <label>
              Ordem
              <input
                type="number"
                value={careerForm.sort_order}
                onChange={(e) =>
                  setCareerForm({ ...careerForm, sort_order: Number(e.target.value) || 1 })
                }
              />
            </label>
          </div>
          <div className="admin-grid-2">
            <label>
              Título (PT)
              <input
                value={careerForm.titlePt}
                onChange={(e) => setCareerForm({ ...careerForm, titlePt: e.target.value })}
                required
              />
            </label>
            <label>
              Título (EN)
              <input
                value={careerForm.titleEn}
                onChange={(e) => setCareerForm({ ...careerForm, titleEn: e.target.value })}
              />
            </label>
            <label>
              Instituição (PT)
              <input
                value={careerForm.institutionPt}
                onChange={(e) => setCareerForm({ ...careerForm, institutionPt: e.target.value })}
                required
              />
            </label>
            <label>
              Instituição (EN)
              <input
                value={careerForm.institutionEn}
                onChange={(e) => setCareerForm({ ...careerForm, institutionEn: e.target.value })}
              />
            </label>
          </div>
          <label>
            Descrição (PT)
            <textarea
              rows={2}
              value={careerForm.descriptionPt}
              onChange={(e) => setCareerForm({ ...careerForm, descriptionPt: e.target.value })}
              required
            />
          </label>
          <label>
            Descrição (EN)
            <textarea
              rows={2}
              value={careerForm.descriptionEn}
              onChange={(e) => setCareerForm({ ...careerForm, descriptionEn: e.target.value })}
            />
          </label>
          <label>
            Link de referência (opcional)
            <input
              value={careerForm.url}
              onChange={(e) => setCareerForm({ ...careerForm, url: e.target.value })}
            />
          </label>
          <button type="submit" className="btn-primary-link">
            <Plus size={14} aria-hidden="true" />
            <span>Salvar item no currículo</span>
          </button>
        </form>
      )}

      {tab === 'users' && (
        <div className="admin-section">
          <h3>Criar código de turma para alunos</h3>
          <form className="admin-form" onSubmit={handleCreateCourse}>
            <div className="admin-grid-2">
              <label>
                Disciplina (ex.: COE766)
                <input
                  value={newCourse.code}
                  onChange={(e) => setNewCourse({ ...newCourse, code: e.target.value })}
                  required
                />
              </label>
              <label>
                Semestre (ex.: 2026.3)
                <input
                  value={newCourse.term}
                  onChange={(e) => setNewCourse({ ...newCourse, term: e.target.value })}
                  required
                />
              </label>
              <label>
                Nome da disciplina
                <input
                  value={newCourse.title}
                  onChange={(e) => setNewCourse({ ...newCourse, title: e.target.value })}
                  required
                />
              </label>
              <label>
                Código de acesso
                <input
                  value={newCourse.join_code}
                  onChange={(e) => setNewCourse({ ...newCourse, join_code: e.target.value })}
                  required
                />
              </label>
            </div>
            <button type="submit" className="btn-primary-link">
              Criar turma
            </button>
          </form>

          <div className="records" style={{ marginTop: 22 }}>
            {courses.length === 0 ? (
              <p>Nenhuma turma cadastrada ainda.</p>
            ) : (
              courses.map((c) => (
                <article
                  key={c.id}
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}
                >
                  <div>
                    <small>
                      {c.code} · {c.term} · {c.active ? 'Ativo' : 'Desativado'}
                    </small>
                    <h2 style={{ fontSize: 15 }}>
                      {c.title} · Código: <code>{c.join_code}</code>
                    </h2>
                  </div>
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={() => handleToggleCourse(c.id, c.active)}
                  >
                    {c.active ? 'Desativar' : 'Reativar'}
                  </button>
                </article>
              ))
            )}
          </div>

          <h3 style={{ marginTop: 36 }}>Perfis cadastrados</h3>
          <div className="records">
            {users.length === 0 ? (
              <p>Nenhum usuário encontrado.</p>
            ) : (
              users.map((u) => (
                <article
                  key={u.id}
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}
                >
                  <div>
                    <small>{u.email}</small>
                    <h2 style={{ fontSize: 15 }}>{u.full_name || u.email}</h2>
                  </div>
                  <select
                    className="filter-select"
                    value={u.role}
                    onChange={(e) => handleRoleChange(u.id, e.target.value as UserRole)}
                  >
                    <option value="visitor">Visitante</option>
                    <option value="student">Aluno</option>
                    <option value="collaborator">Colaborador</option>
                    <option value="admin">Admin</option>
                  </select>
                </article>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
