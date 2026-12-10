import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { of, throwError } from 'rxjs';

import { HttpService, PublicBranch } from '@src/app/services/http.service';
import { BranchesComponent, mapLink } from './branches.component';

describe('BranchesComponent', () => {
  const branch = (overrides: Partial<PublicBranch> = {}): PublicBranch => ({
    _id: 'a',
    name: 'Општински одбор Куманово',
    address: 'ул. Гоце Делчев 1',
    contactName: '',
    phone: '+389 (31) 123-456',
    email: '',
    ...overrides,
  });

  function render(response: ReturnType<HttpService['getBranches']>) {
    const http = jasmine.createSpyObj<HttpService>('HttpService', ['getBranches']);
    http.getBranches.and.returnValue(response);
    TestBed.configureTestingModule({
      imports: [BranchesComponent],
      providers: [
        provideTranslateService(),
        provideRouter([]),
        { provide: HttpService, useValue: http },
      ],
    });
    TestBed.inject(TranslateService).use('mk');
    const fixture = TestBed.createComponent(BranchesComponent);
    fixture.detectChanges();
    return { fixture, http, el: fixture.nativeElement as HTMLElement };
  }

  it('shows each branch with only the details it has', () => {
    const { el, http } = render(
      of([branch(), branch({ _id: 'b', address: '', email: 'b@sdl.mk' })]),
    );
    expect(http.getBranches).toHaveBeenCalledWith('mk');
    const cards = el.querySelectorAll('.card');
    expect(cards.length).toBe(2);
    expect(cards[0].querySelector('a[href^="tel:"]')?.getAttribute('href')).toBe(
      'tel:+38931123456',
    );
    expect(cards[0].querySelector('a[href^="mailto:"]')).toBeNull();
    expect(cards[1].querySelector('a[href^="https://www.google.com/maps"]')).toBeNull();
    expect(cards[1].querySelector('a[href^="mailto:"]')?.getAttribute('href')).toBe(
      'mailto:b@sdl.mk',
    );
    expect(el.querySelector('a[href="/volunteer"]')).not.toBeNull();
  });

  it('says so when there are none, or when loading fails', () => {
    expect(render(of([])).el.querySelector('.state')?.textContent).toContain('BRANCHES_EMPTY');
    TestBed.resetTestingModule();
    expect(
      render(throwError(() => new Error('500'))).el.querySelector('[role="alert"]'),
    ).not.toBeNull();
  });

  it('builds a map search for the address', () => {
    expect(mapLink('ул. 1', 'Куманово')).toBe(
      'https://www.google.com/maps/search/?api=1&query=%D1%83%D0%BB.%201%2C%20%D0%9A%D1%83%D0%BC%D0%B0%D0%BD%D0%BE%D0%B2%D0%BE',
    );
  });
});
