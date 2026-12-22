'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronDown, ExternalLink, Globe } from 'lucide-react';
import { LOCALES, LOCALE_META } from '@/lib/i18n';
import type { Dictionary } from '@/lib/i18n';
import type { AuthUser, Locale, UserRole } from '@/lib/types';

interface SidebarProps {
  locale: Locale;
  dict: Dictionary;
  user: AuthUser | null;
  onNavigate?: () => void;
}

type SubmenuId = 'curriculum' | 'publications' | null;

const ROLE_GATED_PREVIEW_ITEMS: { id: string; allowedRoles: UserRole[]; path: string }[] = [
  { id: 'materials', allowedRoles: ['student', 'admin'], path: '/materiais' },
  { id: 'adminPanel', allowedRoles: ['admin'], path: '/admin' },
];

export function Sidebar({ locale, dict, user, onNavigate }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const currentRole: UserRole = user?.role ?? 'visitor';

  const isCurriculumActive = pathname.startsWith(`/${locale}/curriculo`);
  const isPublicationsActive = pathname.startsWith(`/${locale}/publicacoes`);

  const [openMenu, setOpenMenu] = useState<SubmenuId>(() => {
    if (isCurriculumActive) return 'curriculum';
    if (isPublicationsActive) return 'publications';
    return null;
  });

  useEffect(() => {
    if (isCurriculumActive) setOpenMenu('curriculum');
    else if (isPublicationsActive) setOpenMenu('publications');
  }, [isCurriculumActive, isPublicationsActive]);

  const roleLabelMap: Record<UserRole, string> = {
    visitor: dict.sidebar.visitor,
    student: dict.sidebar.student,
    collaborator: dict.sidebar.collaborator,
    admin: dict.sidebar.admin,
  };

  function handleLocaleChange(nextLocale: Locale) {
    if (nextLocale === locale) return;
    const prefix = `/${locale}`;
    const rest = pathname.startsWith(prefix) ? pathname.slice(prefix.length) : '';
    router.push(`/${nextLocale}${rest}`);
    onNavigate?.();
  }

  function handleTopLinkClick() {
    setOpenMenu(null);
    onNavigate?.();
  }

  function handleSubmenuLinkClick() {
    onNavigate?.();
  }

  const isHome = pathname === `/${locale}` || pathname === `/${locale}/`;

  return (
    <aside className="sidebar" id="sidebar" aria-label={dict.sidebar.brandName}>
      <div className="sidebar-header">
        <Link href={`/${locale}`} className="sidebar-brand" onClick={handleTopLinkClick}>
          <strong>{dict.sidebar.brandName}</strong>
          <span>{dict.sidebar.brandSub}</span>
        </Link>
        <div className="sidebar-status">
          <span className="role-pill">{user ? user.name : roleLabelMap[currentRole]}</span>
          <Link href={`/${locale}/login`} className="sidebar-login-link" onClick={handleTopLinkClick}>
            {dict.sidebar.signIn}
          </Link>
        </div>
      </div>

      <nav className="sidebar-nav" aria-label={dict.sidebar.brandName}>
        <ul>
          <li className={isHome ? 'active' : ''}>
            <Link href={`/${locale}`} onClick={handleTopLinkClick}>
              {dict.sidebar.home}
            </Link>
          </li>
          <li className={pathname === `/${locale}/perfil` ? 'active' : ''}>
            <Link href={`/${locale}/perfil`} onClick={handleTopLinkClick}>
              {dict.sidebar.profile}
            </Link>
          </li>

          <li className={isCurriculumActive ? 'active' : ''}>
            <button
              type="button"
              className="sidebar-toggle"
              aria-expanded={openMenu === 'curriculum'}
              onClick={() => setOpenMenu((cur) => (cur === 'curriculum' ? null : 'curriculum'))}
            >
              <span>{dict.sidebar.curriculum}</span>
              <ChevronDown
                className={`sidebar-chevron ${openMenu === 'curriculum' ? 'rotate' : ''}`}
                aria-hidden="true"
              />
            </button>
            {openMenu === 'curriculum' && (
              <ul className="sidebar-submenu">
                <li className={pathname === `/${locale}/curriculo/formacao` ? 'active' : ''}>
                  <Link href={`/${locale}/curriculo/formacao`} onClick={handleSubmenuLinkClick}>
                    {dict.sidebar.education}
                  </Link>
                </li>
                <li className={pathname === `/${locale}/curriculo/experiencia` ? 'active' : ''}>
                  <Link href={`/${locale}/curriculo/experiencia`} onClick={handleSubmenuLinkClick}>
                    {dict.sidebar.experience}
                  </Link>
                </li>
                <li>
                  <a
                    href="https://lattes.cnpq.br/4506049431058805"
                    target="_blank"
                    rel="noreferrer"
                    onClick={handleSubmenuLinkClick}
                  >
                    <span>{dict.sidebar.lattes}</span>
                    <ExternalLink className="sidebar-external-icon" aria-hidden="true" />
                  </a>
                </li>
              </ul>
            )}
          </li>

          <li className={isPublicationsActive ? 'active' : ''}>
            <button
              type="button"
              className="sidebar-toggle"
              aria-expanded={openMenu === 'publications'}
              onClick={() => setOpenMenu((cur) => (cur === 'publications' ? null : 'publications'))}
            >
              <span>{dict.sidebar.publications}</span>
              <ChevronDown
                className={`sidebar-chevron ${openMenu === 'publications' ? 'rotate' : ''}`}
                aria-hidden="true"
              />
            </button>
            {openMenu === 'publications' && (
              <ul className="sidebar-submenu">
                <li className={pathname === `/${locale}/publicacoes` ? 'active' : ''}>
                  <Link href={`/${locale}/publicacoes`} onClick={handleSubmenuLinkClick}>
                    {dict.sidebar.allPublications}
                  </Link>
                </li>
                <li className={pathname === `/${locale}/publicacoes/periodicos` ? 'active' : ''}>
                  <Link href={`/${locale}/publicacoes/periodicos`} onClick={handleSubmenuLinkClick}>
                    {dict.sidebar.journals}
                  </Link>
                </li>
                <li className={pathname === `/${locale}/publicacoes/congressos` ? 'active' : ''}>
                  <Link href={`/${locale}/publicacoes/congressos`} onClick={handleSubmenuLinkClick}>
                    {dict.sidebar.conferences}
                  </Link>
                </li>
              </ul>
            )}
          </li>

          <li className={pathname === `/${locale}/pesquisa` ? 'active' : ''}>
            <Link href={`/${locale}/pesquisa`} onClick={handleTopLinkClick}>
              {dict.sidebar.research}
            </Link>
          </li>
          <li className={pathname === `/${locale}/projetos` ? 'active' : ''}>
            <Link href={`/${locale}/projetos`} onClick={handleTopLinkClick}>
              {dict.sidebar.projects}
            </Link>
          </li>

          {ROLE_GATED_PREVIEW_ITEMS.filter((item) => item.allowedRoles.includes(currentRole)).map(
            (item) => (
              <li key={item.id} className={pathname === `/${locale}${item.path}` ? 'active' : ''}>
                <Link href={`/${locale}${item.path}`} onClick={handleTopLinkClick}>
                  {item.id === 'materials' ? dict.sidebar.materials : dict.sidebar.adminPanel}
                </Link>
              </li>
            )
          )}

          <li className={pathname === `/${locale}/contato` ? 'active' : ''}>
            <Link href={`/${locale}/contato`} onClick={handleTopLinkClick}>
              {dict.sidebar.contact}
            </Link>
          </li>
          <li className={pathname === `/${locale}/login` ? 'active' : ''}>
            <Link href={`/${locale}/login`} onClick={handleTopLinkClick}>
              {dict.sidebar.login}
            </Link>
          </li>
        </ul>
      </nav>

      <div className="sidebar-footer">
        <label className="lang-label" htmlFor="locale-switcher">
          <Globe size={13} aria-hidden="true" />
          <span>{dict.sidebar.languageLabel}</span>
        </label>
        <select
          id="locale-switcher"
          className="lang-select"
          value={locale}
          onChange={(e) => handleLocaleChange(e.target.value as Locale)}
          aria-label={dict.sidebar.languageLabel}
        >
          {LOCALES.map((code) => (
            <option key={code} value={code}>
              {LOCALE_META[code].short} · {LOCALE_META[code].label}
            </option>
          ))}
        </select>
      </div>
    </aside>
  );
}
