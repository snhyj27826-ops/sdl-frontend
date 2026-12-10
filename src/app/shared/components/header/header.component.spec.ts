import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { TranslateService, provideTranslateService } from '@ngx-translate/core';
import { provideNoopAnimations } from '@angular/platform-browser/animations';

import { HeaderComponent, HeaderMenuItem } from './header.component';
import { UtilsService } from '@src/app/services/utils.service';

describe('HeaderComponent', () => {
  let fixture: ComponentFixture<HeaderComponent>;
  let component: HeaderComponent;
  let utils: jasmine.SpyObj<UtilsService>;
  let el: HTMLElement;

  const leafAction = jasmine.createSpy('leafAction');
  const menu: HeaderMenuItem[] = [
    { label: 'home', route: '/', action: leafAction },
    {
      label: 'about',
      route: '/about',
      hasChildren: true,
      children: [
        { label: 'sdl', route: '/about/sdl' },
        {
          label: 'bodies',
          route: '/about/bodies',
          hasChildren: true,
          children: [{ label: 'central', route: '/about/bodies/central' }],
        },
      ],
    },
    { label: 'hidden', route: '/hidden', hidden: true },
  ];

  const setup = (savedLanguage: string | null = null) => {
    localStorage.removeItem('language');
    if (savedLanguage) localStorage.setItem('language', savedLanguage);
    utils = jasmine.createSpyObj('UtilsService', ['navigateTo']);

    TestBed.configureTestingModule({
      imports: [HeaderComponent],
      providers: [
        provideTranslateService(),
        provideRouter([]),
        provideNoopAnimations(),
        { provide: UtilsService, useValue: utils },
      ],
    });
    fixture = TestBed.createComponent(HeaderComponent);
    component = fixture.componentInstance;
    component.menuItems = menu;
    fixture.detectChanges();
    el = fixture.nativeElement;
  };

  afterEach(() => localStorage.removeItem('language'));

  it('uses the saved language or falls back to Macedonian', () => {
    setup('sr');
    expect(TestBed.inject(TranslateService).getCurrentLang()).toBe('sr');
    TestBed.resetTestingModule();

    setup('de');
    expect(TestBed.inject(TranslateService).getCurrentLang()).toBe('mk');
  });

  it('switches and persists the language', () => {
    setup();
    component.switchLanguage('en');
    expect(TestBed.inject(TranslateService).getCurrentLang()).toBe('en');
    expect(localStorage.getItem('language')).toBe('en');
  });

  it('renders top-level items and opens a dropdown with grouped sections on click', () => {
    setup();
    expect(el.querySelectorAll('.nav-links > .nav-link-wrapper').length).toBe(3);
    expect(el.querySelector('.submenu')).toBeNull();

    const button = el.querySelector('.nav-link-button') as HTMLButtonElement;
    expect(button.getAttribute('aria-expanded')).toBe('false');
    button.click();
    fixture.detectChanges();
    expect(button.classList).toContain('open');
    expect(button.getAttribute('aria-expanded')).toBe('true');

    // Nested sections show inline as a labelled group, not as a second flyout.
    const links = [...el.querySelectorAll('.submenu .submenu-item')].map((a) => a.textContent!.trim());
    expect(links).toEqual(['sdl', 'central']);
    expect(el.querySelector('.submenu-group .submenu-heading')!.textContent).toContain('bodies');
    expect(el.querySelectorAll('.submenu .submenu').length).toBe(0);

    button.click();
    fixture.detectChanges();
    expect(el.querySelector('.submenu')).toBeNull();
  });

  it('opens on hover and closes shortly after the pointer leaves', () => {
    jasmine.clock().install();
    try {
      setup();
      const wrapper = el.querySelectorAll('.nav-links > .nav-link-wrapper')[1];
      wrapper.dispatchEvent(new Event('mouseenter'));
      expect(component.isSubmenuOpen('about-1')).toBeTrue();

      // Coming back within the delay keeps it open.
      wrapper.dispatchEvent(new Event('mouseleave'));
      jasmine.clock().tick(HeaderComponent.CLOSE_DELAY_MS - 50);
      wrapper.dispatchEvent(new Event('mouseenter'));
      jasmine.clock().tick(HeaderComponent.CLOSE_DELAY_MS);
      expect(component.isSubmenuOpen('about-1')).toBeTrue();

      wrapper.dispatchEvent(new Event('mouseleave'));
      expect(component.isSubmenuOpen('about-1')).toBeTrue();
      jasmine.clock().tick(HeaderComponent.CLOSE_DELAY_MS);
      expect(component.isSubmenuOpen('about-1')).toBeFalse();
    } finally {
      jasmine.clock().uninstall();
    }
  });

  it('keeps only one dropdown open', () => {
    setup();
    component.openSubmenu('a-1');
    component.toggleDropdown('b-2');
    expect(component.isSubmenuOpen('a-1')).toBeFalse();
    expect(component.isSubmenuOpen('b-2')).toBeTrue();
  });

  it('closes on Escape, when focus leaves, and after choosing a link', () => {
    setup();
    component.openSubmenu('about-1');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(component.isSubmenuOpen('about-1')).toBeFalse();

    const wrapper = el.querySelectorAll('.nav-links > .nav-link-wrapper')[1] as HTMLElement;
    const button = wrapper.querySelector('button')!;
    component.openSubmenu('about-1');
    fixture.detectChanges();
    const link = wrapper.querySelector('.submenu-item') as HTMLElement;

    // Moving focus inside the dropdown keeps it open; leaving it closes it.
    component.onSubmenuFocusOut(
      { currentTarget: wrapper, relatedTarget: link } as unknown as FocusEvent,
      'about-1',
    );
    expect(component.isSubmenuOpen('about-1')).toBeTrue();
    component.onSubmenuFocusOut(
      { currentTarget: wrapper, relatedTarget: document.body } as unknown as FocusEvent,
      'about-1',
    );
    expect(component.isSubmenuOpen('about-1')).toBeFalse();

    button.click();
    fixture.detectChanges();
    (wrapper.querySelector('.submenu-item') as HTMLElement).click();
    expect(component.isSubmenuOpen('about-1')).toBeFalse();
  });

  it('marks the section containing the current page', async () => {
    setup();
    const router = TestBed.inject(Router);
    router.resetConfig([{ path: '**', children: [] }]);
    const about = menu[1];

    await router.navigateByUrl('/about/bodies/central/member');
    expect(component.isSectionActive(about)).toBeTrue();

    await router.navigateByUrl('/contact');
    expect(component.isSectionActive(about)).toBeFalse();
    expect(component.isSectionActive(menu[0])).toBeFalse();
  });

  it('closes submenus on outside clicks only', () => {
    setup();
    component.openSubmenu('about-1');
    const inside = el.querySelector('.nav-link-wrapper') as HTMLElement;
    component.onDocumentClick({ target: inside } as unknown as MouseEvent);
    expect(component.isSubmenuOpen('about-1')).toBeTrue();

    document.body.click();
    expect(component.isSubmenuOpen('about-1')).toBeFalse();
  });

  it('runs leaf actions', () => {
    setup();
    (el.querySelector('a.nav-link') as HTMLElement).click();
    expect(leafAction).toHaveBeenCalled();
  });

  it('emits the primary button click and toggles the application button', () => {
    setup();
    const clicks = jasmine.createSpy('clicks');
    component.primaryButtonClick.subscribe(clicks);
    expect(el.querySelector('.application-btn')).toBeNull();

    (el.querySelector('button.header-btn') as HTMLButtonElement).click();
    expect(clicks).toHaveBeenCalledTimes(1);

    fixture.componentRef.setInput('showApplicationButton', true);
    fixture.componentRef.setInput('showPrimaryButton', false);
    fixture.detectChanges();
    expect(el.querySelector('.application-btn')).not.toBeNull();
    expect(el.querySelector('button.header-btn')).toBeNull();
  });

  describe('mobile menu', () => {
    beforeEach(() => {
      setup();
      (el.querySelector('.hamburger-btn') as HTMLButtonElement).click();
      fixture.detectChanges();
    });

    afterEach(() => (document.body.style.overflow = ''));

    it('locks scrolling while open', () => {
      expect(component.isMobileMenuOpen).toBeTrue();
      expect(document.body.style.overflow).toBe('hidden');

      component.toggleMobileMenu();
      expect(document.body.style.overflow).toBe('');
    });

    it('expands nested items', () => {
      (el.querySelector('.mobile-nav-link-btn') as HTMLButtonElement).click();
      fixture.detectChanges();
      expect(el.querySelectorAll('.mobile-submenu-item').length).toBe(2);

      (el.querySelector('.mobile-submenu-item .mobile-nav-link-btn') as HTMLButtonElement).click();
      fixture.detectChanges();
      expect(el.querySelectorAll('.mobile-submenu-item').length).toBe(3);
    });

    it('closes after following a link', () => {
      (el.querySelector('a.mobile-nav-link') as HTMLElement).click();
      expect(leafAction).toHaveBeenCalled();
      expect(component.isMobileMenuOpen).toBeFalse();
    });

    it('closes before emitting the primary click / navigating to register', () => {
      const clicks = jasmine.createSpy('clicks');
      component.primaryButtonClick.subscribe(clicks);
      (el.querySelector('.register-btn') as HTMLButtonElement).click();
      expect(clicks).toHaveBeenCalled();
      expect(component.isMobileMenuOpen).toBeFalse();

      component.handleMobileRegisterClick();
      expect(utils.navigateTo).toHaveBeenCalledWith('dashboard/register');
    });

    it('closes from the backdrop and the Escape key', () => {
      (el.querySelector('.mobile-menu-backdrop') as HTMLElement).click();
      fixture.detectChanges();
      expect(component.isMobileMenuOpen).toBeFalse();
      expect(el.querySelector('.mobile-menu-container')).toBeNull();
      expect(document.body.style.overflow).toBe('');

      component.onEscape();
      expect(component.isMobileMenuOpen).toBeFalse();

      component.toggleMobileMenu();
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      expect(component.isMobileMenuOpen).toBeFalse();
    });

    it('uses the site font and marks open sections', () => {
      const button = el.querySelector('.mobile-nav-link-btn') as HTMLButtonElement;
      expect(getComputedStyle(button).fontFamily).toBe(getComputedStyle(document.body).fontFamily);
      expect(button.getAttribute('aria-expanded')).toBe('false');

      button.click();
      fixture.detectChanges();
      expect(button.classList).toContain('open');
      expect(button.getAttribute('aria-expanded')).toBe('true');
    });

    it('restores scrolling on destroy', () => {
      fixture.destroy();
      expect(document.body.style.overflow).toBe('');
    });
  });
});
