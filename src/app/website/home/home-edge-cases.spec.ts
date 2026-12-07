import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslateService, provideTranslateService } from '@ngx-translate/core';
import { of, throwError } from 'rxjs';

import { HomeComponent } from './home.component';
import { NewsService } from '@src/app/website/news/news.service';
import { HeroSliderComponent } from '@src/app/shared/components/hero-slider/hero-slider.component';
import { NewsArticle } from '@src/app/website/news/news.models';
import { HttpService } from '@src/app/services/http.service';
import { PublicVideo, VideoPage } from '@src/app/website/videos/videos.models';

const homeVideos = (count: number): PublicVideo[] =>
  Array.from({ length: count }, (_, i) => ({
    _id: `v${i}`,
    title: `Video ${i}`,
    url: `https://youtu.be/video${i}`,
    source: 'youtube',
    externalId: `videoid000${i}`,
    category: 'interview',
    createdAt: '2026-12-01T10:00:00.000Z',
  }));

@Component({ selector: 'app-hero-slider', standalone: true, template: '' })
class MockHeroSlider {}

describe('HomeComponent edge cases', () => {
  let news: jasmine.SpyObj<NewsService>;
  let http: jasmine.SpyObj<HttpService>;

  const create = (
    articles = of({
      data: [] as NewsArticle[],
      meta: { pagination: { page: 1, pageSize: 4, pageCount: 1, total: 0 } },
    }),
  ) => {
    news = jasmine.createSpyObj('NewsService', ['getArticles', 'getMediaUrl']);
    news.getArticles.and.returnValue(articles);
    TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [
        provideTranslateService(),
        provideRouter([]),
        { provide: NewsService, useValue: news },
        { provide: HttpService, useValue: http },
      ],
    }).overrideComponent(HomeComponent, {
      remove: { imports: [HeroSliderComponent] },
      add: { imports: [MockHeroSlider] },
    });
    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    return fixture.componentInstance;
  };

  beforeEach(() => {
    http = jasmine.createSpyObj('HttpService', ['getVideos']);
    http.getVideos.and.returnValue(of<VideoPage>({ data: homeVideos(4), total: 9, hasMore: true }));
  });

  it('asks for the newest four videos and shows them', () => {
    const component = create();
    expect(http.getVideos).toHaveBeenCalledWith({ limit: 4 });
    expect(component.featuredVideos().length).toBe(4);
  });

  it('hides the videos section when there are none or loading fails', () => {
    http.getVideos.and.returnValue(of<VideoPage>({ data: [], total: 0, hasMore: false }));
    expect(create().featuredVideos()).toEqual([]);

    TestBed.resetTestingModule();
    http.getVideos.and.returnValue(throwError(() => new Error('offline')));
    expect(create().featuredVideos()).toEqual([]);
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
