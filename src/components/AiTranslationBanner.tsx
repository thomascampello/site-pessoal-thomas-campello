import { AI_NOTICE_TEXT, isAiTranslatedLocale } from '@/lib/i18n';
import type { Dictionary } from '@/lib/i18n';
import type { Locale } from '@/lib/types';

interface AiTranslationBannerProps {
  locale: Locale;
  dict: Dictionary;
}

export function AiTranslationBanner({ locale, dict }: AiTranslationBannerProps) {
  if (!isAiTranslatedLocale(locale)) {
    return null;
  }

  const chosenText = AI_NOTICE_TEXT[locale];

  return (
    <aside className="ai-banner" role="note" aria-label={dict.aiBanner.badge}>
      <div className="ai-banner-primary">
        <span className="ai-banner-badge">{dict.aiBanner.badge}</span>
        <span>{chosenText}</span>
      </div>
      <div className="ai-banner-secondary">
        <span lang="pt-BR" dir="ltr">
          <strong>{dict.aiBanner.ptLabel}:</strong> {AI_NOTICE_TEXT.pt}
        </span>
        <span lang="en" dir="ltr">
          <strong>{dict.aiBanner.enLabel}:</strong> {AI_NOTICE_TEXT.en}
        </span>
      </div>
    </aside>
  );
}