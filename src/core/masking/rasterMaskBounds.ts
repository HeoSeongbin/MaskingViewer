import type { Size } from '../geometry/transformMatrix';
import type { MaskRegion } from './MaskEngine';

// Output and result preview share outward rounding and a one-output-pixel margin.
export function rasterMaskBounds(mask: MaskRegion, bounds: Size, raster: Size) {
  const sx = raster.width / bounds.width,
    sy = raster.height / bounds.height;
  const x = Math.max(0, Math.floor(mask.x * sx) - 1);
  const y = Math.max(0, Math.floor(mask.y * sy) - 1);
  return {
    x,
    y,
    width:
      Math.min(raster.width, Math.ceil((mask.x + mask.width) * sx) + 1) - x,
    height:
      Math.min(raster.height, Math.ceil((mask.y + mask.height) * sy) + 1) - y,
  };
}
