import { invoke as tauriInvoke } from '@tauri-apps/api/tauri';
import { TauriInterlayer, TauriInvokeError } from './tauri-interlayer.interface';

export class TauriInvokeInterlayer implements TauriInterlayer {
  async invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T | TauriInvokeError> {
    return tauriInvoke(cmd, args).catch((e: any) => Promise.resolve(new TauriInvokeError(e.message))) as Promise<T | TauriInvokeError>;
  }
}
