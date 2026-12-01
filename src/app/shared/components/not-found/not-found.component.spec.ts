import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';

import { NotFoundComponent } from './not-found.component';
import { UtilsService } from '@src/app/services/utils.service';
import { StatuteService } from '@src/app/services/statute.service';

describe('NotFoundComponent', () => {
  let component: NotFoundComponent;
  let utils: jasmine.SpyObj<UtilsService>;

  beforeEach(async () => {
    utils = jasmine.createSpyObj('UtilsService', ['navigateTo']);
    await TestBed.configureTestingModule({
      imports: [NotFoundComponent],
      providers: [
        provideRouter([]),
        provideTranslateService(),
        { provide: UtilsService, useValue: utils },
        { provide: StatuteService, useValue: {} },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(NotFoundComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('builds the website menu', () => {
    expect(component.menuItems.length).toBeGreaterThan(0);
  });

  it('navigates home and to quick links', () => {
    component.goHome();
    expect(utils.navigateTo).toHaveBeenCalledWith('');
    component.navigateTo('contact');
    expect(utils.navigateTo).toHaveBeenCalledWith('contact');
  });

  it('goes back in history when there is history', () => {
    spyOnProperty(window.history, 'length').and.returnValue(3);
    const back = spyOn(window.history, 'back');
    component.goBack();
    expect(back).toHaveBeenCalled();
    expect(utils.navigateTo).not.toHaveBeenCalled();
  });

  it('goes home when there is no history', () => {
    spyOnProperty(window.history, 'length').and.returnValue(1);
    component.goBack();
    expect(utils.navigateTo).toHaveBeenCalledWith('');
  });
});
