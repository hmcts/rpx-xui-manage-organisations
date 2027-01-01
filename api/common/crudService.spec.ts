import * as chai from 'chai';
import { expect } from 'chai';
import { NextFunction } from 'express';
import 'mocha';
import * as sinon from 'sinon';
import sinonChai from 'sinon-chai';
import { mockReq, mockRes } from 'sinon-express-mock';
import { http } from '../lib/http';
import { handleDelete, handleGet, handlePost, handlePut } from './crudService';

chai.use(sinonChai);

describe('crudService', () => {
  const dummyData = {
    crudId: 'dummy',
    documentId: 'dummy',
    page: 1,
    rectangles: []
  };

  let sandbox;
  let spy: any;
  beforeEach(() => {
    sandbox = sinon.createSandbox();
  });

  afterEach(() => {
    sinon.restore();
    sandbox.restore();
  });

  describe('handleGet', () => {
    it('should make a get request', async () => {
      const req = mockReq();
      req.http = http(req);
      const res = mockRes({ data: 'ok' });
      spy = sandbox.stub(req.http, 'get').resolves(res);
      const crudPath = '/crud/12345';
      const next = sinon.mock() as NextFunction;
      const response = await handleGet(crudPath, req, next);
      expect(response.data).to.equal('ok');
      expect(spy).to.have.been.calledOnceWithExactly(crudPath);
    });
  });

  describe('handlePost', () => {
    it('should make a post request', async () => {
      const req = mockReq();
      req.http = http(req);
      const res = mockRes({ data: 'ok' });
      spy = sandbox.stub(req.http, 'post').resolves(res);
      const crudPath = '/crud/12345';
      const response = await handlePost(crudPath, dummyData, req);
      expect(response.data).to.equal('ok');
      expect(spy).to.have.been.calledOnceWithExactly(crudPath, dummyData);
    });
  });

  describe('handlePut', () => {
    it('should make a put request', async () => {
      const req = mockReq();
      req.http = http(req);
      const res = mockRes({ data: 'ok' });
      spy = sandbox.stub(req.http, 'put').resolves(res);
      const crudPath = '/crud/12345';
      const response = await handlePut(crudPath, dummyData, req);
      expect(response.data).to.equal('ok');
      expect(spy).to.have.been.calledOnceWithExactly(crudPath, dummyData);
    });
  });

  describe('handleDelete', () => {
    it('should make a delete request', async () => {
      const req = mockReq();
      req.http = http(req);
      const res = mockRes({ data: 'ok' });
      spy = sandbox.stub(req.http, 'delete').resolves(res);
      const crudPath = '/crud/12345';
      const response = await handleDelete(crudPath, dummyData, req);
      expect(response.data).to.equal('ok');
      expect(spy).to.have.been.calledOnceWithExactly(crudPath, { data: dummyData });
    });
  });
});
