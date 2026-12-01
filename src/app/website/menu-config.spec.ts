import { getWebsiteMenuItems } from './menu-config';
import { HeaderMenuItem } from '@src/app/shared/components/header/header.component';
import { UtilsService } from '@src/app/services/utils.service';
import { StatuteService } from '@src/app/services/statute.service';

describe('getWebsiteMenuItems', () => {
  const flatten = (items: HeaderMenuItem[]): HeaderMenuItem[] =>
    items.flatMap((item) => [item, ...flatten(item.children ?? [])]);

  it('wires every action to navigation or the statute tab', () => {
    const utils = jasmine.createSpyObj<UtilsService>('UtilsService', ['navigateTo']);
    const statute = jasmine.createSpyObj<StatuteService>('StatuteService', ['openInNewTab']);
    const items = flatten(getWebsiteMenuItems(utils, statute));

    for (const item of items) {
      item.action?.();
    }

    expect(statute.openInNewTab).toHaveBeenCalledTimes(1);
    const navigated = utils.navigateTo.calls.allArgs().map(([route]) => `/${route}`);
    for (const item of items.filter((i) => i.action && !i.opensInNewTab)) {
      expect(navigated).toContain(item.route);
    }
  });

  it('exposes the top-level sections in order', () => {
    const items = getWebsiteMenuItems({} as UtilsService, {} as StatuteService);
    expect(items.map((i) => i.label)).toEqual([
      'about',
      'organization',
      'news',
      'public_information',
      'contact',
    ]);
  });
});
