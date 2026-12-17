export const organisationHaveSra = {
  formValues: {},
  meta: {
    idPrefix: 'tbc',
    name: 'sra',
    header: 'Do you have an organisation Solicitors Regulation Authority (SRA) ID?',
    formGroupValidators: [],
    validationHeaderErrorMessages: [
      {
        validationLevel: 'formControl',
        controlId: 'haveSra',
        text: 'Tell us if you have an organisation SRA ID',
        href: '/register/organisation-address'
      }
    ],
    groups: [
      {
        fieldset: [
          {
            radios: {
              control: 'haveSra',
              classes: 'govuk-radios--inline',
              validators: ['required'],
              validationError: {
                value: 'Tell us if you have an organisation SRA ID',
                controlId: 'haveSra'
              },
              radioGroup: [
                {
                  value: 'yes',
                  text: 'Yes',
                  hiddenAccessibilityText: 'Do you have an organisation Solicitors Regulation Authority (SRA) ID?'
                },
                {
                  value: 'no',
                  text: 'No',
                  hiddenAccessibilityText: 'Do you have an organisation Solicitors Regulation Authority (SRA) ID?'
                }
              ]
            }
          }
        ]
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
