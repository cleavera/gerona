import { asyncSpy, Mock } from '../../test-utils.js';
import { TauriInterlayer } from './tauri-interlayer.js';

export class TauriInterlayerMock implements Mock<TauriInterlayer> {
  invoke = asyncSpy<TauriInterlayer['invoke']>()
}
