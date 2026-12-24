-- ============================================================================
-- Schema do Site Pessoal de Thomas Moreira Campello (Supabase / PostgreSQL)
-- Execute este script uma unica vez no SQL Editor do painel do Supabase.
-- Ele e idempotente (pode ser executado novamente sem apagar dados existentes).
-- ============================================================================

create extension if not exists pgcrypto;

-- 1. Perfis de usuario (ligados ao Supabase Auth)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  role text not null default 'visitor' check (role in ('visitor', 'student', 'collaborator', 'admin')),
  created_at timestamptz not null default now()
);

-- Cria perfil automaticamente ao cadastrar novo usuario
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    'visitor'
  )
  on conflict (id) do update
  set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Helper para verificar admin nas politicas RLS (evita recursao)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- Helper para verificar acesso a PDFs privados sem expor public.profiles a anon em politicas de Storage
create or replace function public.has_paper_access()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role in ('student', 'collaborator', 'admin')
  );
$$;

-- 2. Configuracoes gerais do site (bio, metricas Scholar/OpenAlex, e-mail etc.)
create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- 3. Publicacoes (periodicos e congressos nacionais/internacionais)
create table if not exists public.publications (
  id text primary key,
  cite_key text not null,
  type text not null check (type in ('journal', 'conference')),
  scope text check (scope in ('national', 'international')),
  year integer not null,
  title text not null,
  authors jsonb not null default '[]'::jsonb,
  venue text not null,
  volume text,
  issue text,
  pages text,
  doi text,
  url text not null,
  open_access_url text,
  research_gate_url text,
  code_url text,
  preview_image_url text,
  private_pdf_path text,
  tags jsonb not null default '[]'::jsonb,
  summary jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 4. Itens de curriculo (formacao, experiencia, lideranca, premios)
create table if not exists public.career_items (
  id text primary key,
  section text not null check (section in ('education', 'experience', 'leadership', 'award')),
  period text not null,
  badge jsonb not null default '{}'::jsonb,
  title jsonb not null default '{}'::jsonb,
  institution jsonb not null default '{}'::jsonb,
  description jsonb not null default '{}'::jsonb,
  details jsonb,
  url text,
  sort_order integer not null default 0
);

-- 5. Turmas e matriculas por codigo
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  term text not null,
  title text not null,
  join_code text not null unique,
  active boolean not null default true,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.course_enrollments (
  user_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  enrolled_at timestamptz not null default now(),
  primary key (user_id, course_id)
);

-- 6. RPC segura para aluno resgatar codigo de turma
create or replace function public.redeem_class_code(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_course record;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  if p_code is null or trim(p_code) = '' then
    return jsonb_build_object('ok', false, 'error', 'empty_code');
  end if;

  select id, code, title, term
    into v_course
  from public.courses
  where upper(trim(join_code)) = upper(trim(p_code))
    and active = true
    and (expires_at is null or expires_at > now())
  limit 1;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'invalid_or_expired_code');
  end if;

  insert into public.course_enrollments (user_id, course_id)
  values (v_uid, v_course.id)
  on conflict (user_id, course_id) do nothing;

  -- Promove apenas visitante para student (nunca rebaixa collaborator ou admin)
  update public.profiles
  set role = 'student'
  where id = v_uid
    and role = 'visitor';

  return jsonb_build_object(
    'ok', true,
    'course_code', v_course.code,
    'course_title', v_course.title,
    'term', v_course.term
  );
end;
$$;

grant execute on function public.redeem_class_code(text) to authenticated;

-- 7. Habilitar Row Level Security (RLS) em todas as tabelas
alter table public.profiles enable row level security;
alter table public.site_settings enable row level security;
alter table public.publications enable row level security;
alter table public.career_items enable row level security;
alter table public.courses enable row level security;
alter table public.course_enrollments enable row level security;

-- Politicas: profiles
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_update_admin" on public.profiles;
create policy "profiles_update_admin"
  on public.profiles for update
  using (public.is_admin())
  with check (public.is_admin());

-- Politicas: site_settings
drop policy if exists "site_settings_public_read" on public.site_settings;
create policy "site_settings_public_read"
  on public.site_settings for select
  using (true);

drop policy if exists "site_settings_admin_all" on public.site_settings;
create policy "site_settings_admin_all"
  on public.site_settings for all
  using (public.is_admin())
  with check (public.is_admin());

-- Politicas: publications
drop policy if exists "publications_public_read" on public.publications;
create policy "publications_public_read"
  on public.publications for select
  using (true);

drop policy if exists "publications_admin_all" on public.publications;
create policy "publications_admin_all"
  on public.publications for all
  using (public.is_admin())
  with check (public.is_admin());

-- Politicas: career_items
drop policy if exists "career_items_public_read" on public.career_items;
create policy "career_items_public_read"
  on public.career_items for select
  using (true);

drop policy if exists "career_items_admin_all" on public.career_items;
create policy "career_items_admin_all"
  on public.career_items for all
  using (public.is_admin())
  with check (public.is_admin());

-- Politicas: courses
drop policy if exists "courses_admin_all" on public.courses;
create policy "courses_admin_all"
  on public.courses for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "courses_enrolled_read" on public.courses;
create policy "courses_enrolled_read"
  on public.courses for select
  using (
    exists (
      select 1 from public.course_enrollments ce
      where ce.course_id = courses.id and ce.user_id = auth.uid()
    )
  );

-- Politicas: course_enrollments
drop policy if exists "enrollments_select_own_or_admin" on public.course_enrollments;
create policy "enrollments_select_own_or_admin"
  on public.course_enrollments for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "enrollments_admin_all" on public.course_enrollments;
create policy "enrollments_admin_all"
  on public.course_enrollments for all
  using (public.is_admin())
  with check (public.is_admin());

-- 8. Storage buckets (previews publicos da 1a pagina e PDFs privados)
insert into storage.buckets (id, name, public)
values ('publication-previews', 'publication-previews', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('private-papers', 'private-papers', false)
on conflict (id) do nothing;

-- Politicas de Storage: publication-previews (leitura publica, escrita admin)
drop policy if exists "previews_public_read" on storage.objects;
create policy "previews_public_read"
  on storage.objects for select
  using (bucket_id = 'publication-previews');

drop policy if exists "previews_admin_write" on storage.objects;
create policy "previews_admin_write"
  on storage.objects for insert
  with check (bucket_id = 'publication-previews' and public.is_admin());

drop policy if exists "previews_admin_update" on storage.objects;
create policy "previews_admin_update"
  on storage.objects for update
  using (bucket_id = 'publication-previews' and public.is_admin())
  with check (bucket_id = 'publication-previews' and public.is_admin());

drop policy if exists "previews_admin_delete" on storage.objects;
create policy "previews_admin_delete"
  on storage.objects for delete
  using (bucket_id = 'publication-previews' and public.is_admin());

-- Politicas de Storage: private-papers (leitura para student/collaborator/admin, escrita admin)
drop policy if exists "private_papers_role_read" on storage.objects;
create policy "private_papers_role_read"
  on storage.objects for select
  using (
    bucket_id = 'private-papers'
    and public.has_paper_access()
  );

drop policy if exists "private_papers_admin_write" on storage.objects;
create policy "private_papers_admin_write"
  on storage.objects for insert
  with check (bucket_id = 'private-papers' and public.is_admin());

drop policy if exists "private_papers_admin_delete" on storage.objects;
create policy "private_papers_admin_delete"
  on storage.objects for delete
  using (bucket_id = 'private-papers' and public.is_admin());

-- 9. Permissoes SQL explicitas (necessario em projetos Supabase sem grants automaticos em public)
grant usage on schema public to anon, authenticated, service_role;

grant select on table public.site_settings, public.publications, public.career_items to anon;

grant select, update on table public.profiles to authenticated;
grant select, insert, update, delete on table
  public.site_settings,
  public.publications,
  public.career_items,
  public.courses,
  public.course_enrollments
to authenticated;

grant all privileges on table
  public.profiles,
  public.site_settings,
  public.publications,
  public.career_items,
  public.courses,
  public.course_enrollments
to service_role;

grant execute on function public.is_admin(), public.has_paper_access() to anon, authenticated, service_role;
grant execute on function public.redeem_class_code(text) to authenticated, service_role;

-- 10. Descricoes/avisos de turmas e materiais de aula (arquivos privados, links e avisos)
alter table public.courses add column if not exists description text;
alter table public.courses add column if not exists announcements text;

create table if not exists public.course_materials (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  description text,
  kind text not null default 'file' check (kind in ('file', 'link', 'note')),
  external_url text,
  file_path text,
  file_name text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.course_materials enable row level security;

drop policy if exists "course_materials_admin_all" on public.course_materials;
create policy "course_materials_admin_all"
  on public.course_materials for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "course_materials_enrolled_read" on public.course_materials;
create policy "course_materials_enrolled_read"
  on public.course_materials for select
  using (
    exists (
      select 1 from public.course_enrollments ce
      where ce.course_id = course_materials.course_id and ce.user_id = auth.uid()
    )
  );

insert into storage.buckets (id, name, public)
values ('course-materials', 'course-materials', false)
on conflict (id) do nothing;

create or replace function public.can_read_course_material(p_object_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_course_id uuid;
begin
  if public.is_admin() then
    return true;
  end if;

  begin
    v_course_id := split_part(p_object_name, '/', 1)::uuid;
  exception when invalid_text_representation then
    return false;
  end;

  return exists (
    select 1
    from public.course_enrollments ce
    where ce.course_id = v_course_id
      and ce.user_id = auth.uid()
  );
end;
$$;

drop policy if exists "course_materials_storage_read" on storage.objects;
create policy "course_materials_storage_read"
  on storage.objects for select
  using (
    bucket_id = 'course-materials'
    and public.can_read_course_material(name)
  );

drop policy if exists "course_materials_storage_admin_write" on storage.objects;
create policy "course_materials_storage_admin_write"
  on storage.objects for insert
  with check (bucket_id = 'course-materials' and public.is_admin());

drop policy if exists "course_materials_storage_admin_delete" on storage.objects;
create policy "course_materials_storage_admin_delete"
  on storage.objects for delete
  using (bucket_id = 'course-materials' and public.is_admin());

grant select, insert, update, delete on table public.course_materials to authenticated;
grant all privileges on table public.course_materials to service_role;
grant execute on function public.can_read_course_material(text) to anon, authenticated, service_role;

-- 11. Suporte ao tipo 'chapter' (capitulo de livro) em public.publications
alter table public.publications drop constraint if exists publications_type_check;
alter table public.publications
  add constraint publications_type_check check (type in ('journal', 'conference', 'chapter'));
