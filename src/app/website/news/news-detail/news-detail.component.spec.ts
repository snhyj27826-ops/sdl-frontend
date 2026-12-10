/// <reference types="jasmine" />

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import { TranslateService, provideTranslateService } from '@ngx-translate/core';
import { of, throwError } from 'rxjs';
import { NewsDetailComponent } from './news-detail.component';
import { NewsService } from '../news.service';
import { NewsArticle } from '../news.models';

describe('NewsDetailComponent', () => {
  let component: NewsDetailComponent;
  let fixture: ComponentFixture<NewsDetailComponent>;
  let newsServiceSpy: jasmine.SpyObj<NewsService>;
  let router: Router;

  const mockArticle: NewsArticle = {
    id: '1',
    title: 'Detailed Article Title',
    slug: 'detailed-article',
    excerpt: 'Detailed summary',
    content: 'First paragraph.\n\nSecond paragraph.',
    category: 'announcements',
    publishedAt: '2025-05-10T14:30:00.000Z',
    author: 'Chief Editor',
    coverImage: null,
    gallery: [
      {
        url: '/uploads/news/gallery.jpg',
        thumb: '/uploads/news/gallery-small.jpg',
        width: 1920,
        height: 1280,
      },
    ],
    externalLinks: ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'https://example.com/doc'],
  };

  beforeEach(async () => {
    newsServiceSpy = jasmine.createSpyObj('NewsService', ['getArticleBySlug', 'getMediaUrl']);
    newsServiceSpy.getArticleBySlug.and.returnValue(of(mockArticle));
    newsServiceSpy.getMediaUrl.and.returnValue('assets/images/news-placeholder.svg');

    await TestBed.configureTestingModule({
      imports: [NewsDetailComponent],
      providers: [
        provideTranslateService(),
        provideRouter([]),
        { provide: NewsService, useValue: newsServiceSpy },
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: of(convertToParamMap({ slug: 'detailed-article' })),
          },
        },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(NewsDetailComponent);
    component = fixture.componentInstance;
  });

  it('should create and load article data from route slug', () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
    expect(component.article).toEqual(mockArticle);
    expect(component.resourceLinks.length).toBe(2);
    expect(component.resourceLinks[0].isYoutube).toBe(true);
    expect(component.resourceLinks[0].youtubeId).toBe('dQw4w9WgXcQ');
    expect(component.resourceLinks[1].isYoutube).toBe(false);
    expect(component.galleryImages).toEqual([
      {
        src: 'assets/images/news-placeholder.svg',
        thumb: 'assets/images/news-placeholder.svg',
        alt: 'Detailed Article Title',
        lgSize: '1920-1280',
      },
    ]);
    expect(newsServiceSpy.getMediaUrl).toHaveBeenCalledWith(mockArticle.gallery![0]);
    expect(newsServiceSpy.getMediaUrl).toHaveBeenCalledWith(mockArticle.gallery![0], true);
    expect(component.loading).toBe(false);
    expect(component.notFound).toBe(false);
  });

  it('should split article content into distinct paragraphs', () => {
    const paragraphs = component.getParagraphs('Paragraph one\n\nParagraph two\n\nParagraph three');
    expect(paragraphs.length).toBe(3);
    expect(paragraphs[0]).toBe('Paragraph one');
    expect(paragraphs[1]).toBe('Paragraph two');
    expect(paragraphs[2]).toBe('Paragraph three');
  });

  it('should set notFound state when article does not exist', () => {
    newsServiceSpy.getArticleBySlug.and.returnValue(of(null));
    fixture.detectChanges();
    expect(component.notFound).toBe(true);
    expect(component.article).toBeNull();
    expect(component.loading).toBe(false);
  });

  it('describes the article for search engines and brands the title per language', () => {
    const meta = TestBed.inject(Meta);
    const title = TestBed.inject(Title);
    const translate = TestBed.inject(TranslateService);
    translate.use('mk');
    meta.updateTag({ name: 'robots', content: 'noindex' });
    fixture.detectChanges();

    expect(title.getTitle()).toBe('Detailed Article Title | СДЛ');
    expect(meta.getTag("name='description'")?.content).toBe('Detailed summary');
    expect(meta.getTag("name='robots'")).toBeNull();
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      'https://sdl.org.mk/',
    );

    translate.use('en');
    expect(title.getTitle()).toBe('Detailed Article Title | SDL');
  });

  it('gives link previews the article title and the small cover', () => {
    newsServiceSpy.getArticleBySlug.and.returnValue(
      of({
        ...mockArticle,
        coverImage: {
          url: '/uploads/news/c.jpg',
          thumb: '/uploads/news/c-small.jpg',
          width: 1920,
          height: 1280,
        },
      }),
    );
    fixture.detectChanges();
    const meta = TestBed.inject(Meta);
    const og = (name: string) => meta.getTag(`property='og:${name}'`)?.content;
    expect(og('title')).toBe('Detailed Article Title');
    expect(og('description')).toBe('Detailed summary');
    expect(og('type')).toBe('article');
    expect(og('image')).toBe('https://sdl.org.mk/uploads/news/c-small.jpg');
    expect([og('image:width'), og('image:height')]).toEqual(['800', '533']);
  });

  it('keeps missing articles out of search results', () => {
    newsServiceSpy.getArticleBySlug.and.returnValue(of(null));
    fixture.detectChanges();
    expect(TestBed.inject(Meta).getTag("name='robots'")?.content).toBe('noindex');
    expect(document.head.querySelector('link[rel="canonical"]')).toBeNull();
  });

  it('should set notFound when API throws error', () => {
    newsServiceSpy.getArticleBySlug.and.returnValue(throwError(() => new Error('Network error')));
    fixture.detectChanges();
    expect(component.notFound).toBe(true);
    expect(component.loading).toBe(false);
  });

  it('should navigate back to news list when goBack is called', () => {
    spyOn(router, 'navigate');
    component.goBack();
    expect(router.navigate).toHaveBeenCalledWith(['/news']);
  });
});
