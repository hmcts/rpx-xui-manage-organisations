import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';

import { RadiobuttonComponent } from './radiobutton.component';

describe('RadiobuttonComponent', () => {
  let component: RadiobuttonComponent;
  let fixture: ComponentFixture<RadiobuttonComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [RadiobuttonComponent],
      imports: [ReactiveFormsModule],
      schemas: [NO_ERRORS_SCHEMA]
    }).compileComponents();

    fixture = TestBed.createComponent(RadiobuttonComponent);
    component = fixture.componentInstance;
    component.group = new FormGroup({ haveDx: new FormControl('') });
    component.control = 'haveDx';
    component.items = [
      { value: 'yes', text: 'Yes', hiddenAccessibilityText: 'Do you have a DX reference for your main office?' },
      { value: 'no', text: 'No', hiddenAccessibilityText: 'Do you have a DX reference for your main office?' }
    ];
    fixture.detectChanges();
  });

  it('includes the question context in each radio accessible name', () => {
    const radioInputs: HTMLInputElement[] = Array.from(fixture.nativeElement.querySelectorAll('input[type="radio"]'));
    const accessibleNames = radioInputs.map((input) =>
      input.labels?.[0].textContent.replace(/\s+/g, ' ').trim()
    );

    expect(accessibleNames).toEqual([
      'Yes, Do you have a DX reference for your main office?',
      'No, Do you have a DX reference for your main office?'
    ]);
  });
});
