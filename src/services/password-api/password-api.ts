import { TauriInvokeError, TauriInvokeInterlayer } from '../tauri-interlayer/tauri-interlayer';
import { Password } from './password-api.interface';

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
  private tauri: TauriInvokeInterlayer;

  constructor(tauriInterlayer: TauriInvokeInterlayer) {
    this.tauri = tauriInterlayer;
  }

  public async listPasswords(masterPassword: string): Promise<Array<Password> | ListPasswordsError> {
    const result = await this.tauri.invoke<Array<Password>>('list_passwords', { masterPassword });

    if (result instanceof TauriInvokeError) {
      return ListPasswordsError.fromTauriInvokeError(result);
    }

    return result;
  }

  public async savePasswords(masterPassword: string, passwords: Array<Password>): Promise<void | SavePasswordsError> {
    const result = await this.tauri.invoke('save_passwords', { masterPassword, passwords });

    if (result instanceof TauriInvokeError) {
      return ListPasswordsError.fromTauriInvokeError(result);
    }
  }
}

