import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { TranslateService, provideTranslateService } from '@ngx-translate/core';
import { of, throwError } from 'rxjs';

import { NewsService } from './news.service';
import { NewsComponent } from './news.component';
import { NewsDetailComponent } from './news-detail/news-detail.component';
import { NewsArticle, StrapiListResponse } from './news.models';
import { env } from '@src/environment';

const article = (overrides: Partial<NewsArticle> = {}): NewsArticle => ({
  id: 1,
  title: 'Title',
  slug: 'title',
  excerpt: '',
  content: '',
  publishedAt: '2025-01-01T00:00:00.000Z',
  ...overrides,
});

describe('NewsService edge cases', () => {
  let service: NewsService;
  let httpMock: HttpTestingController;
  const articlesUrl = `${env.strapiUrl}/api/articles`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideTranslateService(), provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(NewsService);
    httpMock = TestBed.inject(HttpTestingController);
    spyOn(console, 'error');
  });

  afterEach(() => httpMock.verify());

  const expectArticles = () => httpMock.expectOne((r) => r.url === articlesUrl);

  it('filters by category, uses a custom locale and falls back to English', () => {
    service.getArticles(2, 4, 'press', 'sr').subscribe();
    let req = expectArticles();
    expect(req.request.params.get('filters[category][$eq]')).toBe('press');
    expect(req.request.params.get('locale')).toBe('sr');
    expect(req.request.params.get('pagination[page]')).toBe('2');
    req.flush({ data: [] });

    service.getArticles(1, 6, 'all').subscribe();
    req = expectArticles();
    expect(req.request.params.has('filters[category][$eq]')).toBeFalse();
    expect(req.request.params.get('locale')).toBe('en');
    req.flush({ data: [] });
  });

  it('builds pagination meta when Strapi omits it and tolerates a missing data array', () => {
    let result: StrapiListResponse<NewsArticle> | undefined;
    service.getArticles(1, 2).subscribe((r) => (result = r));
    expectArticles().flush({ data: [{ id: 1 }, { id: 2 }, { id: 3 }] });
    expect(result?.meta?.pagination).toEqual({ page: 1, pageSize: 2, pageCount: 2, total: 3 });

    service.getArticles(1, 2).subscribe((r) => (result = r));
    expectArticles().flush({});
    expect(result?.data).toEqual([]);
    expect(result?.meta?.pagination?.pageCount).toBe(1);
  });

  it('rethrows list errors', () => {
    let failed = false;
    service.getArticles().subscribe({ error: () => (failed = true) });
    expectArticles().flush('boom', { status: 500, statusText: 'Server Error' });
    expect(failed).toBeTrue();
    expect(console.error).toHaveBeenCalled();
  });

  it('normalizes defaults, nested media and the different external link shapes', () => {
    let result: NewsArticle[] = [];
    service.getArticles().subscribe((r) => (result = r.data));
    expectArticles().flush({
      data: [
        {
          id: 7,
          createdAt: '2024-01-01',
          coverImage: { data: { id: 3, attributes: { url: '/c.jpg' } } },
          imageGallery: { data: [{ id: 4, attributes: { url: '/g.jpg' } }, { url: '/plain.jpg' }] },
          externalResources: [
            ' https://a.com ',
            { url: 'https://b.com' },
            { link: 'https://c.com' },
            {},
          ],
        },
        { id: 8, attributes: { title: 'Attr', resources: ' https://single.com ' } },
        { id: 9, externalLinks: 'not-an-array-but-blank   '.slice(0, 0) },
        null,
      ],
    });

    const [first, second, third, fourth] = result;
    expect(first).toEqual(
      jasmine.objectContaining({
        documentId: '7',
        title: '',
        category: 'general',
        author: 'SDL Team',
        isFeatured: false,
        publishedAt: '2024-01-01',
        coverImage: jasmine.objectContaining({ id: 3, url: '/c.jpg' }),
        externalLinks: ['https://a.com', 'https://b.com', 'https://c.com'],
      }),
    );
    expect(first.imageGallery as unknown).toEqual([
      jasmine.objectContaining({ id: 4, url: '/g.jpg' }),
      { url: '/plain.jpg' },
    ]);
    expect(second.title).toBe('Attr');
    expect(second.externalLinks).toEqual(['https://single.com']);
    expect(third.externalLinks).toEqual([]);
    expect(fourth).toBeNull();
  });

  it('returns null when a slug lookup fails', () => {
    let result: NewsArticle | null | undefined;
    service.getArticleBySlug('x').subscribe((r) => (result = r));
    expectArticles().flush('err', { status: 500, statusText: 'Server Error' });
    expect(result).toBeNull();
  });

  describe('getArticleById', () => {
    it('normalizes the article', () => {
      let result: NewsArticle | null = null;
      service.getArticleById(5, 'mk').subscribe((r) => (result = r));
      const req = httpMock.expectOne((r) => r.url === `${articlesUrl}/5`);
      expect(req.request.params.get('locale')).toBe('mk');
      req.flush({ data: { id: 5, title: 'Five' } });
      expect(result!.title).toBe('Five');
    });

    it('returns null for empty responses and errors', () => {
      const results: unknown[] = [];
      service.getArticleById('a').subscribe((r) => results.push(r));
      httpMock.expectOne(`${articlesUrl}/a?populate=*&locale=en`).flush({});
      service.getArticleById('b').subscribe((r) => results.push(r));
      httpMock
        .expectOne(`${articlesUrl}/b?populate=*&locale=en`)
        .flush('err', { status: 404, statusText: 'Not Found' });
      expect(results).toEqual([null, null]);
    });
  });

  it('getMediaUrl handles every media shape', () => {
    expect(service.getMediaUrl('/a.jpg')).toBe(`${env.strapiUrl}/a.jpg`);
    expect(service.getMediaUrl('a.jpg')).toBe(`${env.strapiUrl}/a.jpg`);
    expect(service.getMediaUrl({ data: { url: '/d.jpg' } } as never)).toBe(
      `${env.strapiUrl}/d.jpg`,
    );
    expect(service.getMediaUrl({ data: { attributes: { url: '/da.jpg' } } } as never)).toBe(
      `${env.strapiUrl}/da.jpg`,
    );
    expect(service.getMediaUrl({ data: {} } as never)).toBe('');
    expect(service.getMediaUrl({ attributes: { url: '/at.jpg' } } as never)).toBe(
      `${env.strapiUrl}/at.jpg`,
    );
    expect(service.getMediaUrl({} as never)).toBe('');
    expect(service.getMediaUrl('data:image/png;base64,AA')).toBe('data:image/png;base64,AA');
    expect(service.getMediaUrl('http://x.com/a.jpg')).toBe('http://x.com/a.jpg');
  });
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
    news.getArticles.and.returnValue(of(response as StrapiListResponse<NewsArticle>));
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
      meta: { pagination: { page: 1, pageSize: 6, total: 13 } },
    });
    expect(component.totalPages).toBe(3);
    expect(component.getPagesArray()).toEqual([1, 2, 3]);
  });

  it('falls back to one page without pagination meta', () => {
    const component = create({ data: [article(), article({ id: 2 })] });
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
    expect(news.getArticles).toHaveBeenCalledWith(3, 6, 'all');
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
    component.navigateToArticle(article({ id: 42, slug: '' }));
    expect(navigate).toHaveBeenCalledWith(['/news', '42']);
  });
});

describe('NewsDetailComponent edge cases', () => {
  let news: jasmine.SpyObj<NewsService>;

  const create = (slug: string | null, result: unknown = of(article())) => {
    news = jasmine.createSpyObj('NewsService', ['getArticleBySlug', 'getMediaUrl']);
    news.getArticleBySlug.and.returnValue(result as never);
    news.getMediaUrl.and.callFake((m: any) => {
      const url = m?.url || m?.attributes?.url;
      return url ? `https://cms${url}` : '';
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

  it('builds gallery images from Strapi v4 attributes and skips unusable ones', () => {
    const component = create(
      'title',
      of(
        article({
          imageGallery: {
            data: [
              {
                attributes: {
                  url: '/v4.jpg',
                  width: 400,
                  height: 300,
                  alternativeText: 'Alt',
                  caption: 'Cap',
                },
              },
              { url: '/no-size.jpg' },
              { url: '', width: 10, height: 10 },
              { url: '/zero.jpg', width: 0, height: 10 },
            ],
          } as never,
        }),
      ),
    );
    expect(component.galleryImages).toEqual([
      {
        src: 'https://cms/v4.jpg',
        thumb: 'https://cms/v4.jpg',
        alt: 'Alt',
        caption: 'Cap',
        lgSize: '400-300',
      },
    ]);
    // No size, no URL, zero width.
    expect(console.error).toHaveBeenCalledTimes(3);
  });

  it('falls back to the article title for alt text and the media for thumbnails', () => {
    const component = create(
      'title',
      of(
        article({
          title: 'Story',
          imageGallery: [{ url: '/a.jpg', width: 10, height: 5 }] as never,
        }),
      ),
    );
    expect(component.galleryImages).toEqual([
      {
        src: 'https://cms/a.jpg',
        thumb: 'https://cms/a.jpg',
        alt: 'Story',
        caption: undefined,
        lgSize: '10-5',
      },
    ]);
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
    expect(component.getCoverImageUrl(article({ coverImage: { url: '/c.jpg' } as never }))).toBe(
      'https://cms/c.jpg',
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
