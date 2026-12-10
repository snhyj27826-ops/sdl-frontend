import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { TranslateService, provideTranslateService } from '@ngx-translate/core';
import { of, throwError } from 'rxjs';

import { NewsService } from './news.service';
import { NewsComponent } from './news.component';
import { NewsDetailComponent } from './news-detail/news-detail.component';
import { NewsArticle, NewsPage } from './news.models';

const article = (overrides: Partial<NewsArticle> = {}): NewsArticle => ({
  id: '1',
  title: 'Title',
  slug: 'title',
  excerpt: '',
  content: '',
  category: 'general',
  author: 'СДЛ',
  publishedAt: '2025-01-01T00:00:00.000Z',
  coverImage: null,
  ...overrides,
});

const image = (url: string, width = 400, height = 300) => ({
  url,
  thumb: url.replace('.jpg', '-small.jpg'),
  width,
  height,
});

describe('NewsComponent edge cases', () => {
  let news: jasmine.SpyObj<NewsService>;

  const create = (
    response: unknown = {
      data: [article()],
      meta: { pagination: { page: 1, pageSize: 6, pageCount: 3, total: 14 } },
    },
  ) => {
    news = jasmine.createSpyObj('NewsService', ['getArticles', 'getMediaUrl']);
    news.getArticles.and.returnValue(of(response as NewsPage));
    TestBed.configureTestingModule({
      imports: [NewsComponent],
      providers: [
        provideTranslateService(),
        provideRouter([]),
        { provide: NewsService, useValue: news },
      ],
    });
    const fixture = TestBed.createComponent(NewsComponent);
    fixture.detectChanges();
    return fixture.componentInstance;
  };

  beforeEach(() => {
    spyOn(console, 'log');
    spyOn(window, 'scrollTo');
  });

  it('derives pages from the total when pageCount is missing', () => {
    const component = create({
      data: [],
      meta: { pagination: { page: 1, pageSize: 10, total: 23 } },
    });
    expect(component.totalPages).toBe(3);
    expect(component.getPagesArray()).toEqual([1, 2, 3]);
  });

  it('falls back to one page without pagination meta', () => {
    const component = create({ data: [article(), article({ id: '2' })] });
    expect(component.totalPages).toBe(1);
    expect(component.totalArticles).toBe(2);

    const empty = (TestBed.resetTestingModule(), create({}));
    expect(empty.articles).toEqual([]);
  });

  it('ignores out-of-range and current pages', () => {
    const component = create();
    for (const page of [0, 1, 4]) component.goToPage(page);
    expect(news.getArticles).toHaveBeenCalledTimes(1);
    expect(window.scrollTo).not.toHaveBeenCalled();

    component.goToPage(3);
    expect(news.getArticles).toHaveBeenCalledWith(3, 10, 'all');
    expect(window.scrollTo).toHaveBeenCalled();
  });

  it('does not reload when selecting the active category', () => {
    const component = create();
    component.setCategory('all');
    expect(news.getArticles).toHaveBeenCalledTimes(1);
  });

  it('reloads on language change', () => {
    create();
    TestBed.inject(TranslateService).use('mk');
    expect(news.getArticles).toHaveBeenCalledTimes(2);
  });

  it('uses the placeholder image for missing and broken covers', () => {
    const component = create();
    news.getMediaUrl.and.returnValue('');
    expect(component.getCoverImageUrl(article())).toBe(component.fallbackImage);
    news.getMediaUrl.and.returnValue('https://x/a.jpg');
    expect(component.getCoverImageUrl(article())).toBe('https://x/a.jpg');

    const img = document.createElement('img');
    img.src = 'https://x/broken.jpg';
    component.onImageError({ target: img } as unknown as Event);
    expect(img.src).toContain(component.fallbackImage);
  });

  it('navigates by id when an article has no slug', () => {
    const component = create();
    const navigate = spyOn(TestBed.inject(Router), 'navigate');
    component.navigateToArticle(article({ id: '42', slug: '' }));
    expect(navigate).toHaveBeenCalledWith(['/news', '42']);
  });
});

describe('NewsDetailComponent edge cases', () => {
  let news: jasmine.SpyObj<NewsService>;

  const create = (slug: string | null, result: unknown = of(article())) => {
    news = jasmine.createSpyObj('NewsService', ['getArticleBySlug', 'getMediaUrl']);
    news.getArticleBySlug.and.returnValue(result as never);
    news.getMediaUrl.and.callFake((m, thumb) => {
      const url = thumb ? m?.thumb : m?.url;
      return url ? `https://site${url}` : '';
    });
    TestBed.configureTestingModule({
      imports: [NewsDetailComponent],
      providers: [
        provideTranslateService(),
        provideRouter([]),
        { provide: NewsService, useValue: news },
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(convertToParamMap(slug ? { slug } : {})) },
        },
      ],
    });
    const fixture = TestBed.createComponent(NewsDetailComponent);
    fixture.detectChanges();
    return fixture.componentInstance;
  };

  beforeEach(() => spyOn(console, 'error'));

  it('shows not found without a slug', () => {
    const component = create(null);
    expect(component.notFound).toBeTrue();
    expect(news.getArticleBySlug).not.toHaveBeenCalled();
  });

  it('reloads the article on language change', () => {
    create('title');
    TestBed.inject(TranslateService).use('sr');
    expect(news.getArticleBySlug).toHaveBeenCalledTimes(2);
  });

  it('builds gallery images in both sizes and skips unusable ones', () => {
    const component = create(
      'title',
      of(
        article({
          title: 'Story',
          gallery: [
            image('/a.jpg', 400, 300),
            image('', 10, 10),
            image('/zero.jpg', 0, 10),
            null as never,
          ],
        }),
      ),
    );
    expect(component.galleryImages).toEqual([
      {
        src: 'https://site/a.jpg',
        thumb: 'https://site/a-small.jpg',
        alt: 'Story',
        lgSize: '400-300',
      },
    ]);
    expect(news.getMediaUrl).toHaveBeenCalledWith(jasmine.anything(), true);
  });

  it('has no gallery when the article has none', () => {
    expect(create('title').galleryImages).toEqual([]);
  });

  it('formats resource titles for YouTube, plain and invalid URLs', () => {
    const component = create(
      'title',
      of(
        article({
          externalLinks: [
            'https://youtu.be/dQw4w9WgXcQ',
            'https://www.example.com/',
            'https://www.example.com/docs/a.pdf',
            'not a url',
          ],
        }),
      ),
    );
    expect(component.resourceLinks.map((l) => l.displayTitle)).toEqual([
      'YouTube Video',
      'example.com',
      'example.com/docs/a.pdf',
      'not a url',
    ]);
    expect(component.resourceLinks[0].embedUrl).toBeDefined();
  });

  it('handles cover images, image errors and empty content', () => {
    const component = create('title');
    expect(component.getCoverImageUrl(article())).toBe(component.fallbackImage);
    expect(component.getCoverImageUrl(article({ coverImage: image('/c.jpg') }))).toBe(
      'https://site/c.jpg',
    );
    expect(component.getParagraphs(undefined)).toEqual([]);

    const img = document.createElement('img');
    img.src = 'https://x/broken.jpg';
    component.onImageError({ target: img } as unknown as Event);
    expect(img.src).toContain(component.fallbackImage);
  });

  it('clears previous state when an article disappears', () => {
    const component = create(
      'title',
      throwError(() => new Error('x')),
    );
    expect(component.resourceLinks).toEqual([]);
    expect(component.galleryImages).toEqual([]);
  });
});
