'use client';

import { useState } from 'react';
import { ExternalLink, Pencil, Plus, Trash2, X } from 'lucide-react';
import { makeLocalized, type NotifyFn } from '@/components/admin/helpers';
import type { GitHubRepoItem, InitiativeProject } from '@/lib/types';

interface ProjectsTabProps {
  initialInitiatives: InitiativeProject[];
  githubRepos: GitHubRepoItem[];
  githubUsername: string;
  notify: NotifyFn;
}

function emptyForm() {
  return {
    id: '',
    period: '2026',
    titlePt: '',
    titleEn: '',
    orgPt: '',
    orgEn: '',
    descPt: '',
    descEn: '',
    tagsText: 'hvdc',
    url: '',
  };
}

export function ProjectsTab({
  initialInitiatives,
  githubRepos,
  githubUsername,
  notify,
}: ProjectsTabProps) {
  const [initiatives, setInitiatives] = useState<InitiativeProject[]>(initialInitiatives);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  async function persist(next: InitiativeProject[], msg: string) {
    const res = await fetch('/api/admin/projects', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ initiatives: next }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || 'Erro ao salvar projetos.', true);
      return false;
    }
    setInitiatives(next);
    notify(msg);
    return true;
  }

  function startEdit(item: InitiativeProject) {
    setEditingId(item.id);
    setForm({
      id: item.id,
      period: item.period,
      titlePt: item.title.pt,
      titleEn: item.title.en,
      orgPt: item.organization.pt,
      orgEn: item.organization.en,
      descPt: item.description.pt,
      descEn: item.description.en,
      tagsText: item.tags.join(', '),
      url: item.url ?? '',
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm());
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const id = (editingId || form.id || `proj-${Date.now()}`)
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-');
    const existing = editingId ? initiatives.find((i) => i.id === editingId) : undefined;
    const item: InitiativeProject = {
      id,
      period: form.period.trim(),
      title: makeLocalized(form.titlePt, form.titleEn, existing?.title),
      organization: makeLocalized(form.orgPt, form.orgEn, existing?.organization),
      description: makeLocalized(form.descPt, form.descEn, existing?.description),
      tags: form.tagsText
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean),
      url: form.url.trim() || undefined,
    };
    const next = editingId
      ? initiatives.map((i) => (i.id === editingId ? item : i))
      : [item, ...initiatives];
    const ok = await persist(
      next,
      editingId ? 'Projeto atualizado!' : 'Projeto adicionado!'
    );
    if (ok) cancelEdit();
  }

  async function handleDelete(item: InitiativeProject) {
    if (!window.confirm(`Remover "${item.title.pt}"?`)) return;
    const next = initiatives.filter((i) => i.id !== item.id);
    const ok = await persist(next, 'Projeto removido.');
    if (ok && editingId === item.id) cancelEdit();
  }

  return (
    <div className="admin-section">
      <div className="admin-form" style={{ marginBottom: 20 }}>
        <h3 style={{ margin: 0 }}>Repositórios sincronizados do GitHub ({githubUsername})</h3>
        <p style={{ margin: 0, fontSize: 12.5 }}>
          Os repositórios vêm automaticamente da API pública do GitHub. Para trocar a conta, edite
          o campo <strong>Usuário do GitHub</strong> na aba <strong>Perfil &amp; Bio</strong>.
        </p>
        <div className="repo-grid" style={{ marginTop: 8 }}>
          {githubRepos.map((repo) => (
            <article key={repo.name} className="repo-card" style={{ padding: 14 }}>
              <h3 style={{ fontSize: 14 }}>
                <a href={repo.url} target="_blank" rel="noreferrer">
                  {repo.name} <ExternalLink size={11} aria-hidden="true" />
                </a>
              </h3>
              <p style={{ fontSize: 12 }}>{repo.localizedDescription.pt}</p>
            </article>
          ))}
        </div>
      </div>

      <form className="admin-form" onSubmit={handleSave}>
        <h3 style={{ margin: 0 }}>Projetos e iniciativas públicas</h3>
        {editingId && (
          <div className="admin-edit-banner">
            <span>
              Editando projeto: <code>{editingId}</code>
            </span>
            <button type="button" className="btn-outline" onClick={cancelEdit}>
              <X size={13} aria-hidden="true" />
              <span>Cancelar edição</span>
            </button>
          </div>
        )}
        <div className="admin-grid-3">
          <label>
            ID único
            <input
              value={form.id}
              onChange={(e) => setForm({ ...form, id: e.target.value })}
              placeholder="projeto-2026"
              disabled={Boolean(editingId)}
            />
          </label>
          <label>
            Período
            <input
              value={form.period}
              onChange={(e) => setForm({ ...form, period: e.target.value })}
              required
            />
          </label>
          <label>
            Tags (vírgula)
            <input
              value={form.tagsText}
              onChange={(e) => setForm({ ...form, tagsText: e.target.value })}
            />
          </label>
        </div>
        <div className="admin-grid-2">
          <label>
            Título (PT)
            <input
              value={form.titlePt}
              onChange={(e) => setForm({ ...form, titlePt: e.target.value })}
              required
            />
          </label>
          <label>
            Título (EN)
            <input
              value={form.titleEn}
              onChange={(e) => setForm({ ...form, titleEn: e.target.value })}
            />
          </label>
          <label>
            Organização (PT)
            <input
              value={form.orgPt}
              onChange={(e) => setForm({ ...form, orgPt: e.target.value })}
              required
            />
          </label>
          <label>
            Organização (EN)
            <input
              value={form.orgEn}
              onChange={(e) => setForm({ ...form, orgEn: e.target.value })}
            />
          </label>
          <label>
            Descrição (PT)
            <textarea
              rows={2}
              value={form.descPt}
              onChange={(e) => setForm({ ...form, descPt: e.target.value })}
              required
            />
          </label>
          <label>
            Descrição (EN)
            <textarea
              rows={2}
              value={form.descEn}
              onChange={(e) => setForm({ ...form, descEn: e.target.value })}
            />
          </label>
        </div>
        <label>
          Link (opcional)
          <input value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} />
        </label>
        <button type="submit" className="btn-primary-link">
          <Plus size={14} aria-hidden="true" />
          <span>{editingId ? 'Salvar alterações' : 'Adicionar projeto'}</span>
        </button>
      </form>

      <div className="records" style={{ marginTop: 24 }}>
        {initiatives.map((item) => (
          <article key={item.id} className="admin-item-row">
            <div>
              <small>
                {item.period} · {item.organization.pt}
              </small>
              <h2 style={{ fontSize: 15 }}>{item.title.pt}</h2>
              <p style={{ margin: 0, fontSize: 12 }}>{item.description.pt}</p>
            </div>
            <div className="admin-item-actions">
              <button type="button" className="btn-outline" onClick={() => startEdit(item)}>
                <Pencil size={13} aria-hidden="true" />
                <span>Editar</span>
              </button>
              <button
                type="button"
                className="btn-outline"
                onClick={() => handleDelete(item)}
                title="Remover"
              >
                <Trash2 size={13} aria-hidden="true" />
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
