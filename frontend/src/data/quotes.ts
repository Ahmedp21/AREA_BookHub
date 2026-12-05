export type QuoteLanguage = 'en' | 'ar';

export interface QuoteItem {
  id: string;
  text: string;
  author: string;
  work: string;
  lang: QuoteLanguage;
  source?: string;
  verified: boolean;
}

const cache: Partial<Record<QuoteLanguage, QuoteItem[]>> = {};

/**
 * Lazy-loads the quote library for the requested language so initial paint is never blocked.
 */
export async function loadQuotes(lang: QuoteLanguage): Promise<QuoteItem[]> {
  if (cache[lang]) {
    return cache[lang]!;
  }

  const mod =
    lang === 'ar'
      ? await import('./quotes/ar.json')
      : await import('./quotes/en.json');

  const items = (mod.default ?? mod) as QuoteItem[];
  cache[lang] = items;
  return items;
}
