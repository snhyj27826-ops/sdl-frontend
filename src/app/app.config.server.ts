import { FetchBackend, HttpBackend, HttpEvent, HttpRequest } from '@angular/common/http';
import { ApplicationConfig, Injectable, inject, mergeApplicationConfig } from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { TranslateLoader, TranslationObject, provideTranslateLoader } from '@ngx-translate/core';
import { Observable, of } from 'rxjs';

import en from '../assets/i18n/en.json';
import mk from '../assets/i18n/mk.json';
import sr from '../assets/i18n/sr.json';
import { appConfig } from './app.config';
import { serverRoutes } from './app.routes.server';

const TRANSLATIONS: Record<string, TranslationObject> = { mk, sr, en };

/** Where the server reaches sdl-backend directly, not through nginx. */
const API_ORIGIN = process.env['SDL_API_ORIGIN'] ?? 'http://127.0.0.1:3000';
const SITE_HOSTS = new Set(['sdl.org.mk', 'www.sdl.org.mk', 'localhost', '127.0.0.1']);

/** On the server the translations are built in: no request needed. */
class ServerTranslateLoader extends TranslateLoader {
  getTranslation(lang: string): Observable<TranslationObject> {
    return of(TRANSLATIONS[lang] ?? mk);
  }
}

/**
 * Sends the site's own /api/ requests straight to sdl-backend. It sits
 * after Angular's transfer cache, which files responses under the URL the
 * app asked for (/api/news), so the browser reuses them instead of asking again.
 */
@Injectable()
class ServerApiBackend implements HttpBackend {
  private readonly fetch = inject(FetchBackend);

  handle(request: HttpRequest<unknown>): Observable<HttpEvent<unknown>> {
    const url = new URL(request.url, 'http://localhost');
    const ownApi = SITE_HOSTS.has(url.hostname) && url.pathname.startsWith('/api/');
    return this.fetch.handle(
      ownApi ? request.clone({ url: `${API_ORIGIN}${url.pathname}${url.search}` }) : request,
    );
  }
}

const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(withRoutes(serverRoutes)),
    provideTranslateLoader(() => new ServerTranslateLoader()),
    ServerApiBackend,
    { provide: HttpBackend, useExisting: ServerApiBackend },
  ],
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
