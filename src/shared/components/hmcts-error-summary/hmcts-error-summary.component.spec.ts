import { HmctsErrorSummaryComponent } from './hmcts-error-summary.component';

describe('HmctsErrorSummaryComponent', () => {
  let component: HmctsErrorSummaryComponent;
  let element: jasmine.SpyObj<any>;
  let documentRef: jasmine.SpyObj<any>;

  beforeEach(() => {
    element = jasmine.createSpyObj('element', ['focus', 'querySelector']);
    documentRef = jasmine.createSpyObj('document', ['getElementById']);
    component = new HmctsErrorSummaryComponent(documentRef);
  });

  it('should store incoming error messages', () => {
    const messages = [{ id: 'error-1', message: 'Required' }];

    component.errorMessages = messages;

    expect(component.messages).toEqual(messages);
  });

  it('should omit empty messages and retain grouped error text', () => {
    component.errorMessages = [
      { id: 'valid-field', message: '' },
      { id: 'invalid-field', message: ['First error', 'Second error'] }
    ];

    expect(component.messages).toEqual([{ id: 'invalid-field', message: 'First error,Second error' }]);
  });

  it('should focus the error summary once after rendering new errors', () => {
    documentRef.getElementById.and.returnValue(element);

    component.errorMessages = [{ message: 'Required' }];
    expect(element.focus).not.toHaveBeenCalled();
    component.ngAfterViewChecked();
    component.ngAfterViewChecked();

    expect(documentRef.getElementById).toHaveBeenCalledWith('errorSummary');
    expect(element.focus).toHaveBeenCalledOnceWith();
  });

  it('should report whether an element exists', () => {
    documentRef.getElementById.and.returnValues(element, null);

    expect(component.hasElement('errorSummary')).toBeTrue();
    expect(component.hasElement('missing')).toBeFalse();
  });

  it('should focus the first enabled control in a group referenced by an error', () => {
    const control = jasmine.createSpyObj('control', ['focus']);
    const event = new MouseEvent('click', { cancelable: true });
    documentRef.getElementById.and.returnValue(element);
    element.querySelector.and.returnValue(control);

    component.focusError(event, 'field-group');

    expect(event.defaultPrevented).toBeTrue();
    expect(control.focus).toHaveBeenCalledOnceWith();
  });

  it('should track messages by id, text, or index', () => {
    expect(component.trackByMessage(0, { id: 'explicit-id' })).toBe('explicit-id#0');
    expect(component.trackByMessage(1, { text: 'Message text' })).toBe('Message text#1');
    expect(component.trackByMessage(2, {})).toBe(2);
  });
});
