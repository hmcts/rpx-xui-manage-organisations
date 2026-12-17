import { Component, OnDestroy, OnInit, ChangeDetectionStrategy, ErrorHandler, inject } from '@angular/core';
import { Navigation, Router } from '@angular/router';
import { RegistrationData } from '../../models/registration-data.model';
import { RegisterOrgService } from '../../services/index';

@Component({
  selector: 'app-prd-register-component',
  templateUrl: './register-org.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})

export class RegisterComponent implements OnInit, OnDestroy {
  protected readonly errorHandler = inject(ErrorHandler);

  private isRegistrationJourneyCancelled = false;
  private readonly routerCurrentNavigation: Navigation | null;
  public registrationData: RegistrationData;
  constructor(public readonly router: Router,
    public readonly registerOrgService: RegisterOrgService) {
    this.routerCurrentNavigation = this.router.currentNavigation?.();
  }

  public get currentNavigation(): Navigation | null {
    return this.routerCurrentNavigation;
  }

  public ngOnInit(): void {
    this.initialiseRegistrationJourney();
  }

  public ngOnDestroy(): void {
    // Registration data in the session storage must have been deleted if the user cancelled the registration journey
    // and the property "isRegistrationJourneyCancelled" must be true.
    // Persisting registration data is required only if the user continues with the registration journey
    // i.e. registration data already exists in the session storage.
    if (!this.isRegistrationJourneyCancelled) {
      this.registerOrgService.persistRegistrationData(this.registrationData);
    }
  }

  public cancelRegistrationJourney(): void {
    const confirmed = globalThis.confirm('Cancel will erase all the data you have entered and exit from the registration journey. Are you sure you want to continue?');
    if (confirmed) {
      this.isRegistrationJourneyCancelled = true;
      this.registerOrgService.removeRegistrationData();
      this.router.navigate([this.registerOrgService.REGISTER_ORG_NEW_ROUTE, 'register']).catch((error) => this.errorHandler.handleError(error));
    }
  }

  protected navigateBack(...previousStep: string[]): void {
    const previousUrl = this.currentNavigation?.previousNavigation?.finalUrl?.toString();
    const destination = previousUrl?.includes(this.registerOrgService.CHECK_YOUR_ANSWERS_ROUTE)
      ? [this.registerOrgService.CHECK_YOUR_ANSWERS_ROUTE]
      : previousStep;
    this.router.navigate([this.registerOrgService.REGISTER_ORG_NEW_ROUTE, ...destination])
      .catch((error) => this.errorHandler.handleError(error));
  }

  private initialiseRegistrationJourney(): void {
    this.isRegistrationJourneyCancelled = false;
    this.registrationData = this.registerOrgService.getRegistrationData();
  }
}
