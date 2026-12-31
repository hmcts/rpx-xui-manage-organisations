import { expect } from 'chai';
import { MatchersV3 } from '@pact-foundation/pact';
import { consumerRequest } from '../settings/consumer-request';
import { PactV3TestSetup } from '../settings/provider.mock';

const { like } = MatchersV3;
const pactSetUp = new PactV3TestSetup({ provider: 'acc_manageCaseAssignment', port: 8000 });

describe('Get cases from acc', () => {
  let context: ReturnType<typeof consumerRequest>;

  before(async () => {
    pactSetUp.provider.addInteraction({
      states: [{ description: 'Get list of cases' }],
      uponReceiving: 'A list of case ids',
      withRequest: {
        method: 'GET',
        path: '/case-assignments',
        query: { case_ids: '123456789' },
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer some-access-token',
          ServiceAuthorization: 'serviceAuthToken'
        }
      },
      willRespondWith: {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: { case_assignments: [{
          case_id: like('123456789'),
          shared_with: [{
            case_roles: like([]),
            email: like('test@email.com'),
            first_name: like('Joe'),
            idam_id: like('a123456789'),
            last_name: like('Smith')
          }]
        }] }
      }
    });
  });

  after(async () => {
    context?.restore();
  });

  it('returns case assignments for the requested case IDs', async () => {
    await pactSetUp.provider.executeTest(async (mockServer) => {
      context = consumerRequest(mockServer.url, {
        case_ids: '123456789'
      });
      const { getCases } = context.load('../../../../caseshare/real-api');

      await getCases(context.req, context.res, context.next);

      const dto = context.rawResponse.case_assignments;
      expect(dto).to.be.not.null;
      expect(dto[0].case_id).to.equal('123456789');
      expect(dto[0].shared_with[0].case_roles).to.deep.equal([]);
      expect(dto[0].shared_with[0].first_name).to.equal('Joe');
    });
  });
});
