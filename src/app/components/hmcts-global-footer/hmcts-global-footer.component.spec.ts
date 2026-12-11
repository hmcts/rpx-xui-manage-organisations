import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { AppConstants } from '../../app.constants';
import { Helper, Navigation } from '../../containers/footer/footer.model';
import { HmctsGlobalFooterComponent } from './hmcts-global-footer.component';

describe('HmctsGlobalFooterComponent', () => {
  let component: HmctsGlobalFooterComponent;
  let fixture: ComponentFixture<HmctsGlobalFooterComponent>;

  const helpData: Helper = AppConstants.FOOTER_DATA;
  const navigationData: Navigation = AppConstants.FOOTER_DATA_NAVIGATION;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [HmctsGlobalFooterComponent],
      imports: [
        RouterTestingModule
      ]
    })
      .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(HmctsGlobalFooterComponent);
    component = fixture.componentInstance;
    component.help = helpData;
    component.navigation = navigationData;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should be created by angular', () => {
    expect(fixture).not.toBeNull();
  });

  it('should display the GOV.UK crown', () => {
    const crown = fixture.nativeElement.querySelector('.govuk-footer__crown');

    expect(crown).not.toBeNull();
    expect(crown.getAttribute('aria-hidden')).toBe('true');
    expect(crown.getAttribute('viewBox')).toBe('0 0 64 60');
  });

  it('should display the logged-in user email when provided', () => {
    component.userEmail = 'user@example.com';
    fixture.detectChanges();

    const userLabel = fixture.nativeElement.querySelector('.govuk-body-s');
    const crown = fixture.nativeElement.querySelector('.govuk-footer__crown');

    expect(userLabel.textContent).toContain('Logged in as: user@example.com');
    expect(userLabel.nextElementSibling).toBe(crown);
  });

  it('should not display the logged-in user label without an email', () => {
    component.userEmail = null;
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).not.toContain('Logged in as:');
  });

  it('should display the Site map footer link', () => {
    fixture.detectChanges();
    const siteMapLink = Array.from<HTMLAnchorElement>(
      fixture.nativeElement.querySelectorAll('.govuk-footer__link')
    ).find((link) => link.textContent.trim() === 'Site map');

    expect(siteMapLink).toBeDefined();
    expect(siteMapLink?.getAttribute('href')).toBe('/sitemap');
  });

  it('should display the GOV.UK copyright logo', () => {
    const copyrightLink = fixture.nativeElement.querySelector('.govuk-footer__copyright-logo');

    expect(copyrightLink).not.toBeNull();
    expect(copyrightLink.textContent.trim()).toBe('© Crown copyright');
    expect(copyrightLink.querySelector('img')).toBeNull();
  });
});
