import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

export interface PrivacySection {
  id: string;
  title: string;
  // Translation keys, shown in this order: paragraphs before the list,
  // the list, then paragraphs after it.
  before?: string[];
  items?: string[];
  after?: string[];
}

const keys = (prefix: string, count: number) =>
  Array.from({ length: count }, (_, i) => `${prefix}${i + 1}`);

// The text lives in the translation files (PRIVACY_*). When the policy
// changes, update PRIVACY_UPDATED too.
export const PRIVACY_SECTIONS: PrivacySection[] = [
  { id: 'controller', title: 'PRIVACY_CONTROLLER_TITLE', before: ['PRIVACY_CONTROLLER_P1'] },
  {
    id: 'data',
    title: 'PRIVACY_DATA_TITLE',
    before: ['PRIVACY_DATA_P1'],
    items: keys('PRIVACY_DATA_ITEM', 5),
  },
  { id: 'special', title: 'PRIVACY_SPECIAL_TITLE', before: ['PRIVACY_SPECIAL_P1'] },
  { id: 'basis', title: 'PRIVACY_BASIS_TITLE', items: keys('PRIVACY_BASIS_ITEM', 3) },
  {
    id: 'access',
    title: 'PRIVACY_ACCESS_TITLE',
    before: ['PRIVACY_ACCESS_P1', 'PRIVACY_ACCESS_P2'],
  },
  { id: 'retention', title: 'PRIVACY_RETENTION_TITLE', items: keys('PRIVACY_RETENTION_ITEM', 5) },
  {
    id: 'cookies',
    title: 'PRIVACY_COOKIES_TITLE',
    before: ['PRIVACY_COOKIES_P1', 'PRIVACY_COOKIES_P2'],
    items: keys('PRIVACY_COOKIES_ITEM', 3),
  },
  {
    id: 'rights',
    title: 'PRIVACY_RIGHTS_TITLE',
    before: ['PRIVACY_RIGHTS_P1'],
    items: keys('PRIVACY_RIGHTS_ITEM', 6),
    after: ['PRIVACY_RIGHTS_P2'],
  },
  { id: 'security', title: 'PRIVACY_SECURITY_TITLE', before: ['PRIVACY_SECURITY_P1'] },
  { id: 'changes', title: 'PRIVACY_CHANGES_TITLE', before: ['PRIVACY_CHANGES_P1'] },
];

@Component({
  selector: 'app-privacy',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './privacy.component.html',
  styleUrls: ['./privacy.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrivacyComponent {
  protected readonly sections = PRIVACY_SECTIONS;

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
