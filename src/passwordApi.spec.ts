import { test, describe, beforeEach } from 'node:test';
import * as assert from 'node:assert';

import { PasswordApi, Password, FrontendError, TauriInterlayer } from './passwordApi.js';

class TauriInterlayerMock implements TauriInterlayer {
  private mockInvokeResult: any = null;
  private mockInvokeError: any = null;
  public invokeCalls: Array<{ cmd: string; args?: Record<string, unknown> }> = [];

  setMockInvokeResult(result: any) {
    this.mockInvokeResult = result;
    this.mockInvokeError = null;
  }

  setMockInvokeError(error: any) {
    this.mockInvokeError = error;
    this.mockInvokeResult = null;
  }

  async invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
    this.invokeCalls.push({ cmd, args });
    if (this.mockInvokeError) {
      throw this.mockInvokeError;
    }
    return this.mockInvokeResult as T;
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
      mockTauri.setMockInvokeResult(mockPasswords);

      const result = await passwordApi.listPasswords('masterPass');

      assert.strictEqual(result, mockPasswords, 'Result should match mock passwords');
      assert.strictEqual(mockTauri.invokeCalls.length, 1, 'invoke should be called once');
      assert.strictEqual(mockTauri.invokeCalls[0].cmd, 'list_passwords', 'invoke command should be list_passwords');
      assert.strictEqual(mockTauri.invokeCalls[0].args?.masterPassword, 'masterPass', 'masterPassword arg should be correct');
    });

    test('should throw FrontendError on invoke error', async () => {
      const mockError: FrontendError = { message: 'Failed to list' };
      mockTauri.setMockInvokeError(mockError);

      let caughtError: FrontendError | undefined;
      try {
        await passwordApi.listPasswords('masterPass');
      } catch (e) {
        caughtError = e as FrontendError;
      }

      assert.notStrictEqual(caughtError, undefined, 'Error should be caught');
      assert.strictEqual(caughtError?.message, mockError.message, 'Caught error message should match mock error');
    });
  });

  describe('savePasswords', () => {
    test('should save passwords on success', async () => {
      const passwordsToSave: Password[] = [
        { site: 'new.com', username: 'newuser', password: 'newpass' },
      ];
      mockTauri.setMockInvokeResult(null);

      await passwordApi.savePasswords('masterPass', passwordsToSave);

      assert.strictEqual(mockTauri.invokeCalls.length, 1, 'invoke should be called once');
      assert.strictEqual(mockTauri.invokeCalls[0].cmd, 'save_passwords', 'invoke command should be save_passwords');
      assert.strictEqual(mockTauri.invokeCalls[0].args?.masterPassword, 'masterPass', 'masterPassword arg should be correct');
      assert.strictEqual(mockTauri.invokeCalls[0].args?.passwords, passwordsToSave, 'passwords arg should be correct');
    });

    test('should throw FrontendError on invoke error', async () => {
      const mockError: FrontendError = { message: 'Failed to save' };
      mockTauri.setMockInvokeError(mockError);

      let caughtError: FrontendError | undefined;
      try {
        await passwordApi.savePasswords('masterPass', []);
      } catch (e) {
        caughtError = e as FrontendError;
      }

      assert.notStrictEqual(caughtError, undefined, 'Error should be caught');
      assert.strictEqual(caughtError?.message, mockError.message, 'Caught error message should match mock error');
    });
  });
});
