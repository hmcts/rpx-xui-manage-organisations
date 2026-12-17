const CONTEXT_ATTRIBUTE = 'data-radio-question-context';

/**
 * Add the radio group's question to Yes/No labels so browser form-control lists
 * expose a distinct accessible name for each answer.
 */
export function addRadioQuestionContext(root: ParentNode): void {
  root.querySelectorAll<HTMLInputElement>('input[type="radio"]').forEach((radio) => {
    const answer = radio.value.trim().toLowerCase();
    if (answer !== 'yes' && answer !== 'no') {
      return;
    }

    const label = radio.labels?.item(0) ?? Array.from(root.querySelectorAll<HTMLLabelElement>('label'))
      .find((candidate) => candidate.htmlFor === radio.id);
    const question = radio.closest('fieldset')?.querySelector('legend')?.textContent?.replace(/\s+/g, ' ').trim();
    if (!label || !question) {
      return;
    }

    const existingContext = label.querySelector<HTMLElement>(`[${CONTEXT_ATTRIBUTE}]`);
    if (existingContext) {
      const contextText = `, ${question}`;
      if (existingContext.textContent !== contextText) {
        existingContext.textContent = contextText;
      }
      return;
    }

    if (label.textContent?.toLowerCase().includes(question.toLowerCase())) {
      return;
    }

    const hiddenContext = document.createElement('span');
    hiddenContext.className = 'govuk-visually-hidden';
    hiddenContext.setAttribute(CONTEXT_ATTRIBUTE, '');
    hiddenContext.textContent = `, ${question}`;
    label.append(hiddenContext);
  });
}
