'use client';

import { useState } from 'react';
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2, X } from 'lucide-react';
import { makeLocalized, type NotifyFn } from '@/components/admin/helpers';
import type { ResearchLine } from '@/lib/types';

interface ResearchTabProps {
  initialLines: ResearchLine[];
  notify: NotifyFn;
}

export function ResearchTab({ initialLines, notify }: ResearchTabProps) {
  const [lines, setLines] = useState<ResearchLine[]>(initialLines);
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [form, setForm] = useState({
    number: String(initialLines.length + 1).padStart(2, '0'),
    tag: '',
    titlePt: '',
    titleEn: '',
    descPt: '',
    descEn: '',
  });

  async function persist(next: ResearchLine[], successMsg: string) {
    const res = await fetch('/api/admin/research', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(next),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || 'Erro ao salvar linhas de pesquisa.', true);
      return false;
    }
    setLines(next);
    notify(successMsg);
    return true;
  }

  function startEdit(idx: number) {
    const line = lines[idx];
    setEditingIdx(idx);
    setForm({
      number: line.number,
      tag: line.tag,
      titlePt: line.title.pt,
      titleEn: line.title.en,
      descPt: line.description.pt,
      descEn: line.description.en,
    });
  }

  function cancelEdit() {
    setEditingIdx(null);
    setForm({
      number: String(lines.length + 1).padStart(2, '0'),
      tag: '',
      titlePt: '',
      titleEn: '',
      descPt: '',
      descEn: '',
    });
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const safeTag = form.tag.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-');
    if (!safeTag) {
      notify('Informe uma tag curta (ex.: emt, fdne, ia).', true);
      return;
    }
    const existing = editingIdx !== null ? lines[editingIdx] : undefined;
    const item: ResearchLine = {
      number: form.number.trim() || String((editingIdx ?? lines.length) + 1).padStart(2, '0'),
      tag: safeTag,
      title: makeLocalized(form.titlePt, form.titleEn, existing?.title),
      description: makeLocalized(form.descPt, form.descEn, existing?.description),
    };
    const next =
      editingIdx !== null
        ? lines.map((l, i) => (i === editingIdx ? item : l))
        : [...lines, item];
    const ok = await persist(
      next,
      editingIdx !== null ? 'Linha de pesquisa atualizada!' : 'Linha de pesquisa adicionada!'
    );
    if (ok) cancelEdit();
  }

  async function handleMove(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= lines.length) return;
    const next = [...lines];
    [next[idx], next[target]] = [next[target], next[idx]];
    const renumbered = next.map((l, i) => ({ ...l, number: String(i + 1).padStart(2, '0') }));
    await persist(renumbered, 'Ordem das linhas de pesquisa atualizada!');
  }

  async function handleDelete(idx: number) {
    const line = lines[idx];
    if (!window.confirm(`Remover linha "${line.title.pt}"?`)) return;
    const next = lines.filter((_, i) => i !== idx);
    const ok = await persist(next, 'Linha de pesquisa removida.');
    if (ok && editingIdx === idx) cancelEdit();
  }

  return (
    <div className="admin-section">
      <form className="admin-form" onSubmit={handleSave}>
        {editingIdx !== null && (
          <div className="admin-edit-banner">
            <span>
              Editando linha: <code>{lines[editingIdx]?.tag}</code>
            </span>
            <button type="button" className="btn-outline" onClick={cancelEdit}>
              <X size={13} aria-hidden="true" />
              <span>Cancelar edição</span>
            </button>
          </div>
        )}
        <div className="admin-grid-2">
          <label>
            Número exibido (ex.: 01)
            <input
              value={form.number}
              onChange={(e) => setForm({ ...form, number: e.target.value })}
              required
            />
          </label>
          <label>
            Tag (liga publicações e projetos)
            <input
              placeholder="ex.: emt, fdne, hvdc"
              value={form.tag}
              onChange={(e) => setForm({ ...form, tag: e.target.value })}
              required
            />
          </label>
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
        </div>
        <div className="admin-grid-2">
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
        <button type="submit" className="btn-primary-link">
          <Plus size={14} aria-hidden="true" />
          <span>{editingIdx !== null ? 'Salvar alterações' : 'Adicionar linha de pesquisa'}</span>
        </button>
      </form>

      <div className="records" style={{ marginTop: 24 }}>
        {lines.map((line, idx) => (
          <article key={`${line.tag}-${idx}`} className="admin-item-row">
            <div>
              <small>
                {line.number} · tag: <code>{line.tag}</code>
              </small>
              <h2 style={{ fontSize: 15 }}>{line.title.pt}</h2>
              <p style={{ margin: 0, fontSize: 12 }}>{line.description.pt}</p>
            </div>
            <div className="admin-item-actions">
              <button
                type="button"
                className="btn-outline"
                disabled={idx === 0}
                onClick={() => handleMove(idx, -1)}
                title="Subir"
              >
                <ArrowUp size={13} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="btn-outline"
                disabled={idx === lines.length - 1}
                onClick={() => handleMove(idx, 1)}
                title="Descer"
              >
                <ArrowDown size={13} aria-hidden="true" />
              </button>
              <button type="button" className="btn-outline" onClick={() => startEdit(idx)}>
                <Pencil size={13} aria-hidden="true" />
                <span>Editar</span>
              </button>
              <button
                type="button"
                className="btn-outline"
                onClick={() => handleDelete(idx)}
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
