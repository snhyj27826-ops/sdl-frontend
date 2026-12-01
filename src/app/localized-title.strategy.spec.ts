import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot } from '@angular/router';
import { TranslateService, provideTranslateService } from '@ngx-translate/core';

import { LocalizedTitleStrategy } from './localized-title.strategy';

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
    translate.setTranslation('en', { PAGE_NEWS: 'News' });
    translate.setTranslation('mk', { PAGE_NEWS: 'Вести' });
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
});
