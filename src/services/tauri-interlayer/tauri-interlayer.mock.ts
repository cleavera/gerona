import sinon from 'sinon';
import { TauriInterlayer } from './tauri-interlayer.interface';

export class TauriInterlayerMock implements TauriInterlayer {
  public invoke: sinon.SinonStub;

  constructor() {
    this.invoke = sinon.stub();
  }

  setMockInvokeResult(result: any) {
    this.invoke.resolves(result);
  }

  setMockInvokeError(error: any) {
    this.invoke.rejects(error);
  }
}
