export const pbaNumber = {
  formValues: {},
  meta: {
    idPrefix: 'tbc',
    name: 'organisation-pba',
    header: 'What payment by account (PBA) numbers does your organisation have?',
    formGroupValidators: [
      {
        validatorFunc: 'duplicatedPBACheck',
        validationErrorId: 'duplicatedPBAError',
        validationLevel: 'formGroup',
        controls: 'PBANumber',
        text: 'You have entered this payment by account number more than once'
      },
      {
        validatorFunc: 'invalidPBANumberCheck',
        validationErrorId: 'invalidPBANumberError',
        validationLevel: 'formGroup',
        controls: 'PBANumber',
        text: 'Enter a valid payment by account number'
      }],
    validationHeaderErrorMessages: [
      {
        validationLevel: 'formControl',
        controlId: 'PBANumber1',
        text: 'Enter a valid payment by account number'
      }
    ],
    groups: [
      {
        inputButton: {
          label: {
            text: 'PBA number (Optional)',
            classes: 'govuk-label--m'
          },
          control: 'PBANumber1',
          type: 'inputButton',
          validators: ['pbaNumberPattern', 'pbaNumberMaxLength', 'pbaNumberMinLength', 'pbaNumberFormat'],
          validationErrors: [
            {
              validationErrorId: 'duplicatedPBAError',
              validationLevel: 'formControl',
              controls: 'PBANumber',
              text: 'You have entered this payment by account number more than once'
            },
            {
              validationErrorId: 'invalidPBANumberError',
              validationLevel: 'formControl',
              controls: 'PBANumber',
              text: 'Enter a valid payment by account number'
            }
          ],
          classes: 'govuk-width-input-button'
        }
      },
      {
        button: {
          control: 'addAnotherPBANumber',
          value: 'Add another Payment by Account number',
          type: 'button',
          classes: 'hmcts-button--secondary  hmcts-add-another__add-button',
          onEvent: 'addAnotherPBANumber'
        }
      },
      {
        button: {
          control: 'createButton',
          value: 'Continue',
          type: 'submit',
          classes: '',
          onEvent: 'continue'
        }
      }
    ]
  },
  newRoute: null
};
