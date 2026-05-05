import { Password } from '../../classes/password/password.js';
import { TauriInvokeError, TauriInterlayer } from '../tauri-interlayer/tauri-interlayer.js';

export interface TauriInvokePassword {
  site: string;
  username: string;
  password: string;
  description?: string;
}

export interface SaveResult {
  warnings: Array<string>;
}

export class ListPasswordsError extends Error {
  public static fromTauriInvokeError(tauriInvokeError: TauriInvokeError): ListPasswordsError {
    return new ListPasswordsError(tauriInvokeError.message);
  }
}

export class SavePasswordsError extends Error {
  public static fromTauriInvokeError(tauriInvokeError: TauriInvokeError): SavePasswordsError {
    return new SavePasswordsError(tauriInvokeError.message);
  }
}

export class PasswordApi {
  static #instance: PasswordApi | null = null;
  private tauri: TauriInterlayer;

  constructor(tauriInterlayer: TauriInterlayer) {
    this.tauri = tauriInterlayer;
  }

  public async listPasswords(masterPassword: string): Promise<Array<Password> | ListPasswordsError> {
    const result = await this.tauri.invoke<Array<TauriInvokePassword>>('list_passwords', { masterPassword });

    if (result instanceof TauriInvokeError) {
      return ListPasswordsError.fromTauriInvokeError(result);
    }

    return result.map((password: TauriInvokePassword) => new Password(password.site, password.username, password.password, password.description));
  }

  public async savePasswords(masterPassword: string, passwords: Array<Password>): Promise<SaveResult | SavePasswordsError> {
    const result = await this.tauri.invoke<SaveResult>('save_passwords', { masterPassword, passwords });

    if (result instanceof TauriInvokeError) {
      return SavePasswordsError.fromTauriInvokeError(result);
    }

    return result;
  }

  public static instance(): PasswordApi {
    if (this.#instance === null) {
      this.#instance = new PasswordApi(TauriInterlayer.instance());
    }

    return this.#instance;
  }
}

