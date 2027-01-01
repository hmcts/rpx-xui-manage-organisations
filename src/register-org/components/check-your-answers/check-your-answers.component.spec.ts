import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient, withInterceptorsFromDi, withXhr } from '@angular/common/http';
import { ErrorHandler } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { ExuiCommonLibModule } from '@hmcts/rpx-xui-common-lib';
import { RegisterOrgModule } from '../../register-org.module';
import { buildMockStoreProviders } from '../../testing/mock-store-state';
import { of, throwError } from 'rxjs';
import { LoggerService } from '../../../shared/services/logger.service';
import { RegistrationData } from '../../models/registration-data.model';
import { RegisterOrgService } from '../../services';
import { CheckYourAnswersComponent } from './check-your-answers.component';
import { EnvironmentService } from '../../../shared/services/environment.service';
import { ENVIRONMENT_CONFIG } from '../../../models';
import { mockEnvironmentConfig } from '../../../shared/services/environment.service.spec';
// provideHttpClient imported above

describe('CheckYourAnswersComponent', () => {
  let component: CheckYourAnswersComponent;
  let fixture: ComponentFixture<CheckYourAnswersComponent>;
  let navigate: jasmine.Spy<Router['navigate']>;
  let registerOrgService: RegisterOrgService;
  const mockLoggerService = {
    info: jasmine.createSpy('info'),
    error: jasmine.createSpy('error')
  };

  const registrationData: RegistrationData = {
    companyName: 'Minstry of Justice',
    companyHouseNumber: '11223344',
    hasDxReference: null,
    dxNumber: null,
    dxExchange: null,
    hasPBA: true,
    pbaNumbers: [
      'PBA1234567',
      'PBA1234568'
    ],
    services: [
      { key: 'AAA7', value: 'Damages' },
      { key: 'ABA3', value: 'Divorce' }
    ],
    otherServices: 'test service',
    contactDetails: {
      firstName: 'John',
      lastName: 'Davis',
      workEmailAddress: 'john.davis@testorganisation.com'
    },
    address: null,
    organisationType: null,
    inInternationalMode: true,
    regulators: [],
    regulatorRegisteredWith: null,
    hasIndividualRegisteredWithRegulator: true,
    individualRegulators: []
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [],
      // RegisterOrgModule declares CheckYourAnswersComponent and dependent components (e.g. RegulatorListComponent)
      imports: [RouterTestingModule, ReactiveFormsModule, ExuiCommonLibModule, RegisterOrgModule],
      providers: [
        { provide: LoggerService, useValue: mockLoggerService },
        EnvironmentService,
        { provide: ENVIRONMENT_CONFIG, useValue: mockEnvironmentConfig },
        provideHttpClient(withXhr(), withInterceptorsFromDi()),
        provideHttpClientTesting(),
        ...buildMockStoreProviders()
      ]
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(CheckYourAnswersComponent);
    component = fixture.componentInstance;
    registerOrgService = TestBed.inject(RegisterOrgService);
    navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    spyOn(registerOrgService, 'getRegistrationData').and.returnValue(registrationData);
    fixture.detectChanges();
  });

  afterEach(() => {
    spyOn(registerOrgService, 'persistRegistrationData').and.stub();
    fixture.destroy();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should getOrganisationType return the correct organisation type from the ref data', () => {
    const organisationType = component.getOrganisationType('SolicitorOrganisation');
    expect(organisationType).toEqual('Solicitor Organisation');
  });

  it('should display error message banner for api error', () => {
    spyOn(registerOrgService, 'postRegistration').and.returnValue(throwError(() => 'error'));
    component.cyaFormGroup.get('confirmTermsAndConditions').setValue(true);
    component.onSubmitData();
    expect(component.validationErrors).toEqual([{ id: 'confirm-terms-and-conditions', message: 'Sorry, there is a problem with the service. Try again later' }]);
    expect(component.submissionStarted).toBeFalse();
  });

  it('should show a confirmation error and prevent resubmission when navigation rejects', async () => {
    const error = new Error('Navigation failed');
    const handleError = spyOn(TestBed.inject(ErrorHandler), 'handleError');
    navigate.and.rejectWith(error);
    const postRegistration = spyOn(registerOrgService, 'postRegistration').and.returnValue(of({ organisationIdentifier: 'ORG123' }));
    component.cyaFormGroup.get('confirmTermsAndConditions').setValue(true);
    const message = 'Your registration was submitted, but we could not open the confirmation page.';

    component.onSubmitData();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(navigate).toHaveBeenCalledWith(['register-org-new', 'registration-submitted']);
    expect(handleError).toHaveBeenCalledOnceWith(error);
    expect(component.validationErrors).toEqual([{
      id: 'confirm-terms-and-conditions',
      message
    }]);
    expect(fixture.nativeElement.querySelector('#errorSummary').textContent).toContain(message);
    expect(fixture.nativeElement.querySelector('button[type="submit"]').disabled).toBeTrue();

    component.onSubmitData();
    expect(postRegistration).toHaveBeenCalledTimes(1);
  });

  it('should show a confirmation error and keep submission disabled when navigation is cancelled', async () => {
    navigate.and.resolveTo(false);
    spyOn(registerOrgService, 'postRegistration').and.returnValue(of({ organisationIdentifier: 'ORG123' }));
    component.cyaFormGroup.get('confirmTermsAndConditions').setValue(true);

    component.onSubmitData();
    await fixture.whenStable();

    expect(component.validationErrors).toEqual([{
      id: 'confirm-terms-and-conditions',
      message: 'Your registration was submitted, but we could not open the confirmation page.'
    }]);
    expect(component.submissionStarted).toBeTrue();
  });

  it('should back link navigate to the individual registered with the regulator details page', () => {
    component.registrationData.hasIndividualRegisteredWithRegulator = true;
    component.onBack();
    expect(navigate).toHaveBeenCalledWith(['register-org-new', 'individual-registered-with-regulator-details', true]);
  });

  it('should back link navigate to the individual registered with the regulator page', () => {
    component.registrationData.hasIndividualRegisteredWithRegulator = false;
    component.onBack();
    expect(navigate).toHaveBeenCalledWith(['register-org-new', 'individual-registered-with-regulator']);
  });

  it('should invoke the cancel registration journey when clicked on cancel link', () => {
    spyOn(component, 'cancelRegistrationJourney');
    component.onCancel();
    expect(component.cancelRegistrationJourney).toHaveBeenCalled();
  });
});
