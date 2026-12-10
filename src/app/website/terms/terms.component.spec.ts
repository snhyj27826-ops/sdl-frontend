import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';

import { TERMS_SECTIONS, TermsComponent } from './terms.component';

describe('TermsComponent', () => {
  it('shows the terms with their contents and a link to the privacy policy', () => {
    TestBed.configureTestingModule({
      imports: [TermsComponent],
      providers: [provideTranslateService()],
    });
    const fixture = TestBed.createComponent(TermsComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('h1')!.textContent).toBe('TOS_TITLE');
    expect(el.querySelectorAll('section h2').length).toBe(TERMS_SECTIONS.length);
    expect(el.querySelector('nav a')!.getAttribute('href')).toBe('/terms#about');
    expect(el.querySelector('#privacy .section-link')!.getAttribute('href')).toBe('/privacy');
  });
});
