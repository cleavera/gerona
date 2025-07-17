import { invoke as tauriInvoke } from '@tauri-apps/api/tauri';

export interface Password {
  site: string;
  username: string;
  password: string;
  description?: string;
}

export interface FrontendError {
  message: string;
}

export interface TauriInterlayer {
  invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T>;
}

class TauriInvokeInterlayer implements TauriInterlayer {
  async invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
    return tauriInvoke(cmd, args);
  }
}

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
