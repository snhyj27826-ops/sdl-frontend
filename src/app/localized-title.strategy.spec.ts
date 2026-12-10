import { TestBed } from '@angular/core/testing';
import { Meta, Title } from '@angular/platform-browser';
import { Route, RouterStateSnapshot } from '@angular/router';
import { TranslateService, provideTranslateService } from '@ngx-translate/core';

import { LocalizedTitleStrategy } from './localized-title.strategy';
import { routes } from './app.routes';

describe('LocalizedTitleStrategy', () => {
  let strategy: LocalizedTitleStrategy;
  let translate: TranslateService;
  let title: Title;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [LocalizedTitleStrategy, provideTranslateService()],
    });
    strategy = TestBed.inject(LocalizedTitleStrategy);
    translate = TestBed.inject(TranslateService);
    title = TestBed.inject(Title);
    translate.setTranslation('en', {
      PAGE_NEWS: 'News',
      PAGE_DESC_HOME: 'Party',
      PAGE_DESC_NEWS: 'Latest news',
    });
    translate.setTranslation('mk', {
      PAGE_NEWS: 'Вести',
      PAGE_DESC_HOME: 'Партија',
      PAGE_DESC_NEWS: 'Најнови вести',
    });
    translate.use('en');
  });

  it('translates the route title key and re-translates on language change', () => {
    spyOn(strategy, 'buildTitle').and.returnValue('PAGE_NEWS');
    strategy.updateTitle({} as RouterStateSnapshot);
    expect(title.getTitle()).toBe('News');

    translate.use('mk');
    expect(title.getTitle()).toBe('Вести');
  });

  it('leaves the title alone for routes without one', () => {
    title.setTitle('unchanged');
    spyOn(strategy, 'buildTitle').and.returnValue(undefined);
    strategy.updateTitle({} as RouterStateSnapshot);
    expect(title.getTitle()).toBe('unchanged');
  });

  it('ignores language changes before the first navigation', () => {
    title.setTitle('unchanged');
    translate.use('mk');
    expect(title.getTitle()).toBe('unchanged');
  });

  /** A router state whose deepest route carries `data`. */
  const state = (url: string, data: Record<string, unknown>) =>
    ({
      url,
      root: { data: {}, firstChild: { data, firstChild: null } },
    }) as unknown as RouterStateSnapshot;

  afterEach(() => {
    document.head.querySelector('link[rel="canonical"]')?.remove();
    TestBed.inject(Meta).removeTag("name='robots'");
  });

  it('sets the description and canonical link, in the current language', () => {
    const meta = TestBed.inject(Meta);
    spyOn(strategy, 'buildTitle').and.returnValue('PAGE_NEWS');
    strategy.updateTitle(state('/news?page=2', { description: 'PAGE_DESC_NEWS' }));
    expect(meta.getTag("name='description'")?.content).toBe('Latest news');
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      'https://sdl.org.mk/news',
    );

    translate.use('mk');
    expect(meta.getTag("name='description'")?.content).toBe('Најнови вести');

    strategy.updateTitle(state('/about', {}));
    expect(meta.getTag("name='description'")?.content).toBe('Партија');
  });

  it('keeps noindex pages out of search results', () => {
    const meta = TestBed.inject(Meta);
    spyOn(strategy, 'buildTitle').and.returnValue(undefined);
    strategy.updateTitle(state('/agenda', { noindex: true }));
    expect(meta.getTag("name='robots'")?.content).toBe('noindex');
    expect(document.head.querySelector('link[rel="canonical"]')).toBeNull();

    strategy.updateTitle(state('/news', {}));
    expect(meta.getTag("name='robots'")).toBeNull();
  });

  it('gives every page a description or keeps it out of search results', () => {
    const missing: string[] = [];
    const visit = (list: Route[], prefix: string, inherited: Record<string, unknown>) => {
      for (const route of list) {
        const path = [prefix, route.path].filter(Boolean).join('/');
        const data = { ...inherited, ...route.data };
        if (route.children) {
          visit(route.children, path, data);
        } else if (!route.redirectTo && !data['noindex']) {
          const key = data['description'] as string | undefined;
          if (!key?.startsWith('PAGE_DESC_')) missing.push(`/${path}`);
        }
      }
    };
    visit(routes, '', {});
    expect(missing).toEqual([]);
  });
});
