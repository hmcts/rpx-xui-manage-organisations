export const organisationDx = {
  formValues: {},
  meta: {
    idPrefix: 'tbc',
    name: 'organisation-dx',
    header: 'What\'s the Document Exchange (DX) reference for your main office?',
    formGroupValidators: [],
    validationHeaderErrorMessages: [
      {
        validationLevel: 'formControl',
        controlId: 'DXnumber',
        text: 'Enter a valid document exchange number',
        href: '/register/organisation-name'
      },
      {
        validationLevel: 'formControl',
        controlId: 'DXexchange',
        text: 'Enter a valid document exchange name',
        href: '/register/organisation-name'
      }
    ],
    groups: [
      {
        input: {
          label: {
            text: 'DX number (Optional)',
            classes: 'govuk-label--m'
          },
          hint: {
            text: 'This can be up to 13 characters (including letters and numbers). For example 931NR. You don\'t need to include \'DX\'.',
            classes: 'govuk-hint'
          },
          control: 'DXnumber',
          validators: ['dxNumberMaxLength'],
          validationError: {
            value: 'Enter a valid document exchange number',
            controlId: 'DXnumber'
          },
          classes: 'govuk-!-width-two-thirds'
        }
      },
      {
        input: {
          label: {
            text: 'DX exchange (Optional)',
            classes: 'govuk-label--m'
          },
          hint: {
            text: 'This can be up to 20 characters (including letters, numbers and symbols). For example: HAYES (MIDDLESEX).',
            classes: 'govuk-hint'
          },
          control: 'DXexchange',
          validators: ['dxExchangeMaxLength'],
          validationError: {
            value: 'Enter a valid document exchange name',
            controlId: 'DXexchange'
          },
          classes: 'govuk-!-width-two-thirds'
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
