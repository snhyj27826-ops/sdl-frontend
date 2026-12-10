import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

export interface LegalSection {
  id: string;
  title: string;
  // Translation keys, shown in this order: paragraphs before the list,
  // the list, then paragraphs after it, then an optional link.
  before?: string[];
  items?: string[];
  after?: string[];
  link?: { href: string; text: string };
}

// Translation keys PREFIX1, PREFIX2, … PREFIX<count>.
export const legalKeys = (prefix: string, count: number) =>
  Array.from({ length: count }, (_, i) => `${prefix}${i + 1}`);

// A long text page with numbered sections and a table of contents, used for
// the privacy policy and the terms of service. All texts are translation keys.
@Component({
  selector: 'app-legal-page',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './legal-page.component.html',
  styleUrl: './legal-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LegalPageComponent {
  readonly titleKey = input.required<string>();
  readonly updatedKey = input.required<string>();
  readonly introKey = input.required<string>();
  readonly contentsKey = input.required<string>();
  readonly sections = input.required<LegalSection[]>();
  // The page's own address, for the contents links, e.g. "/privacy".
  readonly path = input.required<string>();

  // The router does not scroll to #fragments, and a plain #link would go
  // to the home page (base href "/"). Scroll here instead.
  protected jump(event: Event, id: string): void {
    const target = document.getElementById(id);
    if (!target) {
      return;
    }
    event.preventDefault();
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    target.focus({ preventScroll: true });
  }
}
