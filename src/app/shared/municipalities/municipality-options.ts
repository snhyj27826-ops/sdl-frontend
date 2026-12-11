import { computed, inject, Injectable } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslateService } from '@ngx-translate/core';
import { catchError, map, of, startWith } from 'rxjs';
import { HttpService, Municipality } from '@src/app/services/http.service';

export interface MunicipalityOption {
  code: string;
  label: string;
}

// The 80 municipalities of North Macedonia for the forms' dropdowns, named
// and sorted in the page language. The list comes from the backend, so the
// website and sdl-admin always agree.
@Injectable({ providedIn: 'root' })
export class MunicipalityOptions {
  private readonly translate = inject(TranslateService);
  private readonly list = toSignal(
    inject(HttpService)
      .getMunicipalities()
      .pipe(catchError(() => of([] as Municipality[]))),
    { initialValue: [] as Municipality[] },
  );
  private readonly lang = toSignal(
    this.translate.onLangChange.pipe(
      map((event) => event.lang),
      startWith(this.translate.getCurrentLang()),
    ),
  );

  readonly options = computed<MunicipalityOption[]>(() => {
    const lang = this.lang() === 'sr' || this.lang() === 'en' ? this.lang()! : 'mk';
    return this.list()
      .map((m) => ({ code: m.code, label: m[lang as 'mk' | 'sr' | 'en'] }))
      .sort((a, b) => a.label.localeCompare(b.label, lang));
  });

  // The name shown for `code`, sent along with it.
  label(code: string): string {
    return this.options().find((option) => option.code === code)?.label ?? '';
  }
}
