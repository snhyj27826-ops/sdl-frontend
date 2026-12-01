import { Route } from '@angular/router';

import { routes } from './app.routes';
import { AuthGuard } from './auth.guard';
import { env } from '@src/environment';

describe('app routes', () => {
  const flatten = (list: Route[], prefix = ''): (Route & { fullPath: string })[] =>
    list.flatMap((route) => {
      const fullPath = [prefix, route.path].filter(Boolean).join('/');
      return [{ ...route, fullPath }, ...flatten(route.children ?? [], fullPath)];
    });

  const all = flatten(routes);
  const byPath = (path: string) => all.find((r) => r.fullPath === path);

  it('serves the full site outside construction mode', () => {
    expect(env.constructionMode).toBeFalse();
    expect(all.length).toBeGreaterThan(20);
  });

  it('gives every page a translated title', () => {
    for (const route of all.filter((r) => r.component && !r.children)) {
      expect(route.title)
        .withContext(route.fullPath)
        .toMatch(/^PAGE_TITLE_[A-Z_]+$/);
    }
  });

  it('has unique paths', () => {
    const paths = all.filter((r) => !r.children).map((r) => r.fullPath);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it('protects the dashboard board only', () => {
    expect(byPath('dashboard/board')?.canActivate).toEqual([AuthGuard]);
    expect(all.filter((r) => r.canActivate).length).toBe(1);
  });

  it('passes the member category to biography pages', () => {
    for (const [path, category] of [
      ['organization/president', 'president'],
      ['organization/vice-president', 'vice-president'],
      ['organization/secretary-general', 'secretary-general'],
      ['public-information/contact-person', 'contact-person'],
    ]) {
      expect(byPath(path)?.data?.['category']).withContext(path).toBe(category);
    }
  });

  it('redirects the old central committee URL and ends with a 404 catch-all', () => {
    expect(byPath('organization/central-committee')?.redirectTo).toBe(
      'public-information/party-bodies/central-committee',
    );
    expect(routes[routes.length - 1].path).toBe('**');
  });
});
