import gpuCatalog from '../data/gpu.json' with { type: 'json' };
import cpuCatalog from '../data/cpu.json' with { type: 'json' };
import ramCatalog from '../data/ram.json' with { type: 'json' };

const productsById = (catalog) => new Map(catalog.items.map((product) => [product.id, product]));
const gpuById = productsById(gpuCatalog);
const cpuById = productsById(cpuCatalog);
const ramById = productsById(ramCatalog);

const getCatalogProduct = (catalog, selectedProduct) =>
  selectedProduct ? catalog.get(String(selectedProduct.id)) || selectedProduct : null;

export function getCyberpunkEstimate(selectedParts) {
  const graphicsCard = selectedParts.find((product) => product.category === 'gpu');
  const processor = selectedParts.find((product) => product.category === 'cpu');
  const memory = selectedParts.find((product) => product.category === 'ram');
  const gpu = getCatalogProduct(gpuById, graphicsCard);
  const cpu = getCatalogProduct(cpuById, processor);
  const ram = getCatalogProduct(ramById, memory);
  const estimate = gpu?.fpsEstimates?.cyberpunk2077;

  if (!estimate || !cpu || !ram) return null;

  const cpuFactor = Number(cpu.fpsGamingFactor) || 1;
  const ramFactor = Number(ram.fpsGamingFactor) || 1;
  return {
    ...estimate,
    min: Math.round(estimate.min * cpuFactor * ramFactor),
    max: Math.round(estimate.max * cpuFactor * ramFactor),
  };
}

/** "50–62", or a dash when there is no estimate. */
export function fpsLabel(estimate) {
  return estimate ? `${estimate.min}–${estimate.max}` : '—';
}
