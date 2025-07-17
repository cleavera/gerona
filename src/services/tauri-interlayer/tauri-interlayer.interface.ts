export class TauriInvokeError extends Error {
}

export interface TauriInterlayer {
  invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T | TauriInvokeError>;
}
