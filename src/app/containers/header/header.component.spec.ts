import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { TestBed, waitForAsync } from '@angular/core/testing';
import { StoreModule } from '@ngrx/store';
import { reducers } from 'src/app/store/reducers';
import * as fromAuth from '../../../user-profile/store';
import { HeaderComponent } from './header.component';

describe('HeaderComponent', () => {
  let fixture;
  let app;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [
        StoreModule.forRoot({
          userProfile: fromAuth.reducer
        }),
        StoreModule.forFeature('app', reducers)
      ],
      declarations: [
        HeaderComponent
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA]
    }).compileComponents();
    fixture = TestBed.createComponent(HeaderComponent);
    app = fixture.debugElement.componentInstance;
  }));

  it('should create the app', () => {
    expect(app).toBeTruthy();
  });

  it('should emit navigate event', () => {
    spyOn(app.navigate, 'emit');
    app.onNavigate('dummy');
    expect(app.navigate.emit).toHaveBeenCalledWith('dummy');
  });

  it('should render the primary navigation before the phase banner', () => {
    fixture.detectChanges();

    const navigationAndBanner = fixture.nativeElement.querySelectorAll(
      'app-hmcts-primary-navigation, .govuk-phase-banner'
    );

    expect(navigationAndBanner.length).toBe(2);
    expect(navigationAndBanner[0].tagName).toBe('APP-HMCTS-PRIMARY-NAVIGATION');
    expect(navigationAndBanner[1].classList.contains('govuk-phase-banner')).toBeTrue();
  });
});
