import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { TranslateService } from '@ngx-translate/core';
import { catchError, Observable, of } from 'rxjs';
import { env } from '@src/environment';
import { NewsArticle, NewsImage, NewsPage } from './news.models';

// News articles from sdl-backend, written by staff in sdl-admin.
@Injectable({
  providedIn: 'root',
})
export class NewsService {
  private readonly http = inject(HttpClient);
  private readonly translateService = inject(TranslateService);

  private readonly baseUrl = `${env.backendUrl}/${env.backendPrefix}/news`;

  private locale(custom?: string): string {
    return custom || this.translateService.getCurrentLang() || 'mk';
  }

  /** Published articles, newest first; `category` 'all' (or none) for every category. */
  getArticles(
    page: number = 1,
    pageSize: number = 6,
    category?: string,
    customLocale?: string,
  ): Observable<NewsPage> {
    let params = new HttpParams()
      .set('page', page)
      .set('pageSize', pageSize)
      .set('locale', this.locale(customLocale));
    if (category && category !== 'all') {
      params = params.set('category', category);
    }
    return this.http.get<NewsPage>(this.baseUrl, { params });
  }

  /** One published article, or null when there is none with this slug. */
  getArticleBySlug(slug: string, customLocale?: string): Observable<NewsArticle | null> {
    const params = new HttpParams().set('locale', this.locale(customLocale));
    return this.http
      .get<NewsArticle>(`${this.baseUrl}/${encodeURIComponent(slug)}`, { params })
      .pipe(
        catchError((error) => {
          if (error?.status !== 404) {
            console.error(`Error fetching article "${slug}":`, error);
          }
          return of(null);
        }),
      );
  }

  /** Full address of a picture; `thumb` for the small version. '' without one. */
  getMediaUrl(image: NewsImage | null | undefined, thumb = false): string {
    const path = thumb ? image?.thumb || image?.url : image?.url;
    if (!path) {
      return '';
    }
    if (/^(https?:|data:)/.test(path)) {
      return path;
    }
    return `${env.backendUrl}/${path.replace(/^\/+/, '')}`;
  }
}
