'use client';

import { useMemo, useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import type { NotifyFn } from '@/components/admin/helpers';
import type { Dictionary } from '@/lib/i18n';
import type { SiteCopyOverrides } from '@/lib/types';

interface SiteCopyTabProps {
  initialOverrides: SiteCopyOverrides;
  basePt: Dictionary;
  baseEn: Dictionary;
  notify: NotifyFn;
}

const GROUPS: { id: string; label: string; sections: (keyof Dictionary)[] }[] = [
  { id: 'home', label: 'Início & Geral', sections: ['site', 'sidebar', 'home', 'aiBanner', 'tags'] },
  { id: 'profile', label: 'Perfil', sections: ['profile'] },
  { id: 'curriculum', label: 'Currículo', sections: ['curriculumOverview', 'education', 'experience'] },
  { id: 'publications', label: 'Publicações', sections: ['publications'] },
  { id: 'research', label: 'Pesquisa & Projetos', sections: ['research', 'projects'] },
  { id: 'contact', label: 'Contato & Login', sections: ['contact', 'login', 'authExtra'] },
];

export function SiteCopyTab({ initialOverrides, basePt, baseEn, notify }: SiteCopyTabProps) {
  const [group, setGroup] = useState<string>('home');
  const [query, setQuery] = useState('');
  const [ptOverrides, setPtOverrides] = useState<Record<string, string>>(initialOverrides.pt ?? {});
  const [enOverrides, setEnOverrides] = useState<Record<string, string>>(initialOverrides.en ?? {});
  const [saving, setSaving] = useState(false);

  const activeGroup = GROUPS.find((g) => g.id === group) ?? GROUPS[0];

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sections = q ? GROUPS.flatMap((g) => g.sections) : activeGroup.sections;
    const out: {
      dotted: string;
      section: string;
      field: string;
      defaultPt: string;
      defaultEn: string;
    }[] = [];

    for (const section of sections) {
      const ptSec = basePt[section] as Record<string, string> | undefined;
      const enSec = baseEn[section] as Record<string, string> | undefined;
      if (!ptSec || typeof ptSec !== 'object') continue;
      for (const [field, defaultPt] of Object.entries(ptSec)) {
        if (typeof defaultPt !== 'string') continue;
        const dotted = `${String(section)}.${field}`;
        const defaultEn = enSec?.[field] ?? defaultPt;
        if (q) {
          const curPt = ptOverrides[dotted] ?? defaultPt;
          const curEn = enOverrides[dotted] ?? defaultEn;
          const hit =
            dotted.toLowerCase().includes(q) ||
            curPt.toLowerCase().includes(q) ||
            curEn.toLowerCase().includes(q);
          if (!hit) continue;
        }
        out.push({ dotted, section: String(section), field, defaultPt, defaultEn });
      }
    }
    return out;
  }, [activeGroup, basePt, baseEn, query, ptOverrides, enOverrides]);

  function setValue(lang: 'pt' | 'en', dotted: string, nextVal: string, defaultVal: string) {
    const setter = lang === 'pt' ? setPtOverrides : setEnOverrides;
    setter((prev) => {
      const copy = { ...prev };
      if (!nextVal.trim() || nextVal === defaultVal) {
        delete copy[dotted];
      } else {
        copy[dotted] = nextVal;
      }
      return copy;
    });
  }

  function restoreField(dotted: string) {
    setPtOverrides((prev) => {
      const copy = { ...prev };
      delete copy[dotted];
      return copy;
    });
    setEnOverrides((prev) => {
      const copy = { ...prev };
      delete copy[dotted];
      return copy;
    });
  }

  async function handleSave() {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/site-copy', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pt: ptOverrides, en: enOverrides }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || 'Erro ao salvar textos do site.', true);
        return;
      }
      notify('Todos os textos personalizados do site foram salvos e revalidados!');
    } finally {
      setSaving(false);
    }
  }

  const customCount = new Set([...Object.keys(ptOverrides), ...Object.keys(enOverrides)]).size;

  return (
    <div className="admin-form">
      <div className="admin-item-header">
        <div>
          <h3 style={{ margin: 0 }}>Textos da interface (PT e EN)</h3>
          <small style={{ color: '#626961' }}>
            {customCount} campo(s) personalizado(s). Deixar igual ao padrão ou clicar em Restaurar
            usa o texto original.
          </small>
        </div>
        <button type="button" className="btn-primary-link" disabled={saving} onClick={handleSave}>
          {saving ? 'Salvando...' : 'Salvar textos do site'}
        </button>
      </div>

      <div className="admin-doi-bar" style={{ marginBottom: 4 }}>
        <input
          type="search"
          placeholder="Buscar qualquer texto ou chave (ex.: Vamos conversar, COE766, titleStart)..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <span className="btn-outline" style={{ pointerEvents: 'none' }}>
          <Search size={14} aria-hidden="true" />
          <span>{rows.length}</span>
        </span>
      </div>

      {!query.trim() && (
        <div className="login-tabs" style={{ marginTop: 0 }}>
          {GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              className={`filter-pill ${group === g.id ? 'active' : ''}`}
              onClick={() => setGroup(g.id)}
            >
              {g.label}
            </button>
          ))}
        </div>
      )}

      <div className="admin-copy-list">
        {rows.map((row) => {
          const curPt = ptOverrides[row.dotted] ?? row.defaultPt;
          const curEn = enOverrides[row.dotted] ?? row.defaultEn;
          const isModified =
            Object.hasOwn(ptOverrides, row.dotted) || Object.hasOwn(enOverrides, row.dotted);
          const multiline = row.defaultPt.length > 75 || row.defaultEn.length > 75;

          return (
            <div
              key={row.dotted}
              className={`admin-copy-row ${isModified ? 'modified' : ''}`}
            >
              <div className="admin-item-header">
                <code>{row.dotted}</code>
                {isModified && (
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={() => restoreField(row.dotted)}
                  >
                    <RotateCcw size={12} aria-hidden="true" />
                    <span>Restaurar</span>
                  </button>
                )}
              </div>
              <div className="admin-grid-2">
                <label>
                  PT
                  {multiline ? (
                    <textarea
                      rows={2}
                      value={curPt}
                      onChange={(e) => setValue('pt', row.dotted, e.target.value, row.defaultPt)}
                    />
                  ) : (
                    <input
                      value={curPt}
                      onChange={(e) => setValue('pt', row.dotted, e.target.value, row.defaultPt)}
                    />
                  )}
                </label>
                <label>
                  EN
                  {multiline ? (
                    <textarea
                      rows={2}
                      value={curEn}
                      onChange={(e) => setValue('en', row.dotted, e.target.value, row.defaultEn)}
                    />
                  ) : (
                    <input
                      value={curEn}
                      onChange={(e) => setValue('en', row.dotted, e.target.value, row.defaultEn)}
                    />
                  )}
                </label>
              </div>
            </div>
          );
        })}
      </div>

      <div>
        <button type="button" className="btn-primary-link" disabled={saving} onClick={handleSave}>
          {saving ? 'Salvando...' : 'Salvar textos do site'}
        </button>
      </div>
    </div>
  );
}
