import * as assert from 'node:assert';
import { beforeEach, describe, test } from 'node:test';
import { TauriInterlayerMock } from '../tauri-interlayer/tauri-interlayer.mock';
import { ListPasswordsError, PasswordApi, SavePasswordsError } from './password-api';
import { Password } from './password-api.interface';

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

      assert.strictEqual(result, mockPasswords);
      assert.strictEqual(mockTauri.invoke.callCount, 1);
      assert.deepStrictEqual(mockTauri.invoke.firstCall.args, ['list_passwords', { masterPassword: 'masterPass' }]);
    });

    test('should return ListPasswordsError on invoke error', async () => {
      const mockError: Error = new Error('Failed to list');
      mockTauri.setMockInvokeError(mockError);

      const result = await passwordApi.listPasswords('masterPass');

      assert.ok(result instanceof ListPasswordsError);
      assert.strictEqual((result as ListPasswordsError).message, mockError.message);
    });
  });

  describe('savePasswords', () => {
    test('should save passwords on success', async () => {
      const passwordsToSave: Password[] = [
        { site: 'new.com', username: 'newuser', password: 'newpass' },
      ];
      mockTauri.setMockInvokeResult(null);

      const result = await passwordApi.savePasswords('masterPass', passwordsToSave);

      assert.strictEqual(result, undefined);
      assert.strictEqual(mockTauri.invoke.callCount, 1);
      assert.deepStrictEqual(mockTauri.invoke.firstCall.args, ['save_passwords', { masterPassword: 'masterPass', passwords: passwordsToSave }]);
    });

    test('should return SavePasswordsError on invoke error', async () => {
      const mockError: Error = new Error('Failed to save');
      mockTauri.setMockInvokeError(mockError);

      const result = await passwordApi.savePasswords('masterPass', []);

      assert.ok(result instanceof SavePasswordsError);
      assert.strictEqual((result as SavePasswordsError).message, mockError.message);
    });
  });
});
