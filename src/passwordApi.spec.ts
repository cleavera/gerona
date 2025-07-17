import { test, describe, beforeEach } from 'node:test';
import * as assert from 'node:assert';
import sinon from 'sinon';

import { PasswordApi, Password, FrontendError, TauriInterlayer } from './passwordApi.js';

class TauriInterlayerMock implements TauriInterlayer {
  public invoke: sinon.SinonStub;

  constructor() {
    this.invoke = sinon.stub();
  }
}

describe('PasswordApi', () => {
  let mockTauri: TauriInterlayerMock;
  let passwordApi: PasswordApi;

  beforeEach(() => {
    mockTauri = new TauriInterlayerMock();
    passwordApi = new PasswordApi(mockTauri);
  });

  describe('listPasswords', () => {
    test('should return passwords on success', async () => {
      const mockPasswords: Password[] = [
        { site: 'test.com', username: 'user', password: 'pass' },
      ];
      mockTauri.invoke.resolves(mockPasswords);

      const result = await passwordApi.listPasswords('masterPass');

      assert.strictEqual(result, mockPasswords);
      assert.strictEqual(mockTauri.invoke.callCount, 1);
      assert.deepStrictEqual(mockTauri.invoke.firstCall.args, ['list_passwords', { masterPassword: 'masterPass' }]);
    });

    test('should throw FrontendError on invoke error', async () => {
      const mockError: FrontendError = { message: 'Failed to list' };
      mockTauri.invoke.rejects(mockError);

      let caughtError: FrontendError | undefined;
      try {
        await passwordApi.listPasswords('masterPass');
      } catch (e) {
        caughtError = e as FrontendError;
      }

      assert.notStrictEqual(caughtError, undefined);
      assert.strictEqual(caughtError?.message, mockError.message);
    });
  });

  describe('savePasswords', () => {
    test('should save passwords on success', async () => {
      const passwordsToSave: Password[] = [
        { site: 'new.com', username: 'newuser', password: 'newpass' },
      ];
      mockTauri.invoke.resolves(null);

      await passwordApi.savePasswords('masterPass', passwordsToSave);

      assert.strictEqual(mockTauri.invoke.callCount, 1);
      assert.deepStrictEqual(mockTauri.invoke.firstCall.args, ['save_passwords', { masterPassword: 'masterPass', passwords: passwordsToSave }]);
    });

    test('should throw FrontendError on invoke error', async () => {
      const mockError: FrontendError = { message: 'Failed to save' };
      mockTauri.invoke.rejects(mockError);

      let caughtError: FrontendError | undefined;
      try {
        await passwordApi.savePasswords('masterPass', []);
      } catch (e) {
        caughtError = e as FrontendError;
      }

      assert.notStrictEqual(caughtError, undefined);
      assert.strictEqual(caughtError?.message, mockError.message);
    });
  });
});
