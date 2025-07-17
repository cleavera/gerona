import { asyncSpy, Mock } from '../../test-utils';
import { TauriInvokeInterlayer } from './tauri-interlayer';

export class TauriInterlayerMock implements Mock<TauriInvokeInterlayer> {
  invoke = asyncSpy<TauriInvokeInterlayer['invoke']>()
}
