import { afterEveryRender, Directive, ElementRef } from '@angular/core';
import { Title } from '@angular/platform-browser';

@Directive({ selector: 'main[appRegistrationPageTitle]' })
export class RegistrationPageTitleDirective {
  constructor(main: ElementRef<HTMLElement>, title: Title) {
    afterEveryRender(() => {
      const heading = main.nativeElement.querySelector('h1')?.textContent?.trim().replace(/\s+/g, ' ');
      if (!heading) {
        return;
      }

      const prefix = main.nativeElement.querySelector('.govuk-error-summary') ? 'Error: ' : '';
      const pageTitle = `${prefix}${heading} - GOV.UK`;
      if (title.getTitle() !== pageTitle) {
        title.setTitle(pageTitle);
      }
    });
  }
}
