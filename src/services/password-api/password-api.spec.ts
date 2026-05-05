import * as assert from 'node:assert';
import { beforeEach, describe, test } from 'node:test';
import { PasswordMock } from '../../classes/password/password.mock.js';
import { TauriInvokeError } from '../tauri-interlayer/tauri-interlayer.js';
import { TauriInterlayerMock } from '../tauri-interlayer/tauri-interlayer.mock.js';
import { ListPasswordsError, PasswordApi, SavePasswordsError } from './password-api.js';

describe('PasswordApi', () => {
  let mockTauri: TauriInterlayerMock;
  let passwordApi: PasswordApi;

  beforeEach(() => {
    mockTauri = new TauriInterlayerMock();
    passwordApi = new PasswordApi(mockTauri);
  });

  describe('listPasswords', () => {
    test('should return passwords on success', async () => {
      const mockPasswords: Array<PasswordMock> = [
        new PasswordMock(),
      ];

      mockTauri.invoke.resolves(mockPasswords);

      const result = await passwordApi.listPasswords('masterPass');

      assert.deepEqual(result, mockPasswords);
      assert.strictEqual(mockTauri.invoke.calls.length, 1);
      assert.deepStrictEqual(mockTauri.invoke.calls[0], ['list_passwords', { masterPassword: 'masterPass' }]);
    });

    test('should return ListPasswordsError on invoke error', async () => {
      const mockError: TauriInvokeError = new TauriInvokeError('Failed to list');
      mockTauri.invoke.resolves(mockError);

      const result = await passwordApi.listPasswords('masterPass');

      assert.ok(result instanceof ListPasswordsError);
      assert.strictEqual((result as ListPasswordsError).message, mockError.message);
    });
  });

  describe('savePasswords', () => {
    test('should return save result with empty warnings on success', async () => {
      const passwordsToSave: Array<PasswordMock> = [
        new PasswordMock(),
      ];

      mockTauri.invoke.resolves({ warnings: [] });

      const result = await passwordApi.savePasswords('masterPass', passwordsToSave);

      assert.deepEqual(result, { warnings: [] });
      assert.strictEqual(mockTauri.invoke.calls.length, 1);
      assert.deepStrictEqual(mockTauri.invoke.calls[0], ['save_passwords', { masterPassword: 'masterPass', passwords: passwordsToSave }]);
    });

    test('should return save result with warnings when backup failed', async () => {
      mockTauri.invoke.resolves({ warnings: ['Could not create backup directory: disk full'] });

      const result = await passwordApi.savePasswords('masterPass', []);

      assert.deepEqual(result, { warnings: ['Could not create backup directory: disk full'] });
    });

    test('should return SavePasswordsError on invoke error', async () => {
      const mockError: TauriInvokeError = new TauriInvokeError('Failed to save');
      mockTauri.invoke.resolves(mockError);

      const result = await passwordApi.savePasswords('masterPass', []);

      assert.ok(result instanceof SavePasswordsError);
      assert.strictEqual((result as SavePasswordsError).message, mockError.message);
    });
  });
});
