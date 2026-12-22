// One place that knows which builder draws which catalog category.
import { buildBoardGhost, buildCpu, buildMotherboard } from './boards.js';
import { buildCables } from './cables.js';
import { buildCase } from './cases.js';
import { buildCooler } from './coolers.js';
import { buildGpu } from './gpus.js';
import { buildRam, buildStorage } from './memory.js';
import { buildPsu } from './psus.js';

const BUILDERS = {
  case: (product, layout, style, assets) => buildCase(style, assets),
  psu: (product, layout, style, assets) => buildPsu(product, layout, assets),
  motherboard: (product, layout, style, assets) => buildMotherboard(product, layout, assets),
  cpu: (product, layout, style, assets) => buildCpu(product, layout, assets),
  cooler: buildCooler,
  ram: (product, layout, style, assets) => buildRam(product, layout, assets),
  storage: (product, layout, style, assets) => buildStorage(product, layout, assets),
  gpu: (product, layout, style, assets) => buildGpu(product, layout, assets),
};

/** Build the model of a product in its place inside a case of the given style. */
export const buildPart = (category, product, layout, style, assets) =>
  BUILDERS[category]?.(product, layout, style, assets) ?? null;

export { buildBoardGhost, buildCables };
