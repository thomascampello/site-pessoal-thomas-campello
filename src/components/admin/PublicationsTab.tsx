'use client';

import { useMemo, useRef, useState } from 'react';
import { Pencil, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { makeLocalized, type NotifyFn } from '@/components/admin/helpers';
import type { LocalizedText, Publication } from '@/lib/types';

interface PublicationsTabProps {
  initialPublications: Publication[];
  defaultResearchGateUrl: string;
  notify: NotifyFn;
}

function emptyForm(rgUrl: string) {
  return {
    id: '',
    cite_key: '',
    type: 'journal' as 'journal' | 'conference' | 'chapter',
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
    research_gate_url: rgUrl,
    code_url: '',
    preview_image_url: '',
    tagsText: 'emt, fdne',
    summaryPt: '',
    summaryEn: '',
  };
}

export function PublicationsTab({
  initialPublications,
  defaultResearchGateUrl,
  notify,
}: PublicationsTabProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [pubs, setPubs] = useState<Publication[]>(initialPublications);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingSummary, setEditingSummary] = useState<LocalizedText | undefined>(undefined);
  const [doiInput, setDoiInput] = useState('');
  const [search, setSearch] = useState('');
  const [pubForm, setPubForm] = useState(() => emptyForm(defaultResearchGateUrl));

  const filteredPubs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return pubs;
    return pubs.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.venue.toLowerCase().includes(q) ||
        String(p.year).includes(q) ||
        p.id.toLowerCase().includes(q)
    );
  }, [pubs, search]);

  function startEdit(pub: Publication) {
    setEditingId(pub.id);
    setEditingSummary(pub.summary);
    setPubForm({
      id: pub.id,
      cite_key: pub.citeKey,
      type: pub.type,
      scope: pub.scope ?? 'international',
      year: pub.year,
      title: pub.title,
      authorsText: pub.authors.map((a) => `${a.first} ${a.last}`.trim()).join(', '),
      venue: pub.venue,
      volume: pub.volume ?? '',
      issue: pub.issue ?? '',
      pages: pub.pages ?? '',
      doi: pub.doi ?? '',
      url: pub.url,
      open_access_url: pub.openAccessUrl ?? '',
      research_gate_url: pub.researchGateUrl ?? defaultResearchGateUrl,
      code_url: pub.codeUrl ?? '',
      preview_image_url: pub.previewImageUrl ?? '',
      tagsText: pub.tags.join(', '),
      summaryPt: pub.summary.pt ?? '',
      summaryEn: pub.summary.en ?? '',
    });
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    notify(`Editando publicação: "${pub.title}"`);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditingSummary(undefined);
    setPubForm(emptyForm(defaultResearchGateUrl));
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
    notify('Campos preenchidos automaticamente via Crossref! Revise e salve.');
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
    const id = (editingId || pubForm.id || pubForm.cite_key || `pub-${Date.now()}`)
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
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    const summary = makeLocalized(pubForm.summaryPt, pubForm.summaryEn, editingSummary);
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
      summary,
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

    const updatedPub: Publication = {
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
      tags,
      summary,
    };

    setPubs((prev) =>
      [updatedPub, ...prev.filter((p) => p.id !== id)].sort(
        (a, b) => b.year - a.year || a.title.localeCompare(b.title)
      )
    );
    notify(
      editingId
        ? `Publicação "${payload.title}" atualizada com sucesso!`
        : `Publicação "${payload.title}" criada com sucesso!`
    );
    cancelEdit();
  }

  async function handleDeletePub(pub: Publication) {
    if (!window.confirm(`Remover "${pub.title}" do site?`)) return;
    const res = await fetch(`/api/admin/publications?id=${encodeURIComponent(pub.id)}`, {
      method: 'DELETE',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      notify(data.error || 'Falha ao excluir publicação.', true);
      return;
    }
    setPubs((prev) => prev.filter((p) => p.id !== pub.id));
    if (editingId === pub.id) cancelEdit();
    notify('Publicação removida.');
  }

  return (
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

      <form ref={formRef} className="admin-form" onSubmit={handleSavePublication}>
        {editingId && (
          <div className="admin-edit-banner">
            <span>
              Editando publicação: <code>{editingId}</code>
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
              value={pubForm.id}
              onChange={(e) => setPubForm({ ...pubForm, id: e.target.value })}
              placeholder="ieee-2026-exemplo"
              disabled={Boolean(editingId)}
            />
          </label>
          <label>
            Tipo
            <select
              value={pubForm.type}
              onChange={(e) =>
                setPubForm({
                  ...pubForm,
                  type: e.target.value as 'journal' | 'conference' | 'chapter',
                })
              }
            >
              <option value="journal">Periódico</option>
              <option value="conference">Congresso</option>
              <option value="chapter">Capítulo de livro</option>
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
            Tags (separadas por vírgula)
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
            Volume
            <input
              value={pubForm.volume}
              onChange={(e) => setPubForm({ ...pubForm, volume: e.target.value })}
            />
          </label>
          <label>
            Número / Issue
            <input
              value={pubForm.issue}
              onChange={(e) => setPubForm({ ...pubForm, issue: e.target.value })}
            />
          </label>
        </div>
        <div className="admin-grid-3">
          <label>
            Páginas
            <input
              value={pubForm.pages}
              onChange={(e) => setPubForm({ ...pubForm, pages: e.target.value })}
            />
          </label>
          <label>
            DOI
            <input
              value={pubForm.doi}
              onChange={(e) => setPubForm({ ...pubForm, doi: e.target.value })}
            />
          </label>
          <label>
            Acesso aberto (opcional)
            <input
              value={pubForm.open_access_url}
              onChange={(e) => setPubForm({ ...pubForm, open_access_url: e.target.value })}
            />
          </label>
        </div>
        <div className="admin-grid-3">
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
            <small style={{ color: '#6e8618' }}>Prévia anexada: pronta para salvar</small>
          )}
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="submit" className="btn-primary-link">
            <Plus size={14} aria-hidden="true" />
            <span>{editingId ? 'Salvar alterações' : 'Adicionar publicação'}</span>
          </button>
          {editingId && (
            <button type="button" className="btn-outline" onClick={cancelEdit}>
              Cancelar edição
            </button>
          )}
        </div>
      </form>

      <div className="admin-doi-bar" style={{ marginTop: 28, marginBottom: 12 }}>
        <input
          type="search"
          placeholder={`Filtrar ${pubs.length} publicações cadastradas...`}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="records">
        {filteredPubs.map((p) => (
          <article key={p.id} className="admin-item-row">
            <div>
              <small>
                {p.year} ·{' '}
                {p.type === 'journal'
                  ? 'Periódico'
                  : p.type === 'chapter'
                    ? 'Capítulo'
                    : 'Congresso'}{' '}
                · {p.scope === 'national' ? 'Nacional' : 'Internacional'} · <code>{p.id}</code>
              </small>
              <h2 style={{ fontSize: 15 }}>{p.title}</h2>
              <p style={{ margin: 0, fontSize: 12 }}>{p.venue}</p>
            </div>
            <div className="admin-item-actions">
              <button
                type="button"
                className="btn-outline"
                onClick={() => startEdit(p)}
                title="Editar publicação"
              >
                <Pencil size={13} aria-hidden="true" />
                <span>Editar</span>
              </button>
              <button
                type="button"
                className="btn-outline"
                onClick={() => handleDeletePub(p)}
                title="Remover publicação"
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
