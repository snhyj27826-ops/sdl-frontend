import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  LegalPageComponent,
  LegalSection,
  legalKeys,
} from '@src/app/shared/components/legal-page/legal-page.component';

// The text lives in the translation files (TOS_*). When the terms change,
// update TOS_UPDATED too.
export const TERMS_SECTIONS: LegalSection[] = [
  { id: 'about', title: 'TOS_ABOUT_TITLE', before: ['TOS_ABOUT_P1'] },
  { id: 'content', title: 'TOS_CONTENT_TITLE', before: ['TOS_CONTENT_P1'] },
  {
    id: 'copyright',
    title: 'TOS_COPYRIGHT_TITLE',
    before: ['TOS_COPYRIGHT_P1'],
    items: legalKeys('TOS_COPYRIGHT_ITEM', 3),
  },
  { id: 'forms', title: 'TOS_FORMS_TITLE', items: legalKeys('TOS_FORMS_ITEM', 4) },
  {
    id: 'conduct',
    title: 'TOS_CONDUCT_TITLE',
    before: ['TOS_CONDUCT_P1'],
    items: legalKeys('TOS_CONDUCT_ITEM', 4),
    after: ['TOS_CONDUCT_P2'],
  },
  { id: 'links', title: 'TOS_LINKS_TITLE', before: ['TOS_LINKS_P1'] },
  { id: 'liability', title: 'TOS_LIABILITY_TITLE', before: ['TOS_LIABILITY_P1'] },
  {
    id: 'privacy',
    title: 'TOS_PRIVACY_TITLE',
    before: ['TOS_PRIVACY_P1'],
    link: { href: '/privacy', text: 'TOS_PRIVACY_LINK' },
  },
  { id: 'changes', title: 'TOS_CHANGES_TITLE', before: ['TOS_CHANGES_P1'] },
  { id: 'law', title: 'TOS_LAW_TITLE', before: ['TOS_LAW_P1'] },
  { id: 'contact', title: 'TOS_CONTACT_TITLE', before: ['TOS_CONTACT_P1'] },
];

@Component({
  selector: 'app-terms',
  standalone: true,
  imports: [LegalPageComponent],
  template: `
    <app-legal-page
      titleKey="TOS_TITLE"
      updatedKey="TOS_UPDATED"
      introKey="TOS_INTRO"
      contentsKey="TOS_CONTENTS"
      path="/terms"
      [sections]="sections"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TermsComponent {
  protected readonly sections = TERMS_SECTIONS;
}
