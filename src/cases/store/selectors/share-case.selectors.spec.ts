import { TestBed } from '@angular/core/testing';
import { select, Store, StoreModule } from '@ngrx/store';
import { CaaCasesState, getShareCaseListState, NavigateToShareCases, reducers } from '../index';

describe('Share case selectors', () => {
  let store: Store<CaaCasesState>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        StoreModule.forRoot({}),
        StoreModule.forFeature('caaCases', reducers)
      ]
    });
    store = TestBed.inject(Store);
  });

  describe('get share case state', () => {
    it('should return search state', () => {
      const selectedCases = [{
        caseId: '1',
        caseTitle: 'James123'
      }, {
        caseId: '2',
        caseTitle: 'Steve321'
      }];
      store.dispatch(new NavigateToShareCases(selectedCases));
      let result = [];
      store.pipe(select(getShareCaseListState)).subscribe((value) => {
        result = value;
      });
      expect(result).toEqual(selectedCases);
    });
  });
});
