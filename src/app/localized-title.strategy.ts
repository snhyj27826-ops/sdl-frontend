import { Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ActivatedRouteSnapshot, RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';

import { PageMetaService } from './page-meta.service';

/** Used for pages that don't set a description of their own. */
export const DEFAULT_DESCRIPTION_KEY = 'PAGE_DESC_HOME';

// Sets each page's title and search-engine tags, in the current language.
// Routes give translation keys: `title`, and in `data` an optional
// `description` and `noindex: true` for pages search engines should skip.
@Injectable()
export class LocalizedTitleStrategy extends TitleStrategy {
  private readonly documentTitle = inject(Title);
  private readonly translate = inject(TranslateService);
  private readonly pageMeta = inject(PageMetaService);
  private routerState: RouterStateSnapshot | null = null;

  constructor() {
    super();
    this.translate.onLangChange.subscribe(() => {
      if (this.routerState) {
        this.updateTitle(this.routerState);
      }
    });
  }

  override updateTitle(routerState: RouterStateSnapshot): void {
    this.routerState = routerState;
    const titleKey = this.buildTitle(routerState);
    if (titleKey) {
      const title = this.translate.instant(titleKey);
      this.documentTitle.setTitle(title);
      this.pageMeta.setShareTitle(title);
    }
    // Pages with their own picture (news articles) replace it after loading.
    this.pageMeta.setShareImage();

    const data = deepestData(routerState?.root);
    const indexable = !data['noindex'];
    this.pageMeta.setIndexable(indexable);
    if (indexable && routerState?.url !== undefined) {
      this.pageMeta.setCanonical(routerState.url);
    }
    this.pageMeta.setDescription(
      this.translate.instant(
        (data['description'] as string | undefined) ?? DEFAULT_DESCRIPTION_KEY,
      ),
    );
  }
}

function deepestData(route: ActivatedRouteSnapshot | undefined): Record<string, unknown> {
  let data: Record<string, unknown> = {};
  for (let node = route; node; node = node.firstChild ?? undefined) {
    data = { ...data, ...node.data };
  }
  return data;
}
