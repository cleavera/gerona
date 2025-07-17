import { TauriInterlayer } from '../tauri-interlayer/tauri-interlayer.interface';
import { TauriInvokeInterlayer } from '../tauri-interlayer/tauri-interlayer';
import { Password, FrontendError } from './password-api.interface';

export class PasswordApi {
  private tauri: TauriInterlayer;

  constructor(tauriInterlayer: TauriInterlayer) {
    this.tauri = tauriInterlayer;
  }

  async listPasswords(masterPassword: string): Promise<Password[]> {
    try {
      const passwords = await this.tauri.invoke('list_passwords', { masterPassword });
      return passwords as Password[];
    } catch (error: any) {
      throw error as FrontendError;
    }
  }

  async savePasswords(masterPassword: string, passwords: Password[]): Promise<void> {
    try {
      await this.tauri.invoke('save_passwords', { masterPassword, passwords });
    } catch (error: any) {
      throw error as FrontendError;
    }
  }
}

export const passwordApi = new PasswordApi(new TauriInvokeInterlayer());
