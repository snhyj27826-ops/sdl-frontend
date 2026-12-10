import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';

import { PRIVACY_SECTIONS, PrivacyComponent } from './privacy.component';

describe('PrivacyComponent', () => {
  it('shows the privacy policy with its contents', () => {
    TestBed.configureTestingModule({
      imports: [PrivacyComponent],
      providers: [provideTranslateService()],
    });
    const fixture = TestBed.createComponent(PrivacyComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('h1')!.textContent).toBe('PRIVACY_TITLE');
    expect(el.querySelectorAll('section h2').length).toBe(PRIVACY_SECTIONS.length);
    expect(el.querySelector('nav a')!.getAttribute('href')).toBe('/privacy#controller');
    expect(el.querySelectorAll('#rights li').length).toBe(6);
  });
});
