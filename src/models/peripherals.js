import { buildGamingKeyboard, buildPastelKeyboard, buildSakuraKeyboard } from './keyboards.js';
import { buildDeathAdderMouse, buildRivalMouse, buildSuperstrikeMouse } from './mice.js';
import { buildCurvedMonitor, buildFlatMonitor, buildUltrawideMonitor } from './monitors.js';

const MODELS = {
  'keyboard-gaming': buildGamingKeyboard,
  'keyboard-aesthetic': buildPastelKeyboard,
  'keyboard-mechanical': buildSakuraKeyboard,
  'mouse-superstrike': buildSuperstrikeMouse,
  'mouse-deathadder': buildDeathAdderMouse,
  'mouse-rival-3': buildRivalMouse,
  'monitor-flat': buildFlatMonitor,
  'monitor-ultrawide': buildUltrawideMonitor,
  'monitor-curved': buildCurvedMonitor,
};

export const PERIPHERAL_MODELS = Object.keys(MODELS);

/** Model of a peripheral, standing on y = 0 with its front to +z. */
export function buildPeripheral(id, assets) {
  return MODELS[id](assets);
}
