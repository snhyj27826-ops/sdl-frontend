import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { of, throwError } from 'rxjs';

import { HomeComponent } from './home.component';
import { NewsService } from '@src/app/website/news/news.service';
import { HeroSliderComponent } from '@src/app/shared/components/hero-slider/hero-slider.component';
import { NewsArticle } from '@src/app/website/news/news.models';

@Component({ selector: 'app-hero-slider', standalone: true, template: '' })
class MockHeroSlider {}

describe('HomeComponent edge cases', () => {
  let news: jasmine.SpyObj<NewsService>;

  const create = (
    articles = of({
      data: [] as NewsArticle[],
      meta: { pagination: { page: 1, pageSize: 4, pageCount: 1, total: 0 } },
    }),
  ) => {
    news = jasmine.createSpyObj('NewsService', ['getArticles', 'getMediaUrl']);
    news.getArticles.and.returnValue(articles);
    TestBed.configureTestingModule({
      imports: [HomeComponent, TranslateModule.forRoot()],
      providers: [provideRouter([]), { provide: NewsService, useValue: news }],
    }).overrideComponent(HomeComponent, {
      remove: { imports: [HeroSliderComponent] },
      add: { imports: [MockHeroSlider] },
    });
    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    return fixture.componentInstance;
  };

  it('shows four videos', () => {
    expect(create().featuredVideos.length).toBe(4);
  });

  it('clears featured news when loading fails', () => {
    spyOn(console, 'error');
    const component = create(throwError(() => new Error('down')));
    expect(component.featuredNews()).toEqual([]);
    expect(console.error).toHaveBeenCalled();
  });

  it('reloads on language change', () => {
    create();
    TestBed.inject(TranslateService).use('mk');
    expect(news.getArticles).toHaveBeenCalledTimes(2);
  });

  it('falls back to the placeholder cover image', () => {
    const component = create();
    news.getMediaUrl.and.returnValue('');
    expect(component.getNewsCoverImage({} as NewsArticle)).toBe(
      'assets/images/news-placeholder.svg',
    );
    news.getMediaUrl.and.returnValue('https://cms/a.jpg');
    expect(component.getNewsCoverImage({} as NewsArticle)).toBe('https://cms/a.jpg');
  });
});
