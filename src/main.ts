import { bootstrapApplication } from '@angular/platform-browser';
import { register } from 'swiper/element/bundle';

import { AppComponent } from './app/app.component';
import { appConfig } from './app/app.config';
import { LANGUAGE_COOKIE, isLanguage } from './app/language';

// Visitors who chose Serbian or English before the language moved into the
// address only have it in localStorage: copy it into the cookie the server
// reads, so their next visit opens in that language.
try {
  const saved = localStorage.getItem('language');
  if (isLanguage(saved) && !document.cookie.includes(`${LANGUAGE_COOKIE}=`)) {
    document.cookie = `${LANGUAGE_COOKIE}=${saved}; path=/; max-age=31536000; samesite=lax`;
  }
} catch {
  // Storage blocked (private mode): nothing to carry over.
}

register();

bootstrapApplication(AppComponent, appConfig).catch((error) => console.error(error));
