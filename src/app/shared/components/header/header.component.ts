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
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { UtilsService } from 'src/app/services/utils.service';
import { MatIconButton } from '@angular/material/button';
import { MatTooltip } from '@angular/material/tooltip';
import { RouterLink, RouterLinkActive } from '@angular/router';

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
  imports: [CommonModule, TranslateModule, MatIconButton, MatTooltip, RouterLink, RouterLinkActive],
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

  constructor(
    private translate: TranslateService,
    private utils: UtilsService,
    private elementRef: ElementRef<HTMLElement>,
  ) {
    translate.setDefaultLang('mk');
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

  public openSubmenu(key: string): void {
    this.openSubmenus.add(key);
  }

  public closeSubmenu(key: string): void {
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
    document.body.style.overflow = '';
    this.resizeObserver?.disconnect();
    document.documentElement.style.removeProperty('--app-header-height');
  }
}
