'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronDown, ExternalLink, Globe, LogOut, User } from 'lucide-react';
import { LOCALES, LOCALE_META } from '@/lib/i18n';
import type { Dictionary } from '@/lib/i18n';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import type { AuthUser, Locale, UserRole } from '@/lib/types';

interface SidebarProps {
  locale: Locale;
  dict: Dictionary;
  user: AuthUser | null;
  onNavigate?: () => void;
}

type SubmenuId = 'curriculum' | 'publications' | null;

const ROLE_GATED_ITEMS: { id: 'materials' | 'adminPanel'; allowedRoles: UserRole[]; path: string }[] = [
  { id: 'materials', allowedRoles: ['student', 'admin'], path: '/materiais' },
  { id: 'adminPanel', allowedRoles: ['admin'], path: '/admin' },
];

function getUserInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Sidebar({ locale, dict, user, onNavigate }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const currentRole: UserRole = user?.role ?? 'visitor';

  const isCurriculumRoute = pathname.startsWith(`/${locale}/curriculo`);
  const isPublicationsRoute = pathname.startsWith(`/${locale}/publicacoes`);

  const [openMenu, setOpenMenu] = useState<SubmenuId>(() => {
    if (isCurriculumRoute) return 'curriculum';
    if (isPublicationsRoute) return 'publications';
    return null;
  });

  useEffect(() => {
    if (pathname.startsWith(`/${locale}/curriculo`)) {
      setOpenMenu('curriculum');
    } else if (pathname.startsWith(`/${locale}/publicacoes`)) {
      setOpenMenu('publications');
    } else {
      setOpenMenu(null);
    }
  }, [pathname, locale]);

  const isCurriculumLeafActive =
    pathname === `/${locale}/curriculo/formacao` ||
    pathname === `/${locale}/curriculo/experiencia`;

  const isPublicationsLeafActive =
    pathname === `/${locale}/publicacoes/todas` ||
    pathname === `/${locale}/publicacoes/periodicos` ||
    pathname === `/${locale}/publicacoes/congressos`;

  const isCurriculumActive = isCurriculumRoute;
  const isPublicationsActive = isPublicationsRoute;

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

  function handleParentLinkClick(menu: Exclude<SubmenuId, null>) {
    setOpenMenu(menu);
    onNavigate?.();
  }

  function handleSubmenuLinkClick() {
    onNavigate?.();
  }

  async function handleSignOut() {
    const supabase = createBrowserSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setOpenMenu(null);
    router.push(`/${locale}`);
    router.refresh();
    onNavigate?.();
  }

  const isHome = pathname === `/${locale}` || pathname === `/${locale}/`;
  const profileEyebrow = dict.sidebar.profileLabel.replace(/\s*[:：]\s*$/, '');

  return (
    <aside className="sidebar" id="sidebar" aria-label={dict.sidebar.profileLabel}>
      <div className="sidebar-header">
        <div className={`sidebar-account-card role-${currentRole}`}>
          <div className={`sidebar-avatar role-${currentRole}`} aria-hidden="true">
            {user ? getUserInitials(user.name) : <User size={15} />}
          </div>
          <div className="sidebar-account-info">
            {user ? (
              <span className="sidebar-account-name" title={user.name}>
                {user.name}
              </span>
            ) : (
              <span className="sidebar-account-eyebrow">{profileEyebrow}</span>
            )}
            <div className="sidebar-account-meta">
              <span className={`sidebar-role-badge role-${currentRole}`}>
                <span className="sidebar-role-dot" aria-hidden="true" />
                <span>{roleLabelMap[currentRole]}</span>
              </span>
              {user ? (
                <button
                  type="button"
                  className="sidebar-signout-btn"
                  onClick={handleSignOut}
                  title={user.email}
                >
                  <LogOut size={11} aria-hidden="true" />
                  <span>{dict.sidebar.signOut}</span>
                </button>
              ) : (
                <Link
                  href={`/${locale}/login`}
                  className="sidebar-login-link"
                  onClick={handleTopLinkClick}
                >
                  {dict.sidebar.signIn}
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      <nav className="sidebar-nav" aria-label={dict.sidebar.home}>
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

          <li
            className={[
              'sidebar-has-submenu',
              isCurriculumActive ? 'active' : '',
              isCurriculumLeafActive && openMenu === 'curriculum' ? 'has-active-child' : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            <div className="sidebar-parent-row">
              <Link
                href={`/${locale}/curriculo`}
                className="sidebar-parent-link"
                onClick={() => handleParentLinkClick('curriculum')}
              >
                {dict.sidebar.curriculum}
              </Link>
              <button
                type="button"
                className="sidebar-chevron-btn"
                aria-label={dict.sidebar.curriculum}
                aria-expanded={openMenu === 'curriculum'}
                onClick={() =>
                  setOpenMenu((cur) => (cur === 'curriculum' ? null : 'curriculum'))
                }
              >
                <ChevronDown
                  className={`sidebar-chevron ${openMenu === 'curriculum' ? 'rotate' : ''}`}
                  aria-hidden="true"
                />
              </button>
            </div>
            <div
              className={`sidebar-submenu-wrap ${openMenu === 'curriculum' ? 'open' : ''}`}
              aria-hidden={openMenu !== 'curriculum'}
            >
              <ul className="sidebar-submenu">
                <li className={pathname === `/${locale}/curriculo/formacao` ? 'active' : ''}>
                  <Link
                    href={`/${locale}/curriculo/formacao`}
                    tabIndex={openMenu === 'curriculum' ? 0 : -1}
                    onClick={handleSubmenuLinkClick}
                  >
                    {dict.sidebar.education}
                  </Link>
                </li>
                <li className={pathname === `/${locale}/curriculo/experiencia` ? 'active' : ''}>
                  <Link
                    href={`/${locale}/curriculo/experiencia`}
                    tabIndex={openMenu === 'curriculum' ? 0 : -1}
                    onClick={handleSubmenuLinkClick}
                  >
                    {dict.sidebar.experience}
                  </Link>
                </li>
                <li>
                  <a
                    href="https://lattes.cnpq.br/4506049431058805"
                    target="_blank"
                    rel="noreferrer"
                    tabIndex={openMenu === 'curriculum' ? 0 : -1}
                    onClick={handleSubmenuLinkClick}
                  >
                    <span>{dict.sidebar.lattes}</span>
                    <ExternalLink className="sidebar-external-icon" aria-hidden="true" />
                  </a>
                </li>
              </ul>
            </div>
          </li>

          <li
            className={[
              'sidebar-has-submenu',
              isPublicationsActive ? 'active' : '',
              isPublicationsLeafActive && openMenu === 'publications' ? 'has-active-child' : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            <div className="sidebar-parent-row">
              <Link
                href={`/${locale}/publicacoes`}
                className="sidebar-parent-link"
                onClick={() => handleParentLinkClick('publications')}
              >
                {dict.sidebar.publications}
              </Link>
              <button
                type="button"
                className="sidebar-chevron-btn"
                aria-label={dict.sidebar.publications}
                aria-expanded={openMenu === 'publications'}
                onClick={() =>
                  setOpenMenu((cur) => (cur === 'publications' ? null : 'publications'))
                }
              >
                <ChevronDown
                  className={`sidebar-chevron ${openMenu === 'publications' ? 'rotate' : ''}`}
                  aria-hidden="true"
                />
              </button>
            </div>
            <div
              className={`sidebar-submenu-wrap ${openMenu === 'publications' ? 'open' : ''}`}
              aria-hidden={openMenu !== 'publications'}
            >
              <ul className="sidebar-submenu">
                <li className={pathname === `/${locale}/publicacoes/todas` ? 'active' : ''}>
                  <Link
                    href={`/${locale}/publicacoes/todas`}
                    tabIndex={openMenu === 'publications' ? 0 : -1}
                    onClick={handleSubmenuLinkClick}
                  >
                    {dict.sidebar.allPublications}
                  </Link>
                </li>
                <li className={pathname === `/${locale}/publicacoes/periodicos` ? 'active' : ''}>
                  <Link
                    href={`/${locale}/publicacoes/periodicos`}
                    tabIndex={openMenu === 'publications' ? 0 : -1}
                    onClick={handleSubmenuLinkClick}
                  >
                    {dict.sidebar.journals}
                  </Link>
                </li>
                <li className={pathname === `/${locale}/publicacoes/congressos` ? 'active' : ''}>
                  <Link
                    href={`/${locale}/publicacoes/congressos`}
                    tabIndex={openMenu === 'publications' ? 0 : -1}
                    onClick={handleSubmenuLinkClick}
                  >
                    {dict.sidebar.conferences}
                  </Link>
                </li>
              </ul>
            </div>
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

          {ROLE_GATED_ITEMS.filter((item) => item.allowedRoles.includes(currentRole)).map(
            (item) => (
              <li
                key={item.id}
                className={pathname === `/${locale}${item.path}` ? 'active' : ''}
              >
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

          {!user && (
            <li className={pathname === `/${locale}/login` ? 'active' : ''}>
              <Link href={`/${locale}/login`} onClick={handleTopLinkClick}>
                {dict.sidebar.login}
              </Link>
            </li>
          )}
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
