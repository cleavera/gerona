export interface TauriInterlayer {
  invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T>;
}
