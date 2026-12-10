import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  LegalPageComponent,
  LegalSection,
  legalKeys,
} from '@src/app/shared/components/legal-page/legal-page.component';

// The text lives in the translation files (PRIVACY_*). When the policy
// changes, update PRIVACY_UPDATED too.
export const PRIVACY_SECTIONS: LegalSection[] = [
  { id: 'controller', title: 'PRIVACY_CONTROLLER_TITLE', before: ['PRIVACY_CONTROLLER_P1'] },
  {
    id: 'data',
    title: 'PRIVACY_DATA_TITLE',
    before: ['PRIVACY_DATA_P1'],
    items: legalKeys('PRIVACY_DATA_ITEM', 5),
  },
  { id: 'special', title: 'PRIVACY_SPECIAL_TITLE', before: ['PRIVACY_SPECIAL_P1'] },
  { id: 'basis', title: 'PRIVACY_BASIS_TITLE', items: legalKeys('PRIVACY_BASIS_ITEM', 3) },
  {
    id: 'access',
    title: 'PRIVACY_ACCESS_TITLE',
    before: ['PRIVACY_ACCESS_P1', 'PRIVACY_ACCESS_P2'],
  },
  {
    id: 'retention',
    title: 'PRIVACY_RETENTION_TITLE',
    items: legalKeys('PRIVACY_RETENTION_ITEM', 5),
  },
  {
    id: 'cookies',
    title: 'PRIVACY_COOKIES_TITLE',
    before: ['PRIVACY_COOKIES_P1', 'PRIVACY_COOKIES_P2'],
    items: legalKeys('PRIVACY_COOKIES_ITEM', 3),
  },
  {
    id: 'rights',
    title: 'PRIVACY_RIGHTS_TITLE',
    before: ['PRIVACY_RIGHTS_P1'],
    items: legalKeys('PRIVACY_RIGHTS_ITEM', 6),
    after: ['PRIVACY_RIGHTS_P2'],
  },
  { id: 'security', title: 'PRIVACY_SECURITY_TITLE', before: ['PRIVACY_SECURITY_P1'] },
  { id: 'changes', title: 'PRIVACY_CHANGES_TITLE', before: ['PRIVACY_CHANGES_P1'] },
];

@Component({
  selector: 'app-privacy',
  standalone: true,
  imports: [LegalPageComponent],
  template: `
    <app-legal-page
      titleKey="PRIVACY_TITLE"
      updatedKey="PRIVACY_UPDATED"
      introKey="PRIVACY_INTRO"
      contentsKey="PRIVACY_CONTENTS"
      path="/privacy"
      [sections]="sections"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrivacyComponent {
  protected readonly sections = PRIVACY_SECTIONS;
}
