import {
  AfterViewInit,
  Component,
  ElementRef,
  Input,
  Output,
  EventEmitter,
  HostListener,
  SimpleChanges,
  OnChanges,
  OnDestroy,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateService, TranslatePipe } from '@ngx-translate/core';
import { UtilsService } from '@src/app/services/utils.service';
import { MatIconButton } from '@angular/material/button';
import { MatTooltip } from '@angular/material/tooltip';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';

export interface HeaderMenuItem {
  label: string;
  route: string;
  action?: () => void;
  hasChildren?: boolean;
  hidden?: boolean;
  opensInNewTab?: boolean;
  children?: HeaderMenuItem[];
}

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss'],
  standalone: true,
  imports: [CommonModule, TranslatePipe, MatIconButton, MatTooltip, RouterLink, RouterLinkActive],
})
export class HeaderComponent implements OnChanges, AfterViewInit, OnDestroy {
  @Input() menuItems: HeaderMenuItem[] = [];
  @Input() logoText: string = 'СДЛ';
  @Input() primaryButtonLabel: string = 'SIGN_IN';
  @Input() showPrimaryButton: boolean = true;
  @Input() showApplicationButton = false;

  @Output() primaryButtonClick = new EventEmitter<void>();

  public openSubmenus: Set<string> = new Set();
  public isMobileMenuOpen = false;

  private resizeObserver?: ResizeObserver;
  private closeTimer?: ReturnType<typeof setTimeout>;
  private readonly router = inject(Router);

  /** How long a desktop dropdown stays open after the pointer leaves it. */
  static readonly CLOSE_DELAY_MS = 200;

  constructor(
    private translate: TranslateService,
    private utils: UtilsService,
    private elementRef: ElementRef<HTMLElement>,
  ) {
    translate.setFallbackLang('mk');
    const savedLang = localStorage.getItem('language');
    this.translate.use(
      savedLang === 'en' || savedLang === 'sr' || savedLang === 'mk' ? savedLang : 'mk',
    );
  }

  public ngOnChanges(changes: SimpleChanges): void {}

  public switchLanguage(lang: string) {
    this.translate.use(lang);
    localStorage.setItem('language', lang);
  }

  public handlePrimaryButtonClick(): void {
    this.primaryButtonClick.emit();
  }

  public toggleSubmenu(key: string, event?: Event): void {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    if (this.openSubmenus.has(key)) {
      this.openSubmenus.delete(key);
    } else {
      this.openSubmenus.add(key);
    }
  }

  /** Desktop: opens one dropdown and closes any other. */
  public openSubmenu(key: string): void {
    this.cancelClose();
    this.openSubmenus.clear();
    this.openSubmenus.add(key);
  }

  /** Desktop: click, tap or keyboard toggle of a top-level dropdown. */
  public toggleDropdown(key: string, event?: Event): void {
    event?.preventDefault();
    event?.stopPropagation();
    if (this.openSubmenus.has(key)) this.closeSubmenu(key);
    else this.openSubmenu(key);
  }

  /** Desktop: closes after a short delay, so a slip of the pointer doesn't. */
  public closeSubmenuSoon(key: string): void {
    this.cancelClose();
    this.closeTimer = setTimeout(() => this.closeSubmenu(key), HeaderComponent.CLOSE_DELAY_MS);
  }

  public onSubmenuFocusOut(event: FocusEvent, key: string): void {
    const wrapper = event.currentTarget as HTMLElement;
    if (!wrapper.contains(event.relatedTarget as Node | null)) this.closeSubmenu(key);
  }

  public closeAllSubmenus(): void {
    this.cancelClose();
    this.openSubmenus.clear();
  }

  /** True when the current page is inside this menu section. */
  public isSectionActive(item: HeaderMenuItem): boolean {
    return (item.children ?? []).some(
      (child) =>
        (!child.opensInNewTab &&
          this.router.isActive(child.route, {
            paths: 'subset',
            queryParams: 'ignored',
            fragment: 'ignored',
            matrixParams: 'ignored',
          })) ||
        this.isSectionActive(child),
    );
  }

  private cancelClose(): void {
    clearTimeout(this.closeTimer);
    this.closeTimer = undefined;
  }

  public closeSubmenu(key: string): void {
    this.cancelClose();
    this.openSubmenus.delete(key);
  }

  public isSubmenuOpen(key: string): boolean {
    return this.openSubmenus.has(key);
  }

  @HostListener('document:click', ['$event'])
  public onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.nav-link-wrapper') && !target.closest('.mobile-menu-overlay')) {
      this.openSubmenus.clear();
    }
  }

  public getSubmenuKey(item: HeaderMenuItem, index: number): string {
    return `${item.label}-${index}`;
  }

  public toggleMobileMenu(): void {
    this.isMobileMenuOpen = !this.isMobileMenuOpen;
    if (this.isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
  }

  public closeMobileMenu(): void {
    this.isMobileMenuOpen = false;
    document.body.style.overflow = '';
  }

  @HostListener('document:keydown.escape')
  public onEscape(): void {
    if (this.isMobileMenuOpen) this.closeMobileMenu();
    this.closeAllSubmenus();
  }

  public handleMobilePrimaryClick(): void {
    this.closeMobileMenu();
    this.primaryButtonClick.emit();
  }

  public handleMobileRegisterClick(): void {
    this.closeMobileMenu();
    this.utils.navigateTo('dashboard/register');
  }

  public ngAfterViewInit(): void {
    // Expose the header's rendered height (flags bar + menubar) so pages can size
    // full-viewport sections, e.g. the homepage hero carousel.
    const host = this.elementRef.nativeElement;
    const setHeight = () =>
      document.documentElement.style.setProperty(
        '--app-header-height',
        `${host.getBoundingClientRect().height}px`,
      );

    setHeight();
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(setHeight);
      this.resizeObserver.observe(host);
    }
  }

  public ngOnDestroy(): void {
    this.cancelClose();
    document.body.style.overflow = '';
    this.resizeObserver?.disconnect();
    document.documentElement.style.removeProperty('--app-header-height');
  }
}
