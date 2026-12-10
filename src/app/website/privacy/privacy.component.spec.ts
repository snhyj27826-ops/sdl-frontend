import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';

import { PRIVACY_SECTIONS, PrivacyComponent } from './privacy.component';

describe('PrivacyComponent', () => {
  function render() {
    TestBed.configureTestingModule({
      imports: [PrivacyComponent],
      providers: [provideTranslateService()],
    });
    const fixture = TestBed.createComponent(PrivacyComponent);
    fixture.detectChanges();
    document.body.appendChild(fixture.nativeElement);
    return fixture.nativeElement as HTMLElement;
  }

  afterEach(() => document.querySelector('app-privacy')?.remove());

  it('shows every section, numbered, with its paragraphs and list items', () => {
    const el = render();
    const headings = [...el.querySelectorAll('section h2')].map((h) => h.textContent!.trim());
    expect(headings.length).toBe(PRIVACY_SECTIONS.length);
    expect(headings[0]).toBe('1. PRIVACY_CONTROLLER_TITLE');

    const rights = el.querySelector('#rights')!;
    expect(rights.querySelectorAll('li').length).toBe(6);
    // The paragraph about how to make a request comes after the list.
    expect(rights.lastElementChild!.textContent).toContain('PRIVACY_RIGHTS_P2');
  });

  it('lists the sections in the contents with links that work without the router', () => {
    const el = render();
    const links = [...el.querySelectorAll<HTMLAnchorElement>('nav a')];
    expect(links.map((a) => a.getAttribute('href'))).toEqual(
      PRIVACY_SECTIONS.map((s) => `/privacy#${s.id}`),
    );

    const target = el.querySelector<HTMLElement>('#retention')!;
    spyOn(target, 'scrollIntoView');
    const event = new MouseEvent('click', { cancelable: true });
    links.find((a) => a.hash === '#retention')!.dispatchEvent(event);

    expect(event.defaultPrevented).toBeTrue();
    expect(target.scrollIntoView).toHaveBeenCalled();
    expect(document.activeElement).toBe(target);
  });

  it('leaves the link alone when its section is missing', () => {
    const el = render();
    el.querySelector('#changes')!.removeAttribute('id');
    // Note what the component did, then stop the browser from navigating
    // away from the test page.
    let prevented: boolean | undefined;
    const stop = (event: Event) => {
      prevented = event.defaultPrevented;
      event.preventDefault();
    };
    document.addEventListener('click', stop);
    el.querySelector<HTMLAnchorElement>('nav a[href="/privacy#changes"]')!.dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true }),
    );
    document.removeEventListener('click', stop);
    expect(prevented).toBeFalse();
  });
});
