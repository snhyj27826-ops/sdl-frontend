import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
} from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { TranslatePipe } from '@ngx-translate/core';

export type VideoPlatform = 'youtube' | 'tiktok';

const PLATFORM_NAMES: Record<VideoPlatform, string> = { youtube: 'YouTube', tiktok: 'TikTok' };

// A YouTube or TikTok player that loads only after the visitor clicks it.
// Until then nothing is requested from the platform, so it doesn't see the
// visitor's IP address (see the privacy policy). No thumbnail either: those
// come from the platform's servers too.
@Component({
  selector: 'app-video-embed',
  standalone: true,
  imports: [TranslatePipe],
  template: `
    @if (playing()) {
      <iframe
        [src]="playerSrc()"
        [title]="title()"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerpolicy="strict-origin-when-cross-origin"
        allowfullscreen
      ></iframe>
    } @else {
      <button type="button" class="poster" (click)="playing.set(true)">
        <span class="play" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
        </span>
        <span class="label">{{ 'VIDEO_PLAY' | translate }}</span>
        <span class="visually-hidden">: {{ title() }}</span>
        <span class="note">{{ 'VIDEO_LOADS_FROM' | translate: { platform: platformName() } }}</span>
      </button>
    }
  `,
  styleUrl: './video-embed.component.scss',
  // Every video waits as a 16:9 card so rows stay even; a TikTok video
  // only turns upright once it plays.
  host: { '[class.vertical]': "playing() && platform() === 'tiktok'" },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VideoEmbedComponent {
  private readonly sanitizer = inject(DomSanitizer);

  // Must be a player address built by our own code, never a link as typed.
  readonly src = input.required<string>();
  readonly title = input.required<string>();
  readonly platform = input<VideoPlatform>('youtube');

  // Back to the play button whenever the card is given another video.
  protected readonly playing = linkedSignal({ source: this.src, computation: () => false });
  protected readonly platformName = computed(() => PLATFORM_NAMES[this.platform()]);
  // The visitor already clicked play, so YouTube may start right away.
  protected readonly playerSrc = computed(() => {
    const src = this.src();
    const url =
      this.platform() === 'youtube' ? `${src}${src.includes('?') ? '&' : '?'}autoplay=1` : src;
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  });
}
