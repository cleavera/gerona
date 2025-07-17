import { Password } from '../../classes/password/password';
import { TauriInvokeError, TauriInvokeInterlayer } from '../tauri-interlayer/tauri-interlayer';

export interface TauriInvokePassword {
  site: string;
  username: string;
  password: string;
  description?: string;
}

export class ListPasswordsError extends Error {
  public static fromTauriInvokeError(tauriInvokeError: TauriInvokeError): ListPasswordsError {
    return new ListPasswordsError(tauriInvokeError.message);
  }
}

export class SavePasswordsError extends Error {
  public static fromTauriInvokeError(tauriInvokeError: TauriInvokeError): ListPasswordsError {
    return new ListPasswordsError(tauriInvokeError.message);
  }
}

export class PasswordApi {
  static #instance: PasswordApi | null = null;
  private tauri: TauriInvokeInterlayer;

  constructor(tauriInterlayer: TauriInvokeInterlayer) {
    this.tauri = tauriInterlayer;
  }

  public async listPasswords(masterPassword: string): Promise<Array<Password> | ListPasswordsError> {
    const result = await this.tauri.invoke<Array<TauriInvokePassword>>('list_passwords', { masterPassword });

    if (result instanceof TauriInvokeError) {
      return ListPasswordsError.fromTauriInvokeError(result);
    }

    return result.map((password: TauriInvokePassword) => new Password(password.site, password.username, password.password, password.description));
  }

  public async savePasswords(masterPassword: string, passwords: Array<Password>): Promise<void | SavePasswordsError> {
    const result = await this.tauri.invoke<void>('save_passwords', { masterPassword, passwords });

    if (result instanceof TauriInvokeError) {
      return ListPasswordsError.fromTauriInvokeError(result);
    }
  }

  public static instance(): PasswordApi {
    if (this.#instance === null) {
      this.#instance = new PasswordApi(TauriInvokeInterlayer.instance());
    }

    return this.#instance;
  }
}

