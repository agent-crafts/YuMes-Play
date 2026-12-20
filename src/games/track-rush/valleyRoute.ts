// The valley is one continuous route, with a different layout on each lap.
export const VALLEY_LAP_LENGTH = 800;
export const VALLEY_BRIDGES = [150, 520, 970, 1300, 1770, 2200];
export const VALLEY_TUNNELS = [390, 1080, 1640, 2070];
export const VALLEY_BRIDGE_RAMP = 18;

// Distance and lateral position in meters. Shared tangents keep joins smooth.
const knots: [number, number][] = [
  [-80, -5], [0, 0], [65, 7], [135, 12], [215, 8], [285, -5],
  [365, -13], [440, -9], [510, 1], [595, 12], [675, 9], [745, 2], [800, 0],
  [865, -10], [940, -15], [1015, -9], [1080, 4], [1150, 10], [1235, 6],
  [1310, -4], [1380, -12], [1470, -8], [1540, 5], [1620, 13], [1700, 8], [1765, 0], [1830, -8], [1910, -14],
  [1985, -5], [2050, 7], [2125, 14], [2210, 8], [2280, -3], [2345, -7], [2400, 0], [2480, 4],
];

export function valleyRoad(z: number): number {
  if (z <= knots[0][0]) return knots[0][1];
  const last = knots.length - 1;
  if (z >= knots[last][0]) return knots[last][1];
  let i = 0;
  while (knots[i + 1][0] < z) i++;
  const [a, x] = knots[i], [b, y] = knots[i + 1];
  const before = knots[Math.max(0, i - 1)];
  const after = knots[Math.min(last, i + 2)];
  const m0 = (y - before[1]) / (b - before[0]) * (b - a);
  const m1 = (after[1] - x) / (after[0] - a) * (b - a);
  const t = (z - a) / (b - a), t2 = t * t, t3 = t2 * t;
  return (2*t3 - 3*t2 + 1)*x + (t3 - 2*t2 + t)*m0 +
    (-2*t3 + 3*t2)*y + (t3 - t2)*m1;
}
