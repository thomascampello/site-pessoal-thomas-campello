'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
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

type TopItemId =
  | 'home'
  | 'profile'
  | 'curriculum'
  | 'publications'
  | 'research'
  | 'projects'
  | 'materials'
  | 'adminPanel'
  | 'contact'
  | 'login';

const ROLE_GATED_PREVIEW_ITEMS: { id: 'materials' | 'adminPanel'; allowedRoles: UserRole[]; path: string }[] = [
  { id: 'materials', allowedRoles: ['student', 'admin'], path: '/materiais' },
  { id: 'adminPanel', allowedRoles: ['admin'], path: '/admin' },
];

export function Sidebar({ locale, dict, user, onNavigate }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const currentRole: UserRole = user?.role ?? 'visitor';

  const isCurriculumRoute = pathname.startsWith(`/${locale}/curriculo`);
  const isPublicationsRoute = pathname.startsWith(`/${locale}/publicacoes`);

  const routeTopItem: TopItemId = (() => {
    if (pathname === `/${locale}` || pathname === `/${locale}/`) return 'home';
    if (pathname === `/${locale}/perfil`) return 'profile';
    if (isCurriculumRoute) return 'curriculum';
    if (isPublicationsRoute) return 'publications';
    if (pathname === `/${locale}/pesquisa`) return 'research';
    if (pathname === `/${locale}/projetos`) return 'projects';
    if (pathname === `/${locale}/materiais`) return 'materials';
    if (pathname === `/${locale}/admin`) return 'adminPanel';
    if (pathname === `/${locale}/contato`) return 'contact';
    if (pathname === `/${locale}/login`) return 'login';
    return 'home';
  })();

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

  // Immediately highlight clicked submenu toggle (Currículo/Publicações) and clear previous item
  const activeTopItem: TopItemId = openMenu ?? routeTopItem;

  const isCurriculumLeafActive =
    openMenu === 'curriculum' &&
    (pathname === `/${locale}/curriculo/formacao` ||
      pathname === `/${locale}/curriculo/experiencia`);

  const isPublicationsLeafActive =
    openMenu === 'publications' &&
    (pathname === `/${locale}/publicacoes` ||
      pathname === `/${locale}/publicacoes/periodicos` ||
      pathname === `/${locale}/publicacoes/congressos`);

  const navRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [bar, setBar] = useState<{ top: number; height: number; visible: boolean }>({
    top: 0,
    height: 0,
    visible: false,
  });

  const updateBar = useCallback(() => {
    const nav = navRef.current;
    if (!nav) return;
    const target =
      nav.querySelector<HTMLElement>('[data-active-target="leaf"]') ??
      nav.querySelector<HTMLElement>('[data-active-target="top"]');
    if (!target) {
      setBar((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      return;
    }
    const navRect = nav.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const nextTop = targetRect.top - navRect.top;
    const nextHeight = targetRect.height;
    setBar((prev) => {
      if (
        prev.visible &&
        Math.abs(prev.top - nextTop) < 0.5 &&
        Math.abs(prev.height - nextHeight) < 0.5
      ) {
        return prev;
      }
      return { top: nextTop, height: nextHeight, visible: true };
    });
  }, []);

  useLayoutEffect(() => {
    updateBar();
  }, [pathname, openMenu, locale, currentRole, updateBar]);

  useEffect(() => {
    const nav = navRef.current;
    const list = listRef.current;
    if (!nav || !list) return;

    const ro = new ResizeObserver(() => {
      updateBar();
    });
    ro.observe(list);

    const handleTransitionEnd = (event: TransitionEvent) => {
      if (event.propertyName === 'grid-template-rows') {
        updateBar();
      }
    };
    nav.addEventListener('transitionend', handleTransitionEnd);
    window.addEventListener('resize', updateBar);

    return () => {
      ro.disconnect();
      nav.removeEventListener('transitionend', handleTransitionEnd);
      window.removeEventListener('resize', updateBar);
    };
  }, [updateBar]);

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

  return (
    <aside className="sidebar" id="sidebar" aria-label={dict.sidebar.profileLabel}>
      <div className="sidebar-header">
        <span className="sidebar-profile-label">{dict.sidebar.profileLabel}</span>
        <div className="sidebar-status">
          <span className="role-pill">{user ? user.name : roleLabelMap[currentRole]}</span>
          <Link href={`/${locale}/login`} className="sidebar-login-link" onClick={handleTopLinkClick}>
            {dict.sidebar.signIn}
          </Link>
        </div>
      </div>

      <nav className="sidebar-nav" ref={navRef} aria-label={dict.sidebar.home}>
        <span
          className="sidebar-active-bar"
          aria-hidden="true"
          style={{
            transform: `translateY(${bar.top}px)`,
            height: `${bar.height}px`,
            opacity: bar.visible ? 1 : 0,
          }}
        />
        <ul ref={listRef}>
          <li className={activeTopItem === 'home' ? 'active' : ''}>
            <Link
              href={`/${locale}`}
              data-active-target={activeTopItem === 'home' ? 'top' : undefined}
              onClick={handleTopLinkClick}
            >
              {dict.sidebar.home}
            </Link>
          </li>
          <li className={activeTopItem === 'profile' ? 'active' : ''}>
            <Link
              href={`/${locale}/perfil`}
              data-active-target={activeTopItem === 'profile' ? 'top' : undefined}
              onClick={handleTopLinkClick}
            >
              {dict.sidebar.profile}
            </Link>
          </li>

          <li
            className={[
              activeTopItem === 'curriculum' ? 'active' : '',
              isCurriculumLeafActive ? 'has-active-child' : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            <button
              type="button"
              className="sidebar-toggle"
              aria-expanded={openMenu === 'curriculum'}
              data-active-target={activeTopItem === 'curriculum' ? 'top' : undefined}
              onClick={() => setOpenMenu((cur) => (cur === 'curriculum' ? null : 'curriculum'))}
            >
              <span>{dict.sidebar.curriculum}</span>
              <ChevronDown
                className={`sidebar-chevron ${openMenu === 'curriculum' ? 'rotate' : ''}`}
                aria-hidden="true"
              />
            </button>
            <div
              className={`sidebar-submenu-wrap ${openMenu === 'curriculum' ? 'open' : ''}`}
              aria-hidden={openMenu !== 'curriculum'}
            >
              <ul className="sidebar-submenu">
                <li className={pathname === `/${locale}/curriculo/formacao` ? 'active' : ''}>
                  <Link
                    href={`/${locale}/curriculo/formacao`}
                    tabIndex={openMenu === 'curriculum' ? 0 : -1}
                    data-active-target={
                      openMenu === 'curriculum' && pathname === `/${locale}/curriculo/formacao`
                        ? 'leaf'
                        : undefined
                    }
                    onClick={handleSubmenuLinkClick}
                  >
                    {dict.sidebar.education}
                  </Link>
                </li>
                <li className={pathname === `/${locale}/curriculo/experiencia` ? 'active' : ''}>
                  <Link
                    href={`/${locale}/curriculo/experiencia`}
                    tabIndex={openMenu === 'curriculum' ? 0 : -1}
                    data-active-target={
                      openMenu === 'curriculum' && pathname === `/${locale}/curriculo/experiencia`
                        ? 'leaf'
                        : undefined
                    }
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
              activeTopItem === 'publications' ? 'active' : '',
              isPublicationsLeafActive ? 'has-active-child' : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            <button
              type="button"
              className="sidebar-toggle"
              aria-expanded={openMenu === 'publications'}
              data-active-target={activeTopItem === 'publications' ? 'top' : undefined}
              onClick={() => setOpenMenu((cur) => (cur === 'publications' ? null : 'publications'))}
            >
              <span>{dict.sidebar.publications}</span>
              <ChevronDown
                className={`sidebar-chevron ${openMenu === 'publications' ? 'rotate' : ''}`}
                aria-hidden="true"
              />
            </button>
            <div
              className={`sidebar-submenu-wrap ${openMenu === 'publications' ? 'open' : ''}`}
              aria-hidden={openMenu !== 'publications'}
            >
              <ul className="sidebar-submenu">
                <li className={pathname === `/${locale}/publicacoes` ? 'active' : ''}>
                  <Link
                    href={`/${locale}/publicacoes`}
                    tabIndex={openMenu === 'publications' ? 0 : -1}
                    data-active-target={
                      openMenu === 'publications' && pathname === `/${locale}/publicacoes`
                        ? 'leaf'
                        : undefined
                    }
                    onClick={handleSubmenuLinkClick}
                  >
                    {dict.sidebar.allPublications}
                  </Link>
                </li>
                <li className={pathname === `/${locale}/publicacoes/periodicos` ? 'active' : ''}>
                  <Link
                    href={`/${locale}/publicacoes/periodicos`}
                    tabIndex={openMenu === 'publications' ? 0 : -1}
                    data-active-target={
                      openMenu === 'publications' && pathname === `/${locale}/publicacoes/periodicos`
                        ? 'leaf'
                        : undefined
                    }
                    onClick={handleSubmenuLinkClick}
                  >
                    {dict.sidebar.journals}
                  </Link>
                </li>
                <li className={pathname === `/${locale}/publicacoes/congressos` ? 'active' : ''}>
                  <Link
                    href={`/${locale}/publicacoes/congressos`}
                    tabIndex={openMenu === 'publications' ? 0 : -1}
                    data-active-target={
                      openMenu === 'publications' && pathname === `/${locale}/publicacoes/congressos`
                        ? 'leaf'
                        : undefined
                    }
                    onClick={handleSubmenuLinkClick}
                  >
                    {dict.sidebar.conferences}
                  </Link>
                </li>
              </ul>
            </div>
          </li>

          <li className={activeTopItem === 'research' ? 'active' : ''}>
            <Link
              href={`/${locale}/pesquisa`}
              data-active-target={activeTopItem === 'research' ? 'top' : undefined}
              onClick={handleTopLinkClick}
            >
              {dict.sidebar.research}
            </Link>
          </li>
          <li className={activeTopItem === 'projects' ? 'active' : ''}>
            <Link
              href={`/${locale}/projetos`}
              data-active-target={activeTopItem === 'projects' ? 'top' : undefined}
              onClick={handleTopLinkClick}
            >
              {dict.sidebar.projects}
            </Link>
          </li>

          {ROLE_GATED_PREVIEW_ITEMS.filter((item) => item.allowedRoles.includes(currentRole)).map(
            (item) => (
              <li key={item.id} className={activeTopItem === item.id ? 'active' : ''}>
                <Link
                  href={`/${locale}${item.path}`}
                  data-active-target={activeTopItem === item.id ? 'top' : undefined}
                  onClick={handleTopLinkClick}
                >
                  {item.id === 'materials' ? dict.sidebar.materials : dict.sidebar.adminPanel}
                </Link>
              </li>
            )
          )}

          <li className={activeTopItem === 'contact' ? 'active' : ''}>
            <Link
              href={`/${locale}/contato`}
              data-active-target={activeTopItem === 'contact' ? 'top' : undefined}
              onClick={handleTopLinkClick}
            >
              {dict.sidebar.contact}
            </Link>
          </li>
          <li className={activeTopItem === 'login' ? 'active' : ''}>
            <Link
              href={`/${locale}/login`}
              data-active-target={activeTopItem === 'login' ? 'top' : undefined}
              onClick={handleTopLinkClick}
            >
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
