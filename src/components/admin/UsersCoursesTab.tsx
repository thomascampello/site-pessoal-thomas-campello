'use client';

import { useState } from 'react';
import { FileText, FolderOpen, Link2, Pencil, Plus, StickyNote, Trash2, Upload, X } from 'lucide-react';
import type { NotifyFn } from '@/components/admin/helpers';
import type { CourseMaterialRecord, CourseRecord, ProfileRecord, UserRole } from '@/lib/types';

interface UsersCoursesTabProps {
  initialUsers: ProfileRecord[];
  initialCourses: CourseRecord[];
  initialMaterials: CourseMaterialRecord[];
  materialsTableReady: boolean;
  notify: NotifyFn;
}

function emptyCourseForm() {
  return {
    code: 'COE766',
    term: '2026.3',
    title: 'Modelos de Componentes de Redes Elétricas',
    join_code: 'COE766-2026-3',
    description: '',
    announcements: '',
  };
}

function emptyMaterialForm() {
  return {
    id: '',
    title: '',
    description: '',
    kind: 'file' as 'file' | 'link' | 'note',
    external_url: '',
    file_path: '',
    file_name: '',
    sort_order: 1,
  };
}

export function UsersCoursesTab({
  initialUsers,
  initialCourses,
  initialMaterials,
  materialsTableReady: initialReady,
  notify,
}: UsersCoursesTabProps) {
  const [users, setUsers] = useState<ProfileRecord[]>(initialUsers);
  const [courses, setCourses] = useState<CourseRecord[]>(initialCourses);
  const [materials, setMaterials] = useState<CourseMaterialRecord[]>(initialMaterials);
  const [materialsReady, setMaterialsReady] = useState(initialReady);

  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [courseForm, setCourseForm] = useState(emptyCourseForm);

  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(
    initialCourses[0]?.id ?? null
  );
  const [matForm, setMatForm] = useState(emptyMaterialForm);
  const [uploading, setUploading] = useState(false);

  async function refreshCoursesAndMaterials() {
    const res = await fetch('/api/admin/courses');
    if (!res.ok) return;
    const json = (await res.json()) as {
      courses?: CourseRecord[];
      materials?: CourseMaterialRecord[];
      materialsTableReady?: boolean;
    };
    setCourses(json.courses ?? []);
    setMaterials(json.materials ?? []);
    if (typeof json.materialsTableReady === 'boolean') {
      setMaterialsReady(json.materialsTableReady);
    }
  }

  function startEditCourse(c: CourseRecord) {
    setEditingCourseId(c.id);
    setCourseForm({
      code: c.code,
      term: c.term,
      title: c.title,
      join_code: c.join_code,
      description: c.description ?? '',
      announcements: c.announcements ?? '',
    });
  }

  function cancelEditCourse() {
    setEditingCourseId(null);
    setCourseForm(emptyCourseForm());
  }

  async function handleSaveCourse(e: React.FormEvent) {
    e.preventDefault();
    if (editingCourseId) {
      const res = await fetch('/api/admin/courses', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: editingCourseId, ...courseForm }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || 'Erro ao atualizar turma.', true);
        return;
      }
      notify('Turma atualizada com sucesso!');
      cancelEditCourse();
    } else {
      const res = await fetch('/api/admin/courses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(courseForm),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || 'Erro ao criar turma.', true);
        return;
      }
      notify('Turma e código de acesso criados!');
      cancelEditCourse();
    }
    await refreshCoursesAndMaterials();
  }

  async function handleToggleCourse(id: string, active: boolean) {
    const res = await fetch('/api/admin/courses', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, active: !active }),
    });
    if (!res.ok) {
      notify('Erro ao atualizar turma.', true);
      return;
    }
    setCourses((prev) => prev.map((c) => (c.id === id ? { ...c, active: !active } : c)));
    notify(!active ? 'Código reativado.' : 'Código desativado.');
  }

  async function handleDeleteCourse(c: CourseRecord) {
    if (!window.confirm(`Remover a turma "${c.code} · ${c.term}" e seus materiais?`)) return;
    const res = await fetch(`/api/admin/courses?id=${encodeURIComponent(c.id)}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      notify('Erro ao remover turma.', true);
      return;
    }
    setCourses((prev) => prev.filter((item) => item.id !== c.id));
    setMaterials((prev) => prev.filter((m) => m.course_id !== c.id));
    if (selectedCourseId === c.id) setSelectedCourseId(null);
    if (editingCourseId === c.id) cancelEditCourse();
    notify('Turma removida.');
  }

  async function handleUploadMaterialFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !selectedCourseId) return;
    setUploading(true);
    notify('Enviando arquivo da turma...');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('courseId', selectedCourseId);
      const res = await fetch('/api/admin/course-materials/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || 'Erro no upload do arquivo.', true);
        return;
      }
      setMatForm((prev) => ({
        ...prev,
        file_path: data.file_path,
        file_name: data.file_name,
        title: prev.title || String(data.file_name),
      }));
      notify('Arquivo enviado! Clique em Salvar material para publicar na turma.');
    } finally {
      setUploading(false);
    }
  }

  async function handleSaveMaterial(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCourseId) return;
    const res = await fetch('/api/admin/course-materials', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: matForm.id || undefined,
        course_id: selectedCourseId,
        title: matForm.title,
        description: matForm.description,
        kind: matForm.kind,
        external_url: matForm.kind === 'link' ? matForm.external_url : null,
        file_path: matForm.kind === 'file' ? matForm.file_path : null,
        file_name: matForm.kind === 'file' ? matForm.file_name : null,
        sort_order: Number(matForm.sort_order) || 1,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || 'Erro ao salvar material.', true);
      return;
    }
    notify(matForm.id ? 'Material atualizado!' : 'Material adicionado à turma!');
    setMatForm(emptyMaterialForm());
    await refreshCoursesAndMaterials();
  }

  function startEditMaterial(m: CourseMaterialRecord) {
    setSelectedCourseId(m.course_id);
    setMatForm({
      id: m.id,
      title: m.title,
      description: m.description ?? '',
      kind: m.kind,
      external_url: m.external_url ?? '',
      file_path: m.file_path ?? '',
      file_name: m.file_name ?? '',
      sort_order: m.sort_order ?? 1,
    });
  }

  async function handleDeleteMaterial(m: CourseMaterialRecord) {
    if (!window.confirm(`Remover material "${m.title}"?`)) return;
    const res = await fetch(`/api/admin/course-materials?id=${encodeURIComponent(m.id)}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      notify('Erro ao remover material.', true);
      return;
    }
    setMaterials((prev) => prev.filter((item) => item.id !== m.id));
    if (matForm.id === m.id) setMatForm(emptyMaterialForm());
    notify('Material removido.');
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

  const selectedCourse = courses.find((c) => c.id === selectedCourseId) ?? null;
  const courseMaterials = materials.filter((m) => m.course_id === selectedCourseId);

  return (
    <div className="admin-section">
      <h3>{editingCourseId ? 'Editar turma' : 'Criar turma e código de acesso'}</h3>
      <form className="admin-form" onSubmit={handleSaveCourse}>
        {editingCourseId && (
          <div className="admin-edit-banner">
            <span>Editando turma: {courseForm.code} · {courseForm.term}</span>
            <button type="button" className="btn-outline" onClick={cancelEditCourse}>
              <X size={13} aria-hidden="true" />
              <span>Cancelar edição</span>
            </button>
          </div>
        )}
        <div className="admin-grid-2">
          <label>
            Disciplina (ex.: COE766)
            <input
              value={courseForm.code}
              onChange={(e) => setCourseForm({ ...courseForm, code: e.target.value })}
              required
            />
          </label>
          <label>
            Semestre (ex.: 2026.3)
            <input
              value={courseForm.term}
              onChange={(e) => setCourseForm({ ...courseForm, term: e.target.value })}
              required
            />
          </label>
          <label>
            Nome da disciplina
            <input
              value={courseForm.title}
              onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
              required
            />
          </label>
          <label>
            Código de acesso
            <input
              value={courseForm.join_code}
              onChange={(e) => setCourseForm({ ...courseForm, join_code: e.target.value })}
              required
            />
          </label>
        </div>
        <label>
          Descrição / Ementa da turma (exibida aos alunos)
          <textarea
            rows={2}
            value={courseForm.description}
            onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
          />
        </label>
        <label>
          Avisos / Recados importantes da turma
          <textarea
            rows={2}
            value={courseForm.announcements}
            onChange={(e) => setCourseForm({ ...courseForm, announcements: e.target.value })}
          />
        </label>
        <button type="submit" className="btn-primary-link">
          <Plus size={14} aria-hidden="true" />
          <span>{editingCourseId ? 'Salvar turma' : 'Criar turma'}</span>
        </button>
      </form>

      <div className="records" style={{ marginTop: 22 }}>
        {courses.length === 0 ? (
          <p>Nenhuma turma cadastrada ainda.</p>
        ) : (
          courses.map((c) => (
            <article key={c.id} className="admin-item-row">
              <div>
                <small>
                  {c.code} · {c.term} · {c.active ? 'Ativo' : 'Desativado'}
                </small>
                <h2 style={{ fontSize: 15 }}>
                  {c.title} · Código: <code>{c.join_code}</code>
                </h2>
                {c.description && <p style={{ margin: '4px 0 0', fontSize: 12 }}>{c.description}</p>}
              </div>
              <div className="admin-item-actions">
                <button
                  type="button"
                  className={`btn-outline ${selectedCourseId === c.id ? 'active-choice' : ''}`}
                  onClick={() => {
                    setSelectedCourseId(c.id);
                    setMatForm(emptyMaterialForm());
                  }}
                >
                  <FolderOpen size={13} aria-hidden="true" />
                  <span>Materiais</span>
                </button>
                <button type="button" className="btn-outline" onClick={() => startEditCourse(c)}>
                  <Pencil size={13} aria-hidden="true" />
                  <span>Editar</span>
                </button>
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => handleToggleCourse(c.id, c.active)}
                >
                  {c.active ? 'Desativar' : 'Reativar'}
                </button>
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => handleDeleteCourse(c)}
                  title="Remover turma"
                >
                  <Trash2 size={13} aria-hidden="true" />
                </button>
              </div>
            </article>
          ))
        )}
      </div>

      <h3 style={{ marginTop: 36 }}>Materiais da turma</h3>
      {!materialsReady ? (
        <div className="admin-status err">
          A tabela <code>course_materials</code> e o bucket <code>course-materials</code> ainda não
          foram criados no Supabase. Execute a <strong>seção 10</strong> do arquivo{' '}
          <code>supabase/schema.sql</code> no SQL Editor e recarregue esta página.
        </div>
      ) : !selectedCourse ? (
        <p>Crie ou selecione uma turma acima clicando em <strong>Materiais</strong>.</p>
      ) : (
        <div className="admin-material-card">
          <p style={{ margin: 0, fontSize: 13 }}>
            Turma selecionada: <strong>{selectedCourse.code} · {selectedCourse.term}</strong> ({selectedCourse.title})
          </p>

          <form className="admin-form" onSubmit={handleSaveMaterial} style={{ marginTop: 12 }}>
            <div className="admin-grid-3">
              <label>
                Tipo de material
                <select
                  value={matForm.kind}
                  onChange={(e) =>
                    setMatForm({ ...matForm, kind: e.target.value as 'file' | 'link' | 'note' })
                  }
                >
                  <option value="file">Arquivo (PDF, PPT, ZIP, código…)</option>
                  <option value="link">Link externo</option>
                  <option value="note">Texto / Aviso</option>
                </select>
              </label>
              <label>
                Título
                <input
                  value={matForm.title}
                  onChange={(e) => setMatForm({ ...matForm, title: e.target.value })}
                  required
                />
              </label>
              <label>
                Ordem
                <input
                  type="number"
                  value={matForm.sort_order}
                  onChange={(e) => setMatForm({ ...matForm, sort_order: Number(e.target.value) || 1 })}
                />
              </label>
            </div>

            <label>
              Descrição / Conteúdo do aviso
              <textarea
                rows={2}
                value={matForm.description}
                onChange={(e) => setMatForm({ ...matForm, description: e.target.value })}
              />
            </label>

            {matForm.kind === 'link' && (
              <label>
                URL externa
                <input
                  type="url"
                  placeholder="https://..."
                  value={matForm.external_url}
                  onChange={(e) => setMatForm({ ...matForm, external_url: e.target.value })}
                  required
                />
              </label>
            )}

            {matForm.kind === 'file' && (
              <div className="admin-upload-row">
                <label className="btn-outline" style={{ cursor: 'pointer' }}>
                  <Upload size={14} aria-hidden="true" />
                  <span>{uploading ? 'Enviando...' : 'Enviar arquivo (até 20 MB)'}</span>
                  <input
                    type="file"
                    onChange={handleUploadMaterialFile}
                    disabled={uploading}
                    hidden
                  />
                </label>
                {matForm.file_name && (
                  <small style={{ color: '#6e8618' }}>Anexado: {matForm.file_name}</small>
                )}
              </div>
            )}

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="submit"
                className="btn-primary-link"
                disabled={matForm.kind === 'file' && !matForm.file_path}
              >
                <Plus size={14} aria-hidden="true" />
                <span>{matForm.id ? 'Salvar alterações' : 'Adicionar material'}</span>
              </button>
              {matForm.id && (
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => setMatForm(emptyMaterialForm())}
                >
                  Cancelar edição
                </button>
              )}
            </div>
          </form>

          <div className="records" style={{ marginTop: 16 }}>
            {courseMaterials.length === 0 ? (
              <p>Nenhum material cadastrado nesta turma ainda.</p>
            ) : (
              courseMaterials.map((m) => (
                <article key={m.id} className="admin-item-row">
                  <div>
                    <small style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      {m.kind === 'file' ? (
                        <FileText size={12} aria-hidden="true" />
                      ) : m.kind === 'link' ? (
                        <Link2 size={12} aria-hidden="true" />
                      ) : (
                        <StickyNote size={12} aria-hidden="true" />
                      )}
                      {m.kind === 'file' ? 'ARQUIVO' : m.kind === 'link' ? 'LINK' : 'TEXTO'} · ordem{' '}
                      {m.sort_order}
                    </small>
                    <h2 style={{ fontSize: 15 }}>{m.title}</h2>
                    {m.description && <p style={{ margin: 0, fontSize: 12 }}>{m.description}</p>}
                  </div>
                  <div className="admin-item-actions">
                    <button
                      type="button"
                      className="btn-outline"
                      onClick={() => startEditMaterial(m)}
                    >
                      <Pencil size={13} aria-hidden="true" />
                      <span>Editar</span>
                    </button>
                    <button
                      type="button"
                      className="btn-outline"
                      onClick={() => handleDeleteMaterial(m)}
                    >
                      <Trash2 size={13} aria-hidden="true" />
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        </div>
      )}

      <h3 style={{ marginTop: 36 }}>Perfis cadastrados</h3>
      <div className="records">
        {users.length === 0 ? (
          <p>Nenhum usuário encontrado.</p>
        ) : (
          users.map((u) => (
            <article key={u.id} className="admin-item-row">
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
  );
}
