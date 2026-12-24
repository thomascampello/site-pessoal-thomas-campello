import type { LocalizedText } from '@/lib/types';

export function makeLocalized(pt: string, en: string, existing?: LocalizedText): LocalizedText {
  const safePt = pt;
  const safeEn = en || pt;
  if (existing) {
    return {
      ...existing,
      pt: safePt,
      en: safeEn,
      zh: existing.pt === safePt && existing.en === safeEn ? existing.zh : existing.zh || safeEn,
      hi: existing.pt === safePt && existing.en === safeEn ? existing.hi : existing.hi || safeEn,
      es: existing.pt === safePt && existing.en === safeEn ? existing.es : existing.es || safePt,
      ar: existing.pt === safePt && existing.en === safeEn ? existing.ar : existing.ar || safeEn,
      fr: existing.pt === safePt && existing.en === safeEn ? existing.fr : existing.fr || safeEn,
    };
  }
  return {
    pt: safePt,
    en: safeEn,
    zh: safeEn,
    hi: safeEn,
    es: safePt,
    ar: safeEn,
    fr: safeEn,
  };
}

export type NotifyFn = (msg: string, isError?: boolean) => void;
