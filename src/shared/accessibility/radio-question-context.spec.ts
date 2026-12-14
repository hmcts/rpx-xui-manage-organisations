import { addRadioQuestionContext } from './radio-question-context';

describe('addRadioQuestionContext', () => {
  it('adds the fieldset question to each Yes and No radio label', () => {
    const root = document.createElement('div');
    root.innerHTML = `
      <fieldset>
        <legend>Is the Probate practitioner named in the will as an executor?</legend>
        <input id="named-yes" type="radio" name="named" value="Yes">
        <label for="named-yes">Yes</label>
        <input id="named-no" type="radio" name="named" value="No">
        <label for="named-no">No</label>
      </fieldset>
      <fieldset>
        <legend>Is the Probate practitioner acting as an executor?</legend>
        <input id="acting-yes" type="radio" name="acting" value="Yes">
        <label for="acting-yes">Yes</label>
        <input id="acting-no" type="radio" name="acting" value="No">
        <label for="acting-no">No</label>
      </fieldset>
    `;

    addRadioQuestionContext(root);

    const accessibleNames = Array.from(root.querySelectorAll('label'), (label) =>
      label.textContent?.replace(/\s+/g, ' ').trim()
    );

    expect(accessibleNames).toEqual([
      'Yes, Is the Probate practitioner named in the will as an executor?',
      'No, Is the Probate practitioner named in the will as an executor?',
      'Yes, Is the Probate practitioner acting as an executor?',
      'No, Is the Probate practitioner acting as an executor?'
    ]);
    expect(root.querySelectorAll('.govuk-visually-hidden[data-radio-question-context]').length).toBe(4);
  });

  it('does not change non-Yes/No options or duplicate existing question context', () => {
    const root = document.createElement('div');
    root.innerHTML = `
      <fieldset>
        <legend>Do you have a document exchange reference?</legend>
        <input id="answer-yes" type="radio" name="answer" value="yes">
        <label for="answer-yes">Yes <span class="govuk-visually-hidden">Do you have a document exchange reference?</span></label>
        <input id="answer-other" type="radio" name="answer" value="other">
        <label for="answer-other">Other</label>
      </fieldset>
    `;

    addRadioQuestionContext(root);
    addRadioQuestionContext(root);

    expect(root.querySelectorAll('[data-radio-question-context]').length).toBe(0);
    expect(root.querySelector('label[for="answer-other"]')?.textContent).toBe('Other');
  });
});
