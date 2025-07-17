import { TauriInvokeInterlayer } from '../tauri-interlayer/tauri-interlayer';
import { TauriInterlayer, TauriInvokeError } from '../tauri-interlayer/tauri-interlayer.interface';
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
  private tauri: TauriInterlayer;

  constructor(tauriInterlayer: TauriInterlayer) {
    this.tauri = tauriInterlayer;
  }

  async listPasswords(masterPassword: string): Promise<Password[] | ListPasswordsError> {
    const result = await this.tauri.invoke<Array<Password>>('list_passwords', { masterPassword });

    if (result instanceof TauriInvokeError) {
      return ListPasswordsError.fromTauriInvokeError(result);
    }

    return result;
  }

  async savePasswords(masterPassword: string, passwords: Password[]): Promise<void | SavePasswordsError> {
    const result = await this.tauri.invoke('save_passwords', { masterPassword, passwords });

    if (result instanceof TauriInvokeError) {
      return ListPasswordsError.fromTauriInvokeError(result);
    }
  }
}

export const passwordApi = new PasswordApi(new TauriInvokeInterlayer());
