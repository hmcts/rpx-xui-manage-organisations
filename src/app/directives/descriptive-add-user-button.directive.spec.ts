import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DescriptiveAddUserButtonDirective } from './descriptive-add-user-button.directive';

@Component({
  template: `
    <div appDescriptiveAddUserButton>
      <button id="btn-add-user" title="Add user to selected cases">Add</button>
    </div>
  `,
  standalone: false
})
class TestComponent {}

describe('DescriptiveAddUserButtonDirective', () => {
  let fixture: ComponentFixture<TestComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [TestComponent],
      imports: [DescriptiveAddUserButtonDirective]
    });

    fixture = TestBed.createComponent(TestComponent);
    fixture.detectChanges();
  });

  it('uses the descriptive button title as its accessible name', () => {
    const addUserButton: HTMLButtonElement = fixture.nativeElement.querySelector('#btn-add-user');

    expect(addUserButton.getAttribute('aria-label')).toBe('Add user to selected cases');
  });
});
