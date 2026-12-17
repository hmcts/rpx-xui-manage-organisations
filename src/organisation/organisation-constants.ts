
const pbaErrorMessage = 'Enter a payment by account number, for example PBA1234567 ';
const pbaErrorMessages = [`There is a problem. ${pbaErrorMessage} `];
const errorMessagePlaceHolder = 'xxxxxxxxxx';
const pbaServerErrorMessages = 'There is problem with the services, please try again later';
const pbaErrorAlreadyUsedHeaderMessage = `This payment by account number ${errorMessagePlaceHolder} has already been used.`;
const pbaErrorAlreadyUsedHeaderMessages = [`This payment by account number ${errorMessagePlaceHolder} has already been used. `];
const pbaErrorAlreadyUsedMessages = [`${pbaErrorAlreadyUsedHeaderMessage} Check that you entered the payment by account number correctly. You should also check if your organisation has already been registered. If you are still having problems, contact HMCTS.`];
const pbaErrorEnteredMoreThanOnceMessage = `This payment by account number ${errorMessagePlaceHolder} has been entered more than once.`;
const pbaErroEnteredMoreThanOnceHeaderMessages = [`There is a problem. ${pbaErrorEnteredMoreThanOnceMessage} `];

//     You have entered this PBA number more than once

const statusCodes = {
  serverErrors: [0, 500, 502, 503, 504]
};

/**
 * Feed to create inputs for changing the PBA
 */
const pbaInputFeed = [
  {
    config: {
      label: 'PBA number 1 (optional)',
      hint: '',
      name: 'pba1',
      id: 'pba1',
      type: 'text',
      classes: ''
    }
  },
  {
    config: {
      label: 'PBA number 2 (optional)',
      hint: '',
      name: 'pba2',
      id: 'pba2',
      type: 'text',
      classes: ''
    }
  }
];

export class OrgManagerConstants {
  public static readonly PBA_INPUT_FEED = pbaInputFeed;
  public static readonly PBA_MESSAGE_PLACEHOLDER = errorMessagePlaceHolder;
  public static readonly PBA_ERROR_MESSAGES = pbaErrorMessages;
  public static readonly PBA_ERROR_MESSAGE = pbaErrorMessage;
  public static readonly PBA_ERROR_ALREADY_USED_MESSAGES = pbaErrorAlreadyUsedMessages;
  public static readonly PBA_ERROR_ALREADY_USED_HEADER_MESSAGES = pbaErrorAlreadyUsedHeaderMessages;
  public static readonly STATUS_CODES = statusCodes;
  public static readonly PBA_SERVER_ERROR_MESSAGE = pbaServerErrorMessages;
  public static readonly PBA_ERROR_ENTERED_MORE_THAN_ONCE_MESSAGE = pbaErrorEnteredMoreThanOnceMessage;
  public static readonly PBA_ERROR_ENTERED_MORE_THAN_ONCE_HEADER_MESSAGE = pbaErroEnteredMoreThanOnceHeaderMessages;
}

export class ErrorMessage {
  public pbaNumber: string;
  public error: string;
  public headerError: string;
}

