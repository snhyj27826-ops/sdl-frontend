import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { embedUrl, PublicVideo } from './videos.models';

// One embedded video with its title, used on the home page and Videos page.
@Component({
  selector: 'app-video-card',
  standalone: true,
  template: `
    <article class="video-card" [class.vertical]="video().source === 'tiktok'">
      <div class="player">
        <iframe
          [src]="src()"
          [title]="video().title"
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerpolicy="strict-origin-when-cross-origin"
          allowfullscreen
        ></iframe>
      </div>
      <h3>{{ video().title }}</h3>
    </article>
  `,
  styleUrl: './video-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VideoCardComponent {
  private readonly sanitizer = inject(DomSanitizer);

  readonly video = input.required<PublicVideo>();
  // The address is built from a platform and an id checked by the backend,
  // never from a link as typed.
  protected readonly src = computed(() =>
    this.sanitizer.bypassSecurityTrustResourceUrl(embedUrl(this.video())),
  );
}
