'use client';

import { useMemo, useRef, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { makeLocalized, type NotifyFn } from '@/components/admin/helpers';
import type { CareerAdminItem, CareerSection, LocalizedText } from '@/lib/types';

interface CareerTabProps {
  initialItems: CareerAdminItem[];
  notify: NotifyFn;
}

const SECTION_LABELS: Record<CareerSection, string> = {
  education: 'Formação',
  experience: 'Experiência',
  leadership: 'Liderança',
  award: 'Prêmio',
};

function emptyCareerForm() {
  return {
    id: '',
    section: 'experience' as CareerSection,
    period: '2026',
    badgePt: '',
    badgeEn: '',
    titlePt: '',
    titleEn: '',
    institutionPt: '',
    institutionEn: '',
    descriptionPt: '',
    descriptionEn: '',
    detailsPt: '',
    detailsEn: '',
    url: '',
    sort_order: 1,
  };
}

export function CareerTab({ initialItems, notify }: CareerTabProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [items, setItems] = useState<CareerAdminItem[]>(initialItems);
  const [filter, setFilter] = useState<'all' | CareerSection>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<CareerAdminItem | null>(null);
  const [form, setForm] = useState(emptyCareerForm);

  const visibleItems = useMemo(() => {
    const list = filter === 'all' ? items : items.filter((i) => i.section === filter);
    return [...list].sort((a, b) => a.sortOrder - b.sortOrder);
  }, [items, filter]);

  function startEdit(item: CareerAdminItem) {
    setEditingId(item.id);
    setEditingItem(item);
    setForm({
      id: item.id,
      section: item.section,
      period: item.period,
      badgePt: item.badge.pt ?? item.period,
      badgeEn: item.badge.en ?? item.period,
      titlePt: item.title.pt ?? '',
      titleEn: item.title.en ?? '',
      institutionPt: item.institution.pt ?? '',
      institutionEn: item.institution.en ?? '',
      descriptionPt: item.description.pt ?? '',
      descriptionEn: item.description.en ?? '',
      detailsPt: (item.details ?? []).map((d) => d.pt).join('\n'),
      detailsEn: (item.details ?? []).map((d) => d.en).join('\n'),
      url: item.url ?? '',
      sort_order: item.sortOrder || 1,
    });
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    notify(`Editando item: "${item.title.pt}"`);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditingItem(null);
    setForm(emptyCareerForm());
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const id = (editingId || form.id || `${form.section}-${Date.now()}`)
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-');

    const ptLines = form.detailsPt
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const enLines = form.detailsEn
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const maxDetails = Math.max(ptLines.length, enLines.length);
    const details: LocalizedText[] | undefined =
      maxDetails > 0
        ? Array.from({ length: maxDetails }, (_, i) =>
            makeLocalized(
              ptLines[i] ?? enLines[i] ?? '',
              enLines[i] ?? ptLines[i] ?? '',
              editingItem?.details?.[i]
            )
          )
        : undefined;

    const badge = makeLocalized(
      form.badgePt.trim() || form.period,
      form.badgeEn.trim() || form.period,
      editingItem?.badge
    );
    const title = makeLocalized(form.titlePt, form.titleEn, editingItem?.title);
    const institution = makeLocalized(
      form.institutionPt,
      form.institutionEn,
      editingItem?.institution
    );
    const description = makeLocalized(
      form.descriptionPt,
      form.descriptionEn,
      editingItem?.description
    );

    const payload = {
      id,
      section: form.section,
      period: form.period,
      badge,
      title,
      institution,
      description,
      details: details ?? null,
      url: form.url || null,
      sort_order: Number(form.sort_order) || 1,
    };

    const res = await fetch('/api/admin/career', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || 'Erro ao salvar item de currículo.', true);
      return;
    }

    const updated: CareerAdminItem = {
      id,
      section: form.section,
      period: form.period,
      badge,
      title,
      institution,
      description,
      details,
      url: form.url || undefined,
      sortOrder: Number(form.sort_order) || 1,
    };
    setItems((prev) => [...prev.filter((i) => i.id !== id), updated]);
    notify(editingId ? 'Item de currículo atualizado!' : 'Item adicionado ao currículo!');
    cancelEdit();
  }

  async function handleDelete(item: CareerAdminItem) {
    if (!window.confirm(`Remover "${item.title.pt}" do currículo?`)) return;
    const res = await fetch(`/api/admin/career?id=${encodeURIComponent(item.id)}`, {
      method: 'DELETE',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      notify(data.error || 'Falha ao remover item.', true);
      return;
    }
    setItems((prev) => prev.filter((i) => i.id !== item.id));
    if (editingId === item.id) cancelEdit();
    notify('Item removido do currículo.');
  }

  return (
    <div className="admin-section">
      <form ref={formRef} className="admin-form" onSubmit={handleSave}>
        {editingId && (
          <div className="admin-edit-banner">
            <span>
              Editando item: <code>{editingId}</code>
            </span>
            <button type="button" className="btn-outline" onClick={cancelEdit}>
              <X size={13} aria-hidden="true" />
              <span>Cancelar edição</span>
            </button>
          </div>
        )}

        <div className="admin-grid-3">
          <label>
            Seção
            <select
              value={form.section}
              onChange={(e) => setForm({ ...form, section: e.target.value as CareerSection })}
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
              value={form.period}
              onChange={(e) => setForm({ ...form, period: e.target.value })}
              required
            />
          </label>
          <label>
            Ordem
            <input
              type="number"
              value={form.sort_order}
              onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) || 1 })}
            />
          </label>
        </div>

        <div className="admin-grid-2">
          <label>
            Selo / Badge (PT, ex.: 2025 · DOUTORADO)
            <input
              value={form.badgePt}
              onChange={(e) => setForm({ ...form, badgePt: e.target.value })}
            />
          </label>
          <label>
            Selo / Badge (EN)
            <input
              value={form.badgeEn}
              onChange={(e) => setForm({ ...form, badgeEn: e.target.value })}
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
          <label>
            Instituição (PT)
            <input
              value={form.institutionPt}
              onChange={(e) => setForm({ ...form, institutionPt: e.target.value })}
              required
            />
          </label>
          <label>
            Instituição (EN)
            <input
              value={form.institutionEn}
              onChange={(e) => setForm({ ...form, institutionEn: e.target.value })}
            />
          </label>
        </div>

        <div className="admin-grid-2">
          <label>
            Descrição (PT)
            <textarea
              rows={3}
              value={form.descriptionPt}
              onChange={(e) => setForm({ ...form, descriptionPt: e.target.value })}
              required
            />
          </label>
          <label>
            Descrição (EN)
            <textarea
              rows={3}
              value={form.descriptionEn}
              onChange={(e) => setForm({ ...form, descriptionEn: e.target.value })}
            />
          </label>
          <label>
            Detalhes extras (1 por linha, PT — orientadores, disciplinas…)
            <textarea
              rows={2}
              value={form.detailsPt}
              onChange={(e) => setForm({ ...form, detailsPt: e.target.value })}
            />
          </label>
          <label>
            Detalhes extras (1 por linha, EN)
            <textarea
              rows={2}
              value={form.detailsEn}
              onChange={(e) => setForm({ ...form, detailsEn: e.target.value })}
            />
          </label>
        </div>

        <label>
          Link de referência (opcional)
          <input value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} />
        </label>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="submit" className="btn-primary-link">
            <Plus size={14} aria-hidden="true" />
            <span>{editingId ? 'Salvar alterações' : 'Adicionar item no currículo'}</span>
          </button>
          {editingId && (
            <button type="button" className="btn-outline" onClick={cancelEdit}>
              Cancelar edição
            </button>
          )}
        </div>
      </form>

      <div className="login-tabs" style={{ marginTop: 28 }}>
        {(
          [
            ['all', `Todos (${items.length})`],
            ['education', 'Formação'],
            ['experience', 'Experiência'],
            ['leadership', 'Liderança'],
            ['award', 'Prêmios'],
          ] as ['all' | CareerSection, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`filter-pill ${filter === id ? 'active' : ''}`}
            onClick={() => setFilter(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="records" style={{ marginTop: 14 }}>
        {visibleItems.map((item) => (
          <article key={item.id} className="admin-item-row">
            <div>
              <small>
                {SECTION_LABELS[item.section]} · {item.period} · ordem {item.sortOrder}
              </small>
              <h2 style={{ fontSize: 15 }}>
                {item.title.pt} — {item.institution.pt}
              </h2>
              <p style={{ margin: 0, fontSize: 12 }}>{item.description.pt}</p>
            </div>
            <div className="admin-item-actions">
              <button
                type="button"
                className="btn-outline"
                onClick={() => startEdit(item)}
              >
                <Pencil size={13} aria-hidden="true" />
                <span>Editar</span>
              </button>
              <button
                type="button"
                className="btn-outline"
                onClick={() => handleDelete(item)}
                title="Remover item"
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
