import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { catchError, map, of, startWith, switchMap, tap } from 'rxjs';
import { HttpService } from '@src/app/services/http.service';

// A search link that opens the address in the visitor's map app.
export function mapLink(address: string, name: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${address}, ${name}`,
  )}`;
}

// The party's local (municipal) organisations, managed in sdl-admin.
@Component({
  selector: 'app-branches',
  standalone: true,
  imports: [MatIconModule, RouterLink, TranslatePipe],
  templateUrl: './branches.component.html',
  styleUrls: ['./branches.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BranchesComponent {
  private readonly translate = inject(TranslateService);
  private readonly http = inject(HttpService);

  protected readonly mapLink = mapLink;
  protected readonly loading = signal(true);
  protected readonly error = signal(false);

  protected readonly branches = toSignal(
    this.translate.onLangChange.pipe(
      map((event) => event.lang),
      startWith(this.translate.getCurrentLang() || this.translate.getFallbackLang() || 'en'),
      tap(() => {
        this.loading.set(true);
        this.error.set(false);
      }),
      switchMap((lang) =>
        this.http.getBranches(lang).pipe(
          catchError(() => {
            this.error.set(true);
            return of([]);
          }),
        ),
      ),
      tap(() => this.loading.set(false)),
    ),
    { initialValue: [] },
  );

  protected telLink(phone: string): string {
    return `tel:${phone.replace(/[^0-9+]/g, '')}`;
  }
}
