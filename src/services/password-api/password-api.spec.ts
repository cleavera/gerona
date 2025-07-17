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
      mockTauri.invoke.resolves(mockPasswords);

      const result = await passwordApi.listPasswords('masterPass');

      assert.strictEqual(result, mockPasswords);
      assert.strictEqual(mockTauri.invoke.calls.length, 1);
      assert.deepStrictEqual(mockTauri.invoke.calls[0], ['list_passwords', { masterPassword: 'masterPass' }]);
    });

    test('should return ListPasswordsError on invoke error', async () => {
      const mockError: Error = new Error('Failed to list');
      mockTauri.invoke.resolves(mockError);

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
      mockTauri.invoke.resolves(null);

      const result = await passwordApi.savePasswords('masterPass', passwordsToSave);

      assert.strictEqual(result, undefined);
      assert.strictEqual(mockTauri.invoke.calls.length, 1);
      assert.deepStrictEqual(mockTauri.invoke.calls[0], ['save_passwords', { masterPassword: 'masterPass', passwords: passwordsToSave }]);
    });

    test('should return SavePasswordsError on invoke error', async () => {
      const mockError: Error = new Error('Failed to save');
      mockTauri.invoke.resolves(mockError);

      const result = await passwordApi.savePasswords('masterPass', []);

      assert.ok(result instanceof SavePasswordsError);
      assert.strictEqual((result as SavePasswordsError).message, mockError.message);
    });
  });
});
