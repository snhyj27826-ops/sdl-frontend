import {
  hasLanguagePrefix,
  isLanguage,
  languageBaseHref,
  languageFromPath,
  localizePath,
  stripLanguage,
} from './language';

describe('language addresses', () => {
  it('reads the language from the address prefix', () => {
    expect(languageFromPath('/')).toBe('mk');
    expect(languageFromPath('/news')).toBe('mk');
    expect(languageFromPath('/sr')).toBe('sr');
    expect(languageFromPath('/sr/')).toBe('sr');
    expect(languageFromPath('/en/news?page=2')).toBe('en');
    // Only whole segments count.
    expect(languageFromPath('/srpska-istorija')).toBe('mk');
    expect(languageFromPath('/mk/news')).toBe('mk');
    expect(hasLanguagePrefix('/sr/news')).toBeTrue();
    expect(hasLanguagePrefix('/news')).toBeFalse();
  });

  it('moves a page between languages', () => {
    expect(localizePath('/news', 'sr')).toBe('/sr/news');
    expect(localizePath('/', 'en')).toBe('/en/');
    expect(localizePath('/sr/news?page=2#top', 'mk')).toBe('/news?page=2#top');
    expect(localizePath('/sr/news', 'en')).toBe('/en/news');
    expect(stripLanguage('/en')).toBe('/');
    expect(stripLanguage('/en?x=1')).toBe('/?x=1');
  });

  it('gives each language its router base', () => {
    expect(languageBaseHref('mk')).toBe('/');
    expect(languageBaseHref('sr')).toBe('/sr/');
    expect(isLanguage('en')).toBeTrue();
    expect(isLanguage('de')).toBeFalse();
  });
});
