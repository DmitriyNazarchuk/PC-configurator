// How far a camera has to be for a whole model to stay in the picture. Plain arithmetic.

const FULL_TURN = Array.from({ length: 24 }, (_, step) => (step * Math.PI) / 12);

/**
 * Closest distance from which every corner is visible. `across` and `up` are the slopes of the
 * edges of the picture (half its size at a distance of one metre). By default the model fits at
 * any point of a full turn; pass `yaws` to check only some directions.
 */
export function fitDistance(corners, { pitch, across, up, yaws = FULL_TURN }) {
  const [cos, sin] = [Math.cos(pitch), Math.sin(pitch)];
  let closest = 0;
  for (const yaw of yaws) {
    for (const { x, y, z } of corners) {
      const side = Math.abs(x * Math.cos(yaw) - z * Math.sin(yaw));
      const toward = x * Math.sin(yaw) + z * Math.cos(yaw);
      const near = y * sin + toward * cos;
      const high = Math.abs(y * cos - toward * sin);
      closest = Math.max(closest, near + Math.max(side / across, high / up));
    }
  }
  return closest;
}

/** The eight corners of a box from `min` to `max`, both as [x, y, z]. */
export function boxCorners(min, max) {
  return [min[0], max[0]].flatMap((x) =>
    [min[1], max[1]].flatMap((y) => [min[2], max[2]].map((z) => ({ x, y, z }))),
  );
}
