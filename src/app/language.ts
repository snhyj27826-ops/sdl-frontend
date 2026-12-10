import { InjectionToken, inject } from '@angular/core';
import { PlatformLocation } from '@angular/common';

// The website's languages and their addresses. Macedonian, the default, keeps
// the plain addresses (/news); Serbian and English live under a prefix
// (/sr/news, /en/news). The language comes from the address alone, so search
// engines can index every language and links open in the language they show.

export const LANGUAGES = ['mk', 'sr', 'en'] as const;
export type Language = (typeof LANGUAGES)[number];
export const DEFAULT_LANGUAGE: Language = 'mk';

/** Remembers the visitor's choice; the server reads it (see server.ts). */
export const LANGUAGE_COOKIE = 'sdl_lang';

const PREFIXED = LANGUAGES.filter((lang) => lang !== DEFAULT_LANGUAGE);
const PREFIX = new RegExp(`^/(${PREFIXED.join('|')})(?=/|$|\\?|#)`);

export function isLanguage(value: unknown): value is Language {
  return (LANGUAGES as readonly unknown[]).includes(value);
}

/** The language of an address: /sr/news → sr, /news → mk. */
export function languageFromPath(path: string): Language {
  return (PREFIX.exec(path)?.[1] as Language | undefined) ?? DEFAULT_LANGUAGE;
}

/** Whether the address names its language (/sr/…, /en/…). */
export function hasLanguagePrefix(path: string): boolean {
  return PREFIX.test(path);
}

/** The address without its language prefix: /sr/news?page=2 → /news?page=2. */
export function stripLanguage(path: string): string {
  const rest = path.replace(PREFIX, '');
  return rest.startsWith('/') ? rest : `/${rest}`;
}

/** The same page in another language: (/news, sr) → /sr/news, (/, sr) → /sr/. */
export function localizePath(path: string, lang: Language): string {
  const plain = stripLanguage(path);
  return lang === DEFAULT_LANGUAGE ? plain : `/${lang}${plain}`;
}

/** Where the Angular router starts for a language: / or /sr/. */
export function languageBaseHref(lang: Language): string {
  return lang === DEFAULT_LANGUAGE ? '/' : `/${lang}/`;
}

/** The language of the page being shown, from its address (browser and server). */
export const CURRENT_LANGUAGE = new InjectionToken<Language>('CURRENT_LANGUAGE', {
  providedIn: 'root',
  factory: () => languageFromPath(inject(PlatformLocation).pathname),
});
