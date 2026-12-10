import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TranslateService, TranslatePipe } from '@ngx-translate/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of } from 'rxjs';
import { HeroSliderComponent } from '@src/app/shared/components/hero-slider/hero-slider.component';
import { NewsArticle } from '@src/app/website/news/news.models';
import { NewsService } from '@src/app/website/news/news.service';
import { TruncatePipe } from '@src/app/shared/pipes/truncate.pipe';
import { HttpService } from '@src/app/services/http.service';
import { VideoCardComponent } from '@src/app/website/videos/video-card.component';

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [
    HeroSliderComponent,
    RouterLink,
    TranslatePipe,
    DatePipe,
    TruncatePipe,
    VideoCardComponent,
  ],
})
export class HomeComponent implements OnInit {
  private readonly newsService = inject(NewsService);
  private readonly translateService = inject(TranslateService);
  private readonly destroyRef = inject(DestroyRef);

  // One full row on big screens.
  readonly featuredVideosLimit = 5;
  // The newest videos; the section stays hidden if there are none or the
  // request fails.
  readonly featuredVideos = toSignal(
    inject(HttpService)
      .getVideos({ limit: this.featuredVideosLimit })
      .pipe(
        map((page) => page.data),
        catchError(() => of([])),
      ),
    { initialValue: [] },
  );
  readonly featuredNewsLimit = 4;
  readonly featuredNews = signal<NewsArticle[]>([]);

  ngOnInit(): void {
    this.loadFeaturedNews();

    this.translateService.onLangChange
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.loadFeaturedNews());
  }

  getNewsCoverImage(article: NewsArticle): string {
    return (
      this.newsService.getMediaUrl(article.coverImage, true) || 'assets/images/news-placeholder.svg'
    );
  }

  private loadFeaturedNews(): void {
    this.newsService
      .getArticles(1, this.featuredNewsLimit, 'all')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.featuredNews.set(response.data.slice(0, this.featuredNewsLimit));
        },
        error: (error) => {
          console.error('Failed to load featured news:', error);
          this.featuredNews.set([]);
        },
      });
  }
}
