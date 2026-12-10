import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  inject,
  OnInit,
} from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { TranslateService, TranslatePipe } from '@ngx-translate/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  GalleryImage,
  ImageGalleryComponent,
} from '../../../shared/components/image-gallery/image-gallery.component';
import { VideoEmbedComponent } from '../../../shared/components/video-embed/video-embed.component';
import { NewsService } from '../news.service';
import { NewsArticle } from '../news.models';
import { PageMetaService, ShareImage } from '../../../page-meta.service';

/** Longest side of the small copy sdl-backend makes of every news picture. */
const THUMB_SIZE = 800;

export interface ExternalResourceLink {
  url: string;
  isYoutube: boolean;
  youtubeId?: string;
  embedUrl?: string;
  displayTitle: string;
}

@Component({
  selector: 'app-news-detail',
  standalone: true,
  imports: [
    CommonModule,
    TranslatePipe,
    RouterLink,
    DatePipe,
    ImageGalleryComponent,
    VideoEmbedComponent,
  ],
  templateUrl: './news-detail.component.html',
  styleUrls: ['./news-detail.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NewsDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly title = inject(Title);
  private readonly newsService = inject(NewsService);
  private readonly translateService = inject(TranslateService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly pageMeta = inject(PageMetaService);

  article: NewsArticle | null = null;
  loading = true;
  notFound = false;
  currentSlug: string | null = null;
  resourceLinks: ExternalResourceLink[] = [];
  galleryImages: GalleryImage[] = [];

  readonly fallbackImage = 'assets/images/news-placeholder.svg';

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.currentSlug = params.get('slug');
      if (this.currentSlug) {
        this.loadArticle(this.currentSlug);
      } else {
        this.notFound = true;
        this.loading = false;
        this.cdr.markForCheck();
      }
    });

    this.translateService.onLangChange.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      if (this.currentSlug) {
        this.loadArticle(this.currentSlug);
      }
    });
  }

  loadArticle(slug: string): void {
    this.loading = true;
    this.notFound = false;
    this.cdr.markForCheck();

    this.newsService
      .getArticleBySlug(slug)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (article) => {
          if (article) {
            this.article = article;
            const brand = this.translateService.getCurrentLang() === 'en' ? 'SDL' : 'СДЛ';
            this.title.setTitle(`${article.title} | ${brand}`);
            this.pageMeta.setShareTitle(article.title);
            this.pageMeta.setShareImage(this.shareImage(article), 'article');
            this.pageMeta.setIndexable(true);
            this.pageMeta.setCanonical(this.router.url);
            this.pageMeta.setDescription(article.excerpt);
            this.resourceLinks = this.buildResourceLinks(article);
            this.galleryImages = this.buildGalleryImages(article);
            this.notFound = false;
          } else {
            this.article = null;
            this.resourceLinks = [];
            this.galleryImages = [];
            this.notFound = true;
            this.pageMeta.markNotFound();
          }
          this.loading = false;
          this.cdr.markForCheck();
        },
        error: (err) => {
          console.error('Failed to load article detail:', err);
          this.article = null;
          this.resourceLinks = [];
          this.galleryImages = [];
          this.notFound = true;
          this.loading = false;
          this.cdr.markForCheck();
        },
      });
  }

  /** The cover for link previews: the smaller copy, which WhatsApp accepts. */
  private shareImage(article: NewsArticle): ShareImage | undefined {
    const cover = article.coverImage;
    if (!cover?.thumb) {
      return undefined;
    }
    const scale = Math.min(1, THUMB_SIZE / Math.max(cover.width, cover.height));
    return {
      url: cover.thumb,
      width: Math.round(cover.width * scale),
      height: Math.round(cover.height * scale),
      alt: article.title,
    };
  }

  getCoverImageUrl(article: NewsArticle): string {
    const url = this.newsService.getMediaUrl(article.coverImage);
    return url || this.fallbackImage;
  }

  onImageError(event: Event): void {
    const target = event.target as HTMLImageElement;
    if (target && target.src !== this.fallbackImage) {
      target.src = this.fallbackImage;
    }
  }

  /**
   * Split plain text / Markdown paragraphs for clean template rendering if raw text is returned.
   */
  getParagraphs(content?: string): string[] {
    if (!content) return [];
    return content
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter((p) => p.length > 0);
  }

  goBack(): void {
    this.router.navigate(['/news']);
  }

  private buildResourceLinks(article: NewsArticle): ExternalResourceLink[] {
    const urls = article.externalLinks || [];
    return urls.map((url) => {
      const ytId = this.extractYoutubeId(url);
      return {
        url,
        isYoutube: !!ytId,
        youtubeId: ytId || undefined,
        embedUrl: ytId ? `https://www.youtube-nocookie.com/embed/${ytId}` : undefined,
        displayTitle: this.formatResourceTitle(url, ytId),
      };
    });
  }

  private buildGalleryImages(article: NewsArticle): GalleryImage[] {
    return (article.gallery ?? [])
      .filter((image) => image?.url && image.width > 0 && image.height > 0)
      .map((image) => ({
        src: this.newsService.getMediaUrl(image),
        thumb: this.newsService.getMediaUrl(image, true),
        alt: article.title,
        lgSize: `${image.width}-${image.height}`,
      }));
  }

  private extractYoutubeId(url: string): string | null {
    if (!url) return null;
    const regExp =
      /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([\w-]{11})/;
    const match = url.match(regExp);
    return match ? match[1] : null;
  }

  private formatResourceTitle(url: string, ytId: string | null): string {
    if (ytId) {
      return `YouTube Video`;
    }
    try {
      const parsed = new URL(url);
      return (
        parsed.hostname.replace(/^www\./, '') + (parsed.pathname !== '/' ? parsed.pathname : '')
      );
    } catch {
      return url;
    }
  }
}
