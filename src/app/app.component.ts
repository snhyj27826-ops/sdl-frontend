import { Component, ChangeDetectionStrategy, DOCUMENT, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterOutlet } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';

import { CURRENT_LANGUAGE } from './language';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [RouterOutlet],
})
export class AppComponent {
  title = 'frontend';

  constructor() {
    const document = inject(DOCUMENT);
    // Screen readers, browser translation and search engines read the page
    // language from <html lang>; it follows the address (/sr/… → sr).
    document.documentElement.lang = inject(CURRENT_LANGUAGE);
    inject(TranslateService)
      .onLangChange.pipe(takeUntilDestroyed())
      .subscribe(({ lang }) => (document.documentElement.lang = lang));
  }
}
