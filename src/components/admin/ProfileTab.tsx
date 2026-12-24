'use client';

import { useState } from 'react';
import { ExternalLink, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { makeLocalized, type NotifyFn } from '@/components/admin/helpers';
import type {
  LiveScholarlyMetrics,
  LocalizedText,
  ProfileLink,
  ScholarlySourceIds,
} from '@/lib/types';

export interface EditableProfilePayload {
  fullName: string;
  shortName: string;
  photoUrl: string;
  email: string;
  currentCourseCode: string;
  researchGateUrl: string;
  githubUsername: string;
  scholarlyIds: ScholarlySourceIds;
  roleLine: LocalizedText;
  homeBio: LocalizedText[];
  profileIntro: LocalizedText;
  profileBody: LocalizedText;
  institutionalCards: ProfileLink[];
  academicProfiles: ProfileLink[];
}

interface ProfileTabProps {
  initialProfile: EditableProfilePayload;
  initialMetrics: LiveScholarlyMetrics;
  notify: NotifyFn;
}

export function ProfileTab({ initialProfile, initialMetrics, notify }: ProfileTabProps) {
  const [fullName, setFullName] = useState(initialProfile.fullName);
  const [shortName, setShortName] = useState(initialProfile.shortName);
  const [photoUrl, setPhotoUrl] = useState(initialProfile.photoUrl);
  const [email, setEmail] = useState(initialProfile.email);
  const [courseCode, setCourseCode] = useState(initialProfile.currentCourseCode);
  const [rgUrl, setRgUrl] = useState(initialProfile.researchGateUrl);
  const [githubUsername, setGithubUsername] = useState(initialProfile.githubUsername);
  const [scholarlyIds, setScholarlyIds] = useState<ScholarlySourceIds>(initialProfile.scholarlyIds);
  const [rolePt, setRolePt] = useState(initialProfile.roleLine.pt);
  const [roleEn, setRoleEn] = useState(initialProfile.roleLine.en);
  const [homeBio, setHomeBio] = useState<LocalizedText[]>(
    initialProfile.homeBio.length > 0
      ? initialProfile.homeBio
      : [makeLocalized('', '')]
  );
  const [introPt, setIntroPt] = useState(initialProfile.profileIntro.pt);
  const [introEn, setIntroEn] = useState(initialProfile.profileIntro.en);
  const [bodyPt, setBodyPt] = useState(initialProfile.profileBody.pt);
  const [bodyEn, setBodyEn] = useState(initialProfile.profileBody.en);
  const [instCards, setInstCards] = useState<ProfileLink[]>(initialProfile.institutionalCards);
  const [acadProfiles, setAcadProfiles] = useState<ProfileLink[]>(initialProfile.academicProfiles);
  const [metrics, setMetrics] = useState<LiveScholarlyMetrics>(initialMetrics);
  const [syncing, setSyncing] = useState(false);

  async function saveProfile(payload: EditableProfilePayload) {
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || 'Erro ao salvar perfil.', true);
      return false;
    }
    return true;
  }

  function buildPayload(): EditableProfilePayload {
    return {
      fullName: fullName.trim() || initialProfile.fullName,
      shortName: shortName.trim() || initialProfile.shortName,
      photoUrl: photoUrl.trim() || initialProfile.photoUrl,
      email: email.trim(),
      currentCourseCode: courseCode.trim(),
      researchGateUrl: rgUrl.trim(),
      githubUsername: githubUsername.trim() || 'thomascampello',
      scholarlyIds,
      roleLine: makeLocalized(rolePt, roleEn, initialProfile.roleLine),
      homeBio: homeBio.filter((b) => b.pt.trim() || b.en.trim()),
      profileIntro: makeLocalized(introPt, introEn, initialProfile.profileIntro),
      profileBody: makeLocalized(bodyPt, bodyEn, initialProfile.profileBody),
      institutionalCards: instCards.filter((c) => c.label.trim() && c.url.trim()),
      academicProfiles: acadProfiles.filter((p) => p.label.trim() && p.url.trim()),
    };
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const ok = await saveProfile(buildPayload());
    if (ok) {
      notify('Perfil, biografia e links salvos! As páginas públicas já foram atualizadas.');
    }
  }

  async function handleSyncMetrics() {
    setSyncing(true);
    notify('Salvando IDs oficiais e consultando OpenAlex, Semantic Scholar e ORCID...');
    try {
      const savedOk = await saveProfile(buildPayload());
      if (!savedOk) return;
      const res = await fetch('/api/admin/sync-metrics', { method: 'POST' });
      const data = (await res.json()) as { ok?: boolean; error?: string; metrics?: LiveScholarlyMetrics };
      if (!res.ok || !data.metrics) {
        notify(data.error || 'Falha ao sincronizar índices.', true);
        return;
      }
      setMetrics(data.metrics);
      notify('Índices sincronizados a partir das APIs oficiais e salvos no Supabase!');
    } catch {
      notify('Erro de rede ao sincronizar índices.', true);
    } finally {
      setSyncing(false);
    }
  }

  const syncedDate = metrics.syncedAt
    ? new Date(metrics.syncedAt).toLocaleString('pt-BR')
    : 'Não sincronizado';

  return (
    <form className="admin-form" onSubmit={handleSave}>
      <h3>Identidade e contatos</h3>
      <div className="admin-grid-3">
        <label>
          Nome completo
          <input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
        </label>
        <label>
          Nome curto
          <input value={shortName} onChange={(e) => setShortName(e.target.value)} />
        </label>
        <label>
          URL da foto
          <input value={photoUrl} onChange={(e) => setPhotoUrl(e.target.value)} />
        </label>
        <label>
          E-mail público
          <input value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>
          Disciplina atual
          <input value={courseCode} onChange={(e) => setCourseCode(e.target.value)} />
        </label>
        <label>
          Usuário do GitHub
          <input value={githubUsername} onChange={(e) => setGithubUsername(e.target.value)} />
        </label>
      </div>
      <label>
        Perfil ResearchGate (padrão)
        <input value={rgUrl} onChange={(e) => setRgUrl(e.target.value)} />
      </label>

      <div className="admin-grid-2">
        <label>
          Linha de cargo na Início (PT)
          <input value={rolePt} onChange={(e) => setRolePt(e.target.value)} />
        </label>
        <label>
          Linha de cargo na Início (EN)
          <input value={roleEn} onChange={(e) => setRoleEn(e.target.value)} />
        </label>
      </div>

      <h3>Parágrafos da página Início</h3>
      {homeBio.map((para, idx) => (
        <div key={idx} className="admin-item-card">
          <div className="admin-item-header">
            <small>Parágrafo {idx + 1}</small>
            {homeBio.length > 1 && (
              <button
                type="button"
                className="btn-outline"
                onClick={() => setHomeBio((prev) => prev.filter((_, i) => i !== idx))}
              >
                <Trash2 size={13} aria-hidden="true" />
              </button>
            )}
          </div>
          <div className="admin-grid-2">
            <label>
              PT
              <textarea
                rows={3}
                value={para.pt}
                onChange={(e) =>
                  setHomeBio((prev) =>
                    prev.map((item, i) =>
                      i === idx ? makeLocalized(e.target.value, item.en, item) : item
                    )
                  )
                }
              />
            </label>
            <label>
              EN
              <textarea
                rows={3}
                value={para.en}
                onChange={(e) =>
                  setHomeBio((prev) =>
                    prev.map((item, i) =>
                      i === idx ? makeLocalized(item.pt, e.target.value, item) : item
                    )
                  )
                }
              />
            </label>
          </div>
        </div>
      ))}
      <div>
        <button
          type="button"
          className="btn-outline"
          onClick={() => setHomeBio((prev) => [...prev, makeLocalized('', '')])}
        >
          <Plus size={14} aria-hidden="true" />
          <span>Adicionar parágrafo na Início</span>
        </button>
      </div>

      <h3>Textos da página Perfil</h3>
      <div className="admin-grid-2">
        <label>
          Introdução do Perfil (PT)
          <textarea rows={2} value={introPt} onChange={(e) => setIntroPt(e.target.value)} />
        </label>
        <label>
          Introdução do Perfil (EN)
          <textarea rows={2} value={introEn} onChange={(e) => setIntroEn(e.target.value)} />
        </label>
        <label>
          Corpo do Perfil (PT)
          <textarea rows={4} value={bodyPt} onChange={(e) => setBodyPt(e.target.value)} />
        </label>
        <label>
          Corpo do Perfil (EN)
          <textarea rows={4} value={bodyEn} onChange={(e) => setBodyEn(e.target.value)} />
        </label>
      </div>

      <h3>Cards institucionais (COPPE, CIGRE, IEEE…)</h3>
      {instCards.map((card, idx) => (
        <div key={card.id || idx} className="admin-item-card">
          <div className="admin-grid-2">
            <label>
              Rótulo
              <input
                value={card.label}
                onChange={(e) =>
                  setInstCards((prev) =>
                    prev.map((c, i) => (i === idx ? { ...c, label: e.target.value } : c))
                  )
                }
              />
            </label>
            <label>
              URL
              <input
                value={card.url}
                onChange={(e) =>
                  setInstCards((prev) =>
                    prev.map((c, i) => (i === idx ? { ...c, url: e.target.value } : c))
                  )
                }
              />
            </label>
            <label>
              Subtítulo (PT)
              <input
                value={card.sublabel?.pt ?? ''}
                onChange={(e) =>
                  setInstCards((prev) =>
                    prev.map((c, i) =>
                      i === idx
                        ? { ...c, sublabel: makeLocalized(e.target.value, c.sublabel?.en ?? '', c.sublabel) }
                        : c
                    )
                  )
                }
              />
            </label>
            <label>
              Subtítulo (EN)
              <input
                value={card.sublabel?.en ?? ''}
                onChange={(e) =>
                  setInstCards((prev) =>
                    prev.map((c, i) =>
                      i === idx
                        ? { ...c, sublabel: makeLocalized(c.sublabel?.pt ?? '', e.target.value, c.sublabel) }
                        : c
                    )
                  )
                }
              />
            </label>
          </div>
          <div>
            <button
              type="button"
              className="btn-outline"
              onClick={() => setInstCards((prev) => prev.filter((_, i) => i !== idx))}
            >
              <Trash2 size={13} aria-hidden="true" />
              <span>Remover card</span>
            </button>
          </div>
        </div>
      ))}
      <div>
        <button
          type="button"
          className="btn-outline"
          onClick={() =>
            setInstCards((prev) => [
              ...prev,
              { id: `inst-${Date.now()}`, label: '', sublabel: makeLocalized('', ''), url: '' },
            ])
          }
        >
          <Plus size={14} aria-hidden="true" />
          <span>Adicionar card institucional</span>
        </button>
      </div>

      <h3>Perfis acadêmicos e links externos</h3>
      {acadProfiles.map((prof, idx) => (
        <div key={prof.id || idx} className="admin-inline-row">
          <input
            placeholder="Rótulo (ex.: Google Scholar)"
            value={prof.label}
            onChange={(e) =>
              setAcadProfiles((prev) =>
                prev.map((p, i) => (i === idx ? { ...p, label: e.target.value } : p))
              )
            }
          />
          <input
            placeholder="https://..."
            value={prof.url}
            onChange={(e) =>
              setAcadProfiles((prev) =>
                prev.map((p, i) => (i === idx ? { ...p, url: e.target.value } : p))
              )
            }
          />
          <button
            type="button"
            className="btn-outline"
            onClick={() => setAcadProfiles((prev) => prev.filter((_, i) => i !== idx))}
            title="Remover link"
          >
            <Trash2 size={14} aria-hidden="true" />
          </button>
        </div>
      ))}
      <div>
        <button
          type="button"
          className="btn-outline"
          onClick={() =>
            setAcadProfiles((prev) => [...prev, { id: `acad-${Date.now()}`, label: '', url: '' }])
          }
        >
          <Plus size={14} aria-hidden="true" />
          <span>Adicionar perfil acadêmico</span>
        </button>
      </div>

      <div>
        <button type="submit" className="btn-primary-link">
          Salvar textos e links do perfil
        </button>
      </div>

      <hr className="admin-divider" />

      <h3>Índices de produtividade (sincronização automática · somente leitura)</h3>
      <p style={{ margin: 0, fontSize: 12.5 }}>
        Esses números não são editáveis manualmente. O site consulta e cruza automaticamente{' '}
        <strong>OpenAlex</strong>, <strong>Semantic Scholar</strong> e <strong>ORCID</strong>.
        Última atualização: <strong>{syncedDate}</strong>.
      </p>

      <div className="indices-sources-grid">
        <div className="source-metric-card">
          <div className="source-card-head">
            <a href={metrics.openAlex.url} target="_blank" rel="noreferrer">
              OpenAlex <ExternalLink size={11} aria-hidden="true" />
            </a>
            <span className={`source-badge ${metrics.openAlex.status}`}>
              {metrics.openAlex.status === 'live' ? 'Ao vivo' : 'Cache'}
            </span>
          </div>
          <div className="source-metric-values">
            <div>
              <strong>{metrics.openAlex.works}</strong>
              <span>Obras</span>
            </div>
            <div>
              <strong>{metrics.openAlex.citations}</strong>
              <span>Citações</span>
            </div>
            <div>
              <strong>{metrics.openAlex.citationsSince2021}</strong>
              <span>Desde 2021</span>
            </div>
            <div>
              <strong>{metrics.openAlex.hIndex}</strong>
              <span>Índice h</span>
            </div>
            <div>
              <strong>{metrics.openAlex.i10Index}</strong>
              <span>i10</span>
            </div>
          </div>
        </div>

        <div className="source-metric-card">
          <div className="source-card-head">
            <a href={metrics.semanticScholar.url} target="_blank" rel="noreferrer">
              Semantic Scholar <ExternalLink size={11} aria-hidden="true" />
            </a>
            <span className={`source-badge ${metrics.semanticScholar.status}`}>
              {metrics.semanticScholar.status === 'live' ? 'Ao vivo' : 'Cache'}
            </span>
          </div>
          <div className="source-metric-values">
            <div>
              <strong>{metrics.semanticScholar.works}</strong>
              <span>Obras</span>
            </div>
            <div>
              <strong>{metrics.semanticScholar.citations}</strong>
              <span>Citações</span>
            </div>
            <div>
              <strong>{metrics.semanticScholar.hIndex}</strong>
              <span>Índice h</span>
            </div>
          </div>
        </div>

        <div className="source-metric-card">
          <div className="source-card-head">
            <a href={metrics.orcid.url} target="_blank" rel="noreferrer">
              ORCID <ExternalLink size={11} aria-hidden="true" />
            </a>
            <span className={`source-badge ${metrics.orcid.status}`}>
              {metrics.orcid.status === 'live' ? 'Ao vivo' : 'Cache'}
            </span>
          </div>
          <div className="source-metric-values">
            <div>
              <strong>{metrics.orcid.works}</strong>
              <span>Obras registradas</span>
            </div>
          </div>
        </div>
      </div>

      <div className="admin-grid-3">
        <label>
          ID oficial OpenAlex
          <input
            value={scholarlyIds.openAlexId}
            onChange={(e) => setScholarlyIds({ ...scholarlyIds, openAlexId: e.target.value })}
          />
        </label>
        <label>
          ID oficial Semantic Scholar
          <input
            value={scholarlyIds.semanticScholarId}
            onChange={(e) =>
              setScholarlyIds({ ...scholarlyIds, semanticScholarId: e.target.value })
            }
          />
        </label>
        <label>
          ORCID ID
          <input
            value={scholarlyIds.orcidId}
            onChange={(e) => setScholarlyIds({ ...scholarlyIds, orcidId: e.target.value })}
          />
        </label>
      </div>

      <div>
        <button
          type="button"
          className="btn-outline"
          disabled={syncing}
          onClick={handleSyncMetrics}
        >
          <RefreshCw size={14} aria-hidden="true" />
          <span>{syncing ? 'Sincronizando...' : 'Sincronizar índices das APIs agora'}</span>
        </button>
      </div>
    </form>
  );
}
