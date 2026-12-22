'use client';

import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Sidebar } from '@/components/Sidebar';
import { LOCALE_META } from '@/lib/i18n';
import type { Dictionary } from '@/lib/i18n';
import type { AuthUser, Locale } from '@/lib/types';

interface SiteShellProps {
  locale: Locale;
  dict: Dictionary;
  banner: React.ReactNode;
  children: React.ReactNode;
}

const STAGE1_USER: AuthUser | null = null;

export function SiteShell({ locale, dict, banner, children }: SiteShellProps) {
  const [desktopOpen, setDesktopOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 768px)');
    const sync = () => {
      setIsMobile(mq.matches);
      if (mq.matches) {
        setMobileOpen(false);
      }
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const isOpen = isMobile ? mobileOpen : desktopOpen;
  const contentDir = LOCALE_META[locale].dir;

  function handleToggle() {
    if (window.matchMedia('(max-width: 768px)').matches) {
      setMobileOpen((prev) => !prev);
    } else {
      setDesktopOpen((prev) => !prev);
    }
  }

  function handleNavigate() {
    if (window.matchMedia('(max-width: 768px)').matches) {
      setMobileOpen(false);
    }
  }

  const shellClasses = [
    'shell',
    desktopOpen ? 'desktop-open' : '',
    mobileOpen ? 'mobile-open' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={shellClasses}>
      <button
        type="button"
        className="open-btn"
        onClick={handleToggle}
        aria-label={isOpen ? dict.site.closeMenu : dict.site.openMenu}
        aria-expanded={isOpen}
        aria-controls="sidebar"
      >
        {isOpen ? <X size={24} strokeWidth={2.2} aria-hidden="true" /> : <Menu size={24} strokeWidth={2.2} aria-hidden="true" />}
      </button>

      <Sidebar
        locale={locale}
        dict={dict}
        user={STAGE1_USER}
        onNavigate={handleNavigate}
      />

      <button
        type="button"
        className="sidebar-backdrop"
        aria-label={dict.site.closeMenu}
        onClick={() => setMobileOpen(false)}
      />

      <main className="content" id="content" dir={contentDir}>
        {banner}
        {children}
      </main>
    </div>
  );
}
