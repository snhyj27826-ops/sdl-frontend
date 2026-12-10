import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
import { NewsArticle, NewsPage } from '@src/app/website/news/news.models';
import { NewsService } from '@src/app/website/news/news.service';
import { HeroSliderComponent } from '@src/app/shared/components/hero-slider/hero-slider.component';
import { HttpService } from '@src/app/services/http.service';
import { HomeComponent } from './home.component';

@Component({
  selector: 'app-hero-slider',
  standalone: true,
  template: '',
})
class MockHeroSliderComponent {}

describe('HomeComponent', () => {
  let component: HomeComponent;
  let fixture: ComponentFixture<HomeComponent>;
  let newsServiceSpy: jasmine.SpyObj<NewsService>;

  const featuredArticle: NewsArticle = {
    id: '1',
    title: 'Latest news',
    slug: 'latest-news',
    excerpt: 'Latest news excerpt',
    content: 'Latest news content',
    publishedAt: '2025-05-10T14:30:00.000Z',
    category: 'general',
    author: 'СДЛ',
    coverImage: null,
  };

  const mockResponse: NewsPage = {
    data: [featuredArticle],
    meta: {
      pagination: {
        page: 1,
        pageSize: 3,
        pageCount: 1,
        total: 1,
      },
    },
  };

  beforeEach(async () => {
    newsServiceSpy = jasmine.createSpyObj('NewsService', ['getArticles', 'getMediaUrl']);
    newsServiceSpy.getArticles.and.returnValue(of(mockResponse));
    newsServiceSpy.getMediaUrl.and.returnValue('assets/images/news-placeholder.svg');

    await TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [
        provideTranslateService(),
        provideRouter([]),
        { provide: NewsService, useValue: newsServiceSpy },
        {
          provide: HttpService,
          useValue: { getVideos: () => of({ data: [], total: 0, hasMore: false }) },
        },
      ],
    })
      .overrideComponent(HomeComponent, {
        remove: { imports: [HeroSliderComponent] },
        add: { imports: [MockHeroSliderComponent] },
      })
      .compileComponents();

    fixture = TestBed.createComponent(HomeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should show featured news and link to the news page', () => {
    const compiled = fixture.nativeElement as HTMLElement;

    expect(newsServiceSpy.getArticles).toHaveBeenCalledWith(1, component.featuredNewsLimit, 'all');
    expect(component.featuredNewsLimit).toBe(4);
    expect(compiled.textContent).toContain('Latest news');
    expect(compiled.querySelector('.more-news-button')?.getAttribute('href')).toBe('/news');
  });
});
