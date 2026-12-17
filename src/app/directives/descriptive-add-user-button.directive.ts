import { AfterViewInit, Directive, ElementRef, Renderer2 } from '@angular/core';

@Directive({
  selector: '[appDescriptiveAddUserButton]',
  standalone: true
})
export class DescriptiveAddUserButtonDirective implements AfterViewInit {
  constructor(
    private readonly elementRef: ElementRef<HTMLElement>,
    private readonly renderer: Renderer2
  ) { }

  public ngAfterViewInit(): void {
    const addUserButton = this.elementRef.nativeElement.querySelector<HTMLButtonElement>('#btn-add-user');
    if (addUserButton?.title) {
      this.renderer.setAttribute(addUserButton, 'aria-label', addUserButton.title);
    }
  }
}
