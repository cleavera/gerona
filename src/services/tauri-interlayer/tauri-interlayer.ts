import { invoke as tauriInvoke } from '@tauri-apps/api/tauri';
import { TauriInterlayer } from './tauri-interlayer.interface';

export class TauriInvokeInterlayer implements TauriInterlayer {
  async invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
    return tauriInvoke(cmd, args);
  }
}
