import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';

import { LegalPageComponent, LegalSection, legalKeys } from './legal-page.component';

describe('LegalPageComponent', () => {
  const sections: LegalSection[] = [
    { id: 'first', title: 'FIRST_TITLE', before: ['FIRST_P1'] },
    {
      id: 'second',
      title: 'SECOND_TITLE',
      before: ['SECOND_P1'],
      items: legalKeys('SECOND_ITEM', 3),
      after: ['SECOND_P2'],
    },
    { id: 'third', title: 'THIRD_TITLE', link: { href: '/privacy', text: 'THIRD_LINK' } },
  ];

  function render() {
    TestBed.configureTestingModule({
      imports: [LegalPageComponent],
      providers: [provideTranslateService()],
    });
    const fixture = TestBed.createComponent(LegalPageComponent);
    fixture.componentRef.setInput('titleKey', 'TITLE');
    fixture.componentRef.setInput('updatedKey', 'UPDATED');
    fixture.componentRef.setInput('introKey', 'INTRO');
    fixture.componentRef.setInput('contentsKey', 'CONTENTS');
    fixture.componentRef.setInput('sections', sections);
    fixture.componentRef.setInput('path', '/legal');
    fixture.detectChanges();
    document.body.appendChild(fixture.nativeElement);
    return fixture.nativeElement as HTMLElement;
  }

  afterEach(() => document.querySelector('app-legal-page')?.remove());

  it('builds numbered translation keys', () => {
    expect(legalKeys('X_ITEM', 2)).toEqual(['X_ITEM1', 'X_ITEM2']);
  });

  it('shows every section, numbered, with its paragraphs, list items and link', () => {
    const el = render();
    expect(el.querySelector('h1')!.textContent).toBe('TITLE');
    const headings = [...el.querySelectorAll('section h2')].map((h) => h.textContent!.trim());
    expect(headings).toEqual(['1. FIRST_TITLE', '2. SECOND_TITLE', '3. THIRD_TITLE']);

    const second = el.querySelector('#second')!;
    expect(second.querySelectorAll('li').length).toBe(3);
    // The paragraph after the list comes last.
    expect(second.lastElementChild!.textContent).toContain('SECOND_P2');

    const link = el.querySelector<HTMLAnchorElement>('#third .section-link')!;
    expect(link.getAttribute('href')).toBe('/privacy');
    expect(link.textContent).toBe('THIRD_LINK');
  });

  it('lists the sections in the contents with links that work without the router', () => {
    const el = render();
    const links = [...el.querySelectorAll<HTMLAnchorElement>('nav a')];
    expect(links.map((a) => a.getAttribute('href'))).toEqual([
      '/legal#first',
      '/legal#second',
      '/legal#third',
    ]);

    const target = el.querySelector<HTMLElement>('#second')!;
    spyOn(target, 'scrollIntoView');
    const event = new MouseEvent('click', { cancelable: true });
    links[1].dispatchEvent(event);

    expect(event.defaultPrevented).toBeTrue();
    expect(target.scrollIntoView).toHaveBeenCalled();
    expect(document.activeElement).toBe(target);
  });

  it('leaves the link alone when its section is missing', () => {
    const el = render();
    el.querySelector('#third')!.removeAttribute('id');
    // Note what the component did, then stop the browser from navigating
    // away from the test page.
    let prevented: boolean | undefined;
    const stop = (event: Event) => {
      prevented = event.defaultPrevented;
      event.preventDefault();
    };
    document.addEventListener('click', stop);
    el.querySelector<HTMLAnchorElement>('nav a[href="/legal#third"]')!.dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true }),
    );
    document.removeEventListener('click', stop);
    expect(prevented).toBeFalse();
  });
});
