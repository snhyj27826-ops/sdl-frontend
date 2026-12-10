/// <reference types="jasmine" />

import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TranslateService, provideTranslateService } from '@ngx-translate/core';
import { env } from '@src/environment';
import { NewsArticle, NewsPage } from './news.models';
import { NewsService } from './news.service';

describe('NewsService', () => {
  let service: NewsService;
  let httpMock: HttpTestingController;
  let translate: TranslateService;
  const newsUrl = `${env.backendUrl}/${env.backendPrefix}/news`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideTranslateService(), provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(NewsService);
    httpMock = TestBed.inject(HttpTestingController);
    translate = TestBed.inject(TranslateService);
  });

  afterEach(() => httpMock.verify());

  describe('getArticles', () => {
    it('asks sdl-backend for one page in the current language', () => {
      translate.use('sr');
      const page: NewsPage = {
        data: [],
        meta: { pagination: { page: 2, pageSize: 4, pageCount: 3, total: 9 } },
      };
      let result: NewsPage | undefined;
      service.getArticles(2, 4, 'press').subscribe((r) => (result = r));

      const req = httpMock.expectOne((r) => r.url === newsUrl);
      expect(req.request.params.get('page')).toBe('2');
      expect(req.request.params.get('pageSize')).toBe('4');
      expect(req.request.params.get('category')).toBe('press');
      expect(req.request.params.get('locale')).toBe('sr');
      req.flush(page);
      expect(result).toEqual(page);
    });

    it('leaves out the category for "all" and defaults to Macedonian', () => {
      service.getArticles(1, 6, 'all').subscribe();
      const req = httpMock.expectOne((r) => r.url === newsUrl);
      expect(req.request.params.has('category')).toBeFalse();
      expect(req.request.params.get('locale')).toBe('mk');
      req.flush({ data: [], meta: {} });

      service.getArticles(1, 6, undefined, 'en').subscribe();
      expect(httpMock.expectOne((r) => r.url === newsUrl).request.params.get('locale')).toBe('en');
    });

    it('passes errors on to the page', () => {
      let failed = false;
      service.getArticles().subscribe({ error: () => (failed = true) });
      httpMock
        .expectOne((r) => r.url === newsUrl)
        .flush('boom', { status: 500, statusText: 'Server Error' });
      expect(failed).toBeTrue();
    });
  });

  describe('getArticleBySlug', () => {
    it('returns the article', () => {
      let result: NewsArticle | null = null;
      service.getArticleBySlug('prv kongres', 'en').subscribe((r) => (result = r));
      const req = httpMock.expectOne((r) => r.url === `${newsUrl}/prv%20kongres`);
      expect(req.request.params.get('locale')).toBe('en');
      req.flush({ id: '1', slug: 'prv-kongres', title: 'First' });
      expect(result!.title).toBe('First');
    });

    it('returns null when there is no such article, logging only real errors', () => {
      spyOn(console, 'error');
      const results: unknown[] = [];
      service.getArticleBySlug('a').subscribe((r) => results.push(r));
      httpMock
        .expectOne((r) => r.url === `${newsUrl}/a`)
        .flush('x', { status: 404, statusText: 'Not Found' });
      expect(console.error).not.toHaveBeenCalled();

      service.getArticleBySlug('b').subscribe((r) => results.push(r));
      httpMock
        .expectOne((r) => r.url === `${newsUrl}/b`)
        .flush('x', { status: 500, statusText: 'Server Error' });
      expect(console.error).toHaveBeenCalled();
      expect(results).toEqual([null, null]);
    });
  });

  describe('getMediaUrl', () => {
    const image = {
      url: '/uploads/news/a.jpg',
      thumb: '/uploads/news/a-small.jpg',
      width: 1,
      height: 1,
    };

    it('builds the address of the large or small picture', () => {
      expect(service.getMediaUrl(image)).toBe(`${env.backendUrl}/uploads/news/a.jpg`);
      expect(service.getMediaUrl(image, true)).toBe(`${env.backendUrl}/uploads/news/a-small.jpg`);
      // A picture without a small version uses the large one.
      expect(service.getMediaUrl({ ...image, thumb: '' }, true)).toBe(
        `${env.backendUrl}/uploads/news/a.jpg`,
      );
    });

    it('keeps full addresses and returns "" without a picture', () => {
      expect(service.getMediaUrl({ ...image, url: 'https://x.mk/a.jpg' })).toBe(
        'https://x.mk/a.jpg',
      );
      expect(service.getMediaUrl({ ...image, url: 'data:image/png;base64,AA' })).toBe(
        'data:image/png;base64,AA',
      );
      expect(service.getMediaUrl(null)).toBe('');
      expect(service.getMediaUrl(undefined, true)).toBe('');
    });
  });
});
