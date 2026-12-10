import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { VideoEmbedComponent } from '@src/app/shared/components/video-embed/video-embed.component';
import { embedUrl, PublicVideo } from './videos.models';

// One video with its title, used on the home page and Videos page. The
// player loads only when the visitor clicks it.
@Component({
  selector: 'app-video-card',
  standalone: true,
  imports: [VideoEmbedComponent],
  template: `
    <article class="video-card" [class.vertical]="video().source === 'tiktok'">
      <div class="player">
        <app-video-embed [src]="src()" [title]="video().title" [platform]="video().source" />
      </div>
      <h3>{{ video().title }}</h3>
    </article>
  `,
  styleUrl: './video-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VideoCardComponent {
  readonly video = input.required<PublicVideo>();
  // The address is built from a platform and an id checked by the backend,
  // never from a link as typed.
  protected readonly src = computed(() => embedUrl(this.video()));
}
