import { invoke as tauriInvoke } from '@tauri-apps/api/tauri';

export class TauriInvokeError extends Error {}

export class TauriInterlayer {
  static #instance: TauriInterlayer | null = null;

  public async invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T | TauriInvokeError> {
    return tauriInvoke(cmd, args).catch((e: any) => Promise.resolve(new TauriInvokeError(e.message))) as Promise<T | TauriInvokeError>;
  }

  public static instance(): TauriInterlayer {
    if (this.#instance === null) {
      this.#instance = new TauriInterlayer();
    }

    return this.#instance;
  }
}
