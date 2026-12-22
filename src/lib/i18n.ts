import type { Locale, LocalizedText } from '@/lib/types';

import pt from '@/messages/pt.json';
import en from '@/messages/en.json';
import zh from '@/messages/zh.json';
import hi from '@/messages/hi.json';
import es from '@/messages/es.json';
import ar from '@/messages/ar.json';
import fr from '@/messages/fr.json';

export const LOCALES: readonly Locale[] = ['pt', 'en', 'zh', 'hi', 'es', 'ar', 'fr'];

export const AI_TRANSLATED_LOCALES: readonly Locale[] = ['zh', 'hi', 'es', 'ar', 'fr'];

export interface LocaleMeta {
  code: Locale;
  label: string;
  short: string;
  htmlLang: string;
  dir: 'ltr' | 'rtl';
  aiTranslated: boolean;
}

export const LOCALE_META: Record<Locale, LocaleMeta> = {
  pt: { code: 'pt', label: 'Português', short: 'PT', htmlLang: 'pt-BR', dir: 'ltr', aiTranslated: false },
  en: { code: 'en', label: 'English', short: 'EN', htmlLang: 'en', dir: 'ltr', aiTranslated: false },
  zh: { code: 'zh', label: '中文', short: 'ZH', htmlLang: 'zh-Hans', dir: 'ltr', aiTranslated: true },
  hi: { code: 'hi', label: 'हिन्दी', short: 'HI', htmlLang: 'hi', dir: 'ltr', aiTranslated: true },
  es: { code: 'es', label: 'Español', short: 'ES', htmlLang: 'es', dir: 'ltr', aiTranslated: true },
  ar: { code: 'ar', label: 'العربية', short: 'AR', htmlLang: 'ar', dir: 'rtl', aiTranslated: true },
  fr: { code: 'fr', label: 'Français', short: 'FR', htmlLang: 'fr', dir: 'ltr', aiTranslated: true },
};

export const AI_NOTICE_TEXT: Record<Exclude<Locale, 'pt' | 'en'>, string> & { pt: string; en: string } = {
  pt: 'Esta página foi traduzida automaticamente por inteligência artificial e pode conter erros de tradução.',
  en: 'This page was automatically translated by artificial intelligence and may contain translation errors.',
  zh: '本页面由人工智能自动翻译，可能存在翻译错误。',
  hi: 'यह पृष्ठ कृत्रिम बुद्धिमत्ता (AI) द्वारा स्वचालित रूप से अनुवादित किया गया है और इसमें अनुवाद संबंधी त्रुटियां हो सकती हैं।',
  es: 'Esta página fue traducida automáticamente por inteligencia artificial y puede contener errores de traducción.',
  ar: 'تمت ترجمة هذه الصفحة تلقائيًا بواسطة الذكاء الاصطناعي وقد تحتوي على أخطاء في الترجمة.',
  fr: 'Cette page a été traduite automatiquement par intelligence artificielle et peut contenir des erreurs de traduction.',
};

export type Dictionary = typeof pt;

const DICTIONARIES: Record<Locale, Dictionary> = {
  pt,
  en,
  zh,
  hi,
  es,
  ar,
  fr,
};

export function isValidLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

export function isAiTranslatedLocale(locale: Locale): boolean {
  return (AI_TRANSLATED_LOCALES as readonly string[]).includes(locale);
}

export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale] ?? DICTIONARIES.pt;
}

export function pickText(text: LocalizedText, locale: Locale): string {
  return text[locale] || text.pt || text.en;
}
