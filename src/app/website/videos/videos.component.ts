import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslateModule } from '@ngx-translate/core';
import { catchError, map, of, Subject, switchMap } from 'rxjs';
import { HttpService } from '@src/app/services/http.service';
import { TabOption, TabsComponent } from '@src/app/shared/components/tabs/tabs.component';
import { VideoCardComponent } from './video-card.component';
import {
  PublicVideo,
  VIDEO_CATEGORIES,
  VIDEO_CATEGORY_LABELS,
  VideoCategory,
} from './videos.models';

export const VIDEOS_PAGE_SIZE = 12;

type CategoryTab = VideoCategory | 'all';

@Component({
  selector: 'app-videos',
  standalone: true,
  imports: [TranslateModule, TabsComponent, VideoCardComponent],
  templateUrl: './videos.component.html',
  styleUrl: './videos.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VideosComponent {
  private readonly http = inject(HttpService);

  readonly tabs: TabOption<CategoryTab>[] = [
    { key: 'all', label: 'VIDEOS_ALL' },
    ...VIDEO_CATEGORIES.map((key) => ({ key, label: VIDEO_CATEGORY_LABELS[key] })),
  ];
  readonly category = signal<CategoryTab>('all');
  readonly videos = signal<PublicVideo[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly hasMore = signal(false);

  private page = 1;
  // switchMap drops an older answer when the visitor changes tab quickly.
  private readonly requests = new Subject<{ category: CategoryTab; page: number }>();

  constructor() {
    this.requests
      .pipe(
        switchMap(({ category, page }) =>
          this.http
            .getVideos({
              page,
              limit: VIDEOS_PAGE_SIZE,
              category: category === 'all' ? undefined : category,
            })
            .pipe(
              map((result) => ({ page, result })),
              catchError(() => of({ page, result: null })),
            ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(({ page, result }) => {
        this.loading.set(false);
        if (!result) {
          this.error.set(true);
          return;
        }
        this.page = page;
        this.videos.update((list) => (page === 1 ? result.data : [...list, ...result.data]));
        this.hasMore.set(result.hasMore);
      });
    this.fetch(1);
  }

  selectCategory(category: CategoryTab) {
    if (category === this.category()) {
      return;
    }
    this.category.set(category);
    this.videos.set([]);
    this.fetch(1);
  }

  loadMore() {
    this.fetch(this.page + 1);
  }

  retry() {
    this.fetch(this.videos().length ? this.page + 1 : 1);
  }

  private fetch(page: number) {
    this.loading.set(true);
    this.error.set(false);
    this.requests.next({ category: this.category(), page });
  }
}
