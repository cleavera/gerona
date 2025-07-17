import { asyncSpy, Mock } from '../../test-utils';
import { TauriInterlayer } from './tauri-interlayer';

export class TauriInterlayerMock implements Mock<TauriInterlayer> {
  invoke = asyncSpy<TauriInterlayer['invoke']>()
}
