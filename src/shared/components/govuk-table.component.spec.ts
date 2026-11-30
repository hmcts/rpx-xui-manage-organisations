import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { GovukTableComponent } from '../../../projects/gov-ui/src/lib/components/govuk-table/govuk-table.component';

describe('GovukTableComponent', () => {
  let component: GovukTableComponent;
  let fixture: ComponentFixture<GovukTableComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [GovukTableComponent],
      imports: [RouterModule]
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(GovukTableComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should expose its caption on a semantic table', () => {
    component.caption = 'Transactions';
    fixture.detectChanges();

    const table = fixture.nativeElement.querySelector('table');

    expect(table.getAttribute('role')).toBeNull();
    expect(table.querySelector('caption').textContent.trim()).toBe('Transactions');
  });
});
