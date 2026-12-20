import { cross, sub, unit, type V } from './math';
import { challengeAge, challengeDuration, type ValleyChallenges } from './valleyChallenges';

type Road = (z: number) => number;
type Height = (x: number, z: number) => number;

const white: V = [0.93, 0.93, 0.83];
const dark: V = [0.12, 0.16, 0.18];
const red: V = [0.91, 0.19, 0.13];
const gold: V = [0.97, 0.71, 0.21];
const steel: V = [0.48, 0.57, 0.6];

export function buildValleyScenery(
  challenges: ValleyChallenges,
  distance: number,
  elapsed: number,
  road: Road,
  deck: Road,
  height: Height,
): number[] {
  const data: number[] = [];
  function face(a: V, b: V, c: V, color: V) {
    const n = unit(cross(sub(b, a), sub(c, a)));
    for (const p of [a, b, c]) data.push(...p, ...n, ...color);
  }
  function quad(a: V, b: V, c: V, d: V, color: V) {
    face(a, b, c, color);
    face(a, c, d, color);
  }
  function box(x: number, y: number, z: number, w: number, h: number, d: number, c: V) {
    const a: V = [x - w / 2, y, z - d / 2],
      b: V = [x + w / 2, y, z - d / 2];
    const e: V = [x - w / 2, y, z + d / 2],
      f: V = [x + w / 2, y, z + d / 2];
    const up = (p: V): V => [p[0], p[1] + h, p[2]];
    quad(a, up(a), up(b), b, c);
    quad(b, up(b), up(f), f, c);
    quad(f, up(f), up(e), e, c);
    quad(e, up(e), up(a), a, c);
    quad(up(a), up(e), up(f), up(b), c);
  }
  function oval(x: number, y: number, z: number, rx: number, ry: number, rz: number, c: V) {
    const point = (a: number, b: number): V => [
      x + rx * Math.sin(a) * Math.cos(b),
      y + ry * Math.cos(a),
      z + rz * Math.sin(a) * Math.sin(b),
    ];
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 8; j++) {
        const a = (i * Math.PI) / 5,
          b = (j * Math.PI) / 4;
        quad(
          point(a, b),
          point(a + Math.PI / 5, b),
          point(a + Math.PI / 5, b + Math.PI / 4),
          point(a, b + Math.PI / 4),
          c,
        );
      }
  }
  function rod(a: V, b: V, radius: number, color: V) {
    const axis = unit(sub(b, a));
    const u = unit(cross(axis, Math.abs(axis[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
    const v = cross(axis, u);
    const p = (base: V, t: number): V => [
      base[0] + radius * (u[0] * Math.cos(t) + v[0] * Math.sin(t)),
      base[1] + radius * (u[1] * Math.cos(t) + v[1] * Math.sin(t)),
      base[2] + radius * (u[2] * Math.cos(t) + v[2] * Math.sin(t)),
    ];
    for (let i = 0; i < 6; i++) {
      const t = (i * Math.PI) / 3,
        n = ((i + 1) * Math.PI) / 3;
      quad(p(a, t), p(a, n), p(b, n), p(b, t), color);
    }
  }
  // Paint follows the road surface at both ends of each segment.
  function roadMark(z0: number, z1: number, left: number, right: number) {
    const p = (z: number, offset: number): V => [road(z) + offset, deck(z) + 0.14, z];
    const steps = Math.max(1, Math.ceil(z1 - z0));
    for (let i = 0; i < steps; i++) {
      const a = z0 + ((z1 - z0) * i) / steps;
      const b = z0 + ((z1 - z0) * (i + 1)) / steps;
      quad(p(a, left), p(b, left), p(b, right), p(a, right), white);
    }
  }
  for (const event of challenges.events) {
    const ahead = event.distance - distance;
    if (ahead > 95 || ahead < -25) continue;
    const z = 9.8 + event.distance,
      x = road(z),
      y = deck(z) + 0.14;
    const age = challengeAge(event, elapsed);
    const duration = challengeDuration[event.kind];
    const blocked = age < duration;
    const progress = Math.min(1, age / duration);

    if (event.kind === 'pedestrians' || event.kind === 'deer') {
      for (let i = -3; i <= 3; i++) roadMark(z - 3.45, z - 0.15, i * 1.05 - 0.29, i * 1.05 + 0.29);
      roadMark(z - 4.61, z - 4.39, -4.1, 4.1);
      if (blocked) {
        const direction = event.kind === 'deer' ? 1 : -1;
        const pos = x + direction * (-11 + progress * 22);
        const walk = Math.sin(elapsed * 7) * 0.13;
        if (event.kind === 'pedestrians') {
          for (let i = 0; i < 2; i++) {
            const px = pos + i * 0.85,
              pz = z + (i ? 0.45 : -0.45);
            const ground = deck(z) + 0.12;
            const shirt: V = i ? [0.23, 0.49, 0.77] : [0.78, 0.38, 0.23];
            oval(px, ground + 1.55, pz, 0.19, 0.22, 0.19, [0.76, 0.53, 0.35]);
            box(px, ground + 0.78, pz, 0.4, 0.59, 0.25, shirt);
            for (const s of [-1, 1]) {
              rod(
                [px + s * 0.11, ground + 0.8, pz],
                [px + s * 0.11 + s * walk, ground + 0.08, pz],
                0.09,
                dark,
              );
              rod(
                [px + s * 0.22, ground + 1.3, pz],
                [px + s * 0.29 - s * walk, ground + 0.85, pz],
                0.07,
                shirt,
              );
            }
          }
        } else {
          const species = event.animal ?? 'deer';
          const fur: V = species === 'sheep' ? [0.87, 0.82, 0.68]
            : species === 'goats' ? [0.48, 0.43, 0.34] : [0.58, 0.35, 0.17];
          const light: V = species === 'sheep' ? [0.55, 0.45, 0.34] : [0.77, 0.55, 0.3];
          for (let i = 0; i < 5; i++) {
            const ax = pos - direction * i * 1.3;
            const az = z + (i % 2 ? 0.85 : -0.55) + Math.floor(i / 2) * 0.28;
            const ground = deck(az) + 0.12;
            const size = i === 4 ? 0.72 : 0.9 + (i % 3) * 0.08;
            const facing = direction;
            const leg = species === 'sheep' ? 0.56 : 0.88;
            oval(ax, ground + (leg + 0.2) * size, az,
              0.65 * size, (species === 'sheep' ? 0.46 : 0.34) * size, 0.32 * size, fur);
            const hx = ax + facing * 0.66 * size;
            const hy = ground + (leg + (species === 'sheep' ? 0.42 : 0.7)) * size;
            rod([ax + facing * 0.4 * size, ground + leg * size, az], [hx, hy, az], 0.14 * size, fur);
            oval(hx + facing * 0.13 * size, hy, az, 0.27 * size, 0.18 * size, 0.17 * size, light);
            for (const s of [-1, 1]) {
              for (const k of [-1, 1]) {
                const step = Math.sin(elapsed * 7 + i * 1.7 + s * k) * 0.11;
                rod([ax + s * 0.36 * size, ground + leg * size, az + k * 0.17 * size],
                  [ax + s * 0.39 * size + step, ground + 0.04, az + k * 0.17 * size], 0.06 * size, fur);
              }
              rod([hx, hy + 0.09 * size, az + s * 0.1 * size],
                [hx - facing * 0.16 * size, hy + 0.32 * size, az + s * 0.24 * size], 0.055 * size, light);
              if (species !== 'sheep')
                rod([hx - facing * 0.16 * size, hy + 0.32 * size, az + s * 0.24 * size],
                  [hx - facing * 0.3 * size, hy + 0.51 * size, az + s * 0.27 * size], 0.032 * size, light);
            }
          }
        }
      }
    }
    if (event.kind === 'signal' || event.kind === 'rail') {
      roadMark(z - 4.61, z - 4.39, -4.1, 4.1);
      for (const side of [-1, 1]) {
        const sx = road(z - 4.5) + side * 5.15,
          sz = z - 4.5,
          sy = deck(sz) + 0.08;
        rod([sx, sy, sz], [sx, sy + 2.8, sz], 0.12, steel);
        box(sx, sy + 2.1, sz, 0.66, 1.18, 0.4, dark);
        oval(sx, sy + 2.94, sz - 0.23, 0.19, 0.19, 0.08, blocked ? red : [0.27, 0.16, 0.12]);
        oval(
          sx,
          sy + 2.47,
          sz - 0.23,
          0.19,
          0.19,
          0.08,
          blocked ? [0.13, 0.27, 0.15] : [0.22, 0.9, 0.36],
        );
      }
    }
    if (event.kind === 'rail') {
      for (let i = -10; i <= 10; i++)
        box(x + i * 1.5, y - 0.03, z, 0.34, 0.07, 2.35, [0.39, 0.28, 0.18]);
      for (const side of [-1, 1]) box(x, y + 0.04, z + side * 0.75, 32, 0.1, 0.12, steel);
      const gate = blocked ? Math.min(1, age / 0.7, Math.max(0, (duration - age) / 0.7)) : 0;
      for (const side of [-1, 1]) {
        const gx = road(z - 4.3) + side * 4.8,
          gz = z - 4.3,
          gy = deck(gz) + 0.15;
        box(gx, gy, gz, 0.55, 0.85, 0.55, gold);
        const end: V = [gx - side * 4.5 * gate, gy + 0.8 + 4.5 * (1 - gate), gz];
        const start: V = [gx, gy + 0.8, gz];
        for (let i = 0; i < 8; i++) {
          const at = (t: number): V => [
            start[0] + (end[0] - start[0]) * t,
            start[1] + (end[1] - start[1]) * t,
            gz,
          ];
          rod(at(i / 8), at((i + 1) / 8), 0.1, i % 2 ? red : white);
        }
      }
      if (blocked && age > 0.6 && age < duration - 0.5) {
        const trainX = x - 42 + 84 * Math.min(1, Math.max(0, (age - 0.6) / (duration - 1.1)));
        for (let i = 0; i < 3; i++) {
          const tx = trainX - i * 8.3;
          box(tx, y + 0.28, z, 7.7, 2.2, 2.25, i ? [0.22, 0.49, 0.61] : [0.91, 0.57, 0.16]);
          box(tx, y + 2.48, z, 7.8, 0.24, 2.3, dark);
          for (let j = -2; j <= 2; j++)
            box(tx + j * 1.35, y + 1.36, z - 1.14, 1, 0.74, 0.08, [0.2, 0.34, 0.41]);
          for (const k of [-1, 1]) oval(tx + k * 2.6, y + 0.3, z - 0.9, 0.39, 0.39, 0.25, dark);
        }
      }
    }
    // A small roadside pond with jumping fish, away from the driving lane.
    const pondZ = z + 18,
      pondX = road(pondZ) + 16,
      pondY = height(pondX, pondZ) + 0.22;
    oval(pondX, pondY, pondZ, 3.3, 0.12, 4.4, [0.23, 0.65, 0.73]);
    // Birds circle the pond and react to the passing car.
    for (let i = 0; i < 3; i++) {
      const t = elapsed * (0.55 + i * 0.07) + i * 2.1;
      const bx = pondX + Math.cos(t) * (3 + i);
      const bz = pondZ + Math.sin(t) * (3 + i);
      const by = pondY + 2.5 + i * 0.5 + Math.sin(t * 2) * 0.25;
      const flap = Math.sin(elapsed * 11 + i) * 0.22;
      oval(bx, by, bz, 0.16, 0.09, 0.1, dark);
      for (const side of [-1, 1]) {
        face([bx, by, bz], [bx - 0.09, by + flap, bz + side * 0.48],
          [bx + 0.11, by + flap * 0.6, bz + side * 0.25], dark);
      }
    }
    for (let i = 0; i < 2; i++) {
      const cycle = (elapsed * 0.42 + i * 0.53 + event.distance * 0.01) % 1;
      if (cycle < 0.38) {
        const t = cycle / 0.38,
          fy = pondY + 0.15 + 1.05 * Math.sin(t * Math.PI);
        const fx = pondX - 1.2 + 2.4 * t,
          fz = pondZ + i * 0.9 - 0.45;
        oval(fx, fy, fz, 0.33, 0.15, 0.16, [0.96, 0.63, 0.2]);
        face(
          [fx - 0.25, fy, fz],
          [fx - 0.56, fy + 0.18, fz],
          [fx - 0.56, fy - 0.18, fz],
          [0.94, 0.49, 0.15],
        );
      }
    }
  }
  return data;
}
