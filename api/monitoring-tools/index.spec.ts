import * as chai from 'chai';
import { expect } from 'chai';
import * as sinon from 'sinon';
import sinonChai from 'sinon-chai';
import { mockReq, mockRes } from 'sinon-express-mock';
import * as configuration from '../configuration';
import { APP_INSIGHTS_CONNECTION_STRING } from '../configuration/references';
import { handleConnectionStringRoute } from './index';

chai.use(sinonChai);

// Create a custom Error class for testing purposes. (Express is written in JavaScript, which allows the standard Error
// object to be augmented with properties "status", "statusCode", etc. The same is not true in TypeScript.)
// See https://stackoverflow.com/questions/41102060/typescript-extending-error-class
class AppError extends Error {
  statusCode: number;

  constructor(message?: string, statusCode?: number) {
    super(message); // 'Error' breaks prototype chain here
    this.name = 'AppError';
    Object.setPrototypeOf(this, new.target.prototype); // restore prototype chain

    this.statusCode = statusCode;
  }
}

describe('monitoring-tools index', () => {
  const req = mockReq();
  let res: any;

  beforeEach(() => {
    sinon.stub(configuration, 'getConfigValue').returns('abc123');

    // Need a new mock res for each test because res.send will be manipulated for one of the tests
    res = mockRes();
  });

  afterEach(() => {
    sinon.restore();
  });

  it('should send an HTTP response with the App Insights key value', async () => {
    // Test the function and check expectations
    await handleConnectionStringRoute(req, res);
    expect(configuration.getConfigValue).to.be.calledWith(APP_INSIGHTS_CONNECTION_STRING);
    expect(res.send).to.be.calledWith({ connectionString: 'abc123' });
  });

  /**
     * TODO: Figure out why this is failing.
     * Disabling this for now so we can at least get SOME tests running.
     */
  it('should return an HTTP error response', async () => {
    // Setup the mock res object to throw an exception on the first res.send call
    const errorCode = 599;
    const error = new AppError('Dummy error', errorCode);
    res.send.onFirstCall().throws(error);

    const errorReport = {
      apiError: { ...error },
      apiStatusCode: errorCode,
      message: 'AppInsights connection string route error'
    };

    // Test the function and check expectations
    await handleConnectionStringRoute(req, res);
    expect(res.send).to.be.calledWith(errorReport);
    expect(res.status).to.be.calledWith(errorCode);
  });
});
