import { APP_BASE_HREF } from '@angular/common';
import { provideHttpClient, withFetch } from '@angular/common/http';
import { ApplicationConfig, inject, provideAppInitializer } from '@angular/core';
import {
  provideClientHydration,
  withEventReplay,
  withHttpTransferCacheOptions,
} from '@angular/platform-browser';
import { TitleStrategy, provideRouter, withInMemoryScrolling } from '@angular/router';
import { TranslateService, provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';
import { firstValueFrom } from 'rxjs';

import { routes } from './app.routes';
import { CURRENT_LANGUAGE, DEFAULT_LANGUAGE, languageBaseHref } from './language';
import { LocalizedTitleStrategy } from './localized-title.strategy';

export const appConfig: ApplicationConfig = {
  providers: [
    // The router works below the language prefix: on /sr/news it sees /news,
    // and every routerLink="/news" points to /sr/news.
    { provide: APP_BASE_HREF, useFactory: () => languageBaseHref(inject(CURRENT_LANGUAGE)) },
    provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'top' })),
    provideHttpClient(withFetch()),
    // The browser takes over the server's page and reuses the data the server
    // loaded. Some reads are POSTs (history, documents, people); requests that
    // change data only happen on a visitor's action, never while rendering.
    provideClientHydration(
      withEventReplay(),
      withHttpTransferCacheOptions({ includePostRequests: true }),
    ),
    { provide: TitleStrategy, useClass: LocalizedTitleStrategy },
    provideTranslateService({
      loader: provideTranslateHttpLoader({ prefix: '/assets/i18n/', suffix: '.json' }),
      fallbackLang: DEFAULT_LANGUAGE,
    }),
    // Render in the page's language from the start, on the server too.
    provideAppInitializer(() =>
      firstValueFrom(inject(TranslateService).use(inject(CURRENT_LANGUAGE))),
    ),
  ],
};
