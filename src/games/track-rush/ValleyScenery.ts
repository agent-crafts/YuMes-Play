import { type WildlifeSpecies } from './valleyWildlife';
import { cachedWorldWildlife, worldEnvironment } from './worldExperience';
import { cross, sub, unit, type V } from './math';
import { challengeAge, challengeDuration, WILDLIFE_VISIBILITY, WILDLIFE_WALK_SECONDS, type ValleyChallenges } from './valleyChallenges';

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
  world = 'valley',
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

    if (event.kind === 'pedestrians' || event.kind === 'deer') {
      for (let i = -3; i <= 3; i++) roadMark(z - 3.45, z - 0.15, i * 1.05 - 0.29, i * 1.05 + 0.29);
      roadMark(z - 4.61, z - 4.39, -4.1, 4.1);
      if (blocked) {
        const walk = Math.sin(elapsed * 7) * 0.13;
        if (event.kind === 'pedestrians') {
          const pos = x + 11 - age / duration * 22;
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
    if (world !== 'valley' && !['forest', 'island', 'flowers', 'nile', 'coastal', 'ocean'].includes(world)) continue;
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
  function animalOval(x: number, y: number, z: number, rx: number, ry: number, rz: number, c: V) {
    const point = (a: number, b: number): V => [x + rx * Math.sin(a) * Math.cos(b),
      y + ry * Math.cos(a), z + rz * Math.sin(a) * Math.sin(b)];
    for (let j = 0; j < 3; j++) for (let k = 0; k < 5; k++) {
      const a = j * Math.PI / 3, b = k * Math.PI * 2 / 5;
      quad(point(a,b), point(a+Math.PI/3,b), point(a+Math.PI/3,b+Math.PI*2/5), point(a,b+Math.PI*2/5), c);
    }
  }
  function drawAnimal(spec: WildlifeSpecies, x: number, y: number, z: number, dir: number, t: number) {
    const environment = worldEnvironment(world);
    if (environment && ['space','magic','candy','sky','city','dino'].includes(environment)) {
      const palette: Record<string, V> = {
        space: [.42,.78,1], magic: [.74,.46,.98], candy: [1,.51,.68],
        sky: [.78,.91,1], city: [.28,.82,.89], dino: [.47,.65,.25],
      };
      const tint = palette[environment], bob = Math.sin(t * 1.6) * .12, size = spec.size * .4;
      if (environment === 'dino') {
        animalOval(x, y + .85 + bob, z, size * 1.7, size, size, tint);
        rod([x + dir * size, y + 1, z], [x + dir * size * 1.6, y + 1.8 + bob, z], size * .35, tint);
        animalOval(x + dir * size * 1.8, y + 1.8 + bob, z, size * .7, size * .5, size * .5, tint);
        rod([x - dir * size, y + .9, z], [x - dir * size * 2.8, y + .7, z], size * .23, tint);
        for (const k of [-1, 1]) for (const q of [-1, 1]) {
          const step = Math.sin(t * 2.4 + k * q * Math.PI / 2) * .12;
          rod([x + k * size, y + .8, z + q * size * .5],
            [x + k * size + step, y + .06, z + q * size * .5], size * .17, tint);
        }
      } else if (environment === 'sky') {
        for (let k = -1; k <= 1; k++)
          animalOval(x + k * size, y + 1.2 + bob, z, size, size * .7, size, tint);
      } else {
        animalOval(x, y + 1 + bob, z, size, size * (environment === 'magic' ? 2 : 1.3), size, tint);
        if (environment === 'city' || environment === 'space')
          for (const side of [-1, 1])
            rod([x - size, y + 1 + bob, z], [x - size * 1.8, y + 1.4 + bob, z + side * size], .055, white);
        else rod([x, y + .2, z], [x, y + .8 + bob, z], .06, tint);
      }
      return;
    }
    const s = spec.size, c = spec.color, ac = spec.accent, shape = spec.shape;
    const phase = t * 2.4;
    const bob = Math.sin(phase * 2) * .025;
    const p = (dx: number, dy: number, dz: number): V =>
      [x + dir*dx*s, y + (dy + bob)*s, z + dz*s];
    const ball = (dx: number, dy: number, dz: number, a: number, b: number, d: number, col: V) => {
      const q = p(dx,dy,dz); animalOval(q[0],q[1],q[2],a*s,b*s,d*s,col);
    };
    const line = (a: V, b: V, r: number, col: V) => rod(p(...a),p(...b),r*s,col);
    const bird = ['ostrich','flamingo','crane','duck','goose','eagle','parrot','owl','peacock','sparrow'].includes(shape);
    if (bird) {
      const tall = ['ostrich','flamingo','crane'].includes(shape);
      const leg = tall ? (shape === 'ostrich' ? 1.1 : 1.3) : .22;
      for (const k of [-1,1]) {
        const step = Math.sin(t*2.6+k)*.05;
        line([0,leg,k*.13],[step,0,k*.13],.035,ac);
      }
      ball(0,leg+.2,0,.43,.27,.24,c);
      const neck = tall ? .65 : .16;
      line([.25,leg+.23,0],[.39,leg+neck+.23,0],.08,c);
      ball(.42,leg+neck+.23,0,.16,.15,.14,c);
      line([.53,leg+neck+.23,0],[.78,leg+neck+.18,0],.065,ac);
      ball(-.24,leg+.25,.15,.3,.16,.12,ac);
      if (shape === 'peacock' || shape === 'eagle')
        ball(-.52,leg+.32,0,shape === 'peacock' ? .48 : .32,.22,.2,ac);
      return;
    }
    const elephant = shape === 'elephant', heavy = ['rhino','hippo','buffalo','boar'].includes(shape);
    const cat = ['lion','cheetah','fox','rabbit','monkey'].includes(shape);
    const tall = shape === 'giraffe', camel = shape === 'camel' || shape === 'llama';
    const leg = heavy || elephant ? .6 : cat ? .45 : .85;
    const body = heavy || elephant ? .95 : .73;
    ball(0,leg+.3,0,body,.4 + (elephant ? .18 : 0),.34 + (elephant ? .12 : 0),c);
    for (const side of [-1,1]) for (const end of [-1,1]) {
      const cycle = phase + (side * end > 0 ? 0 : Math.PI);
      const stride = Math.sin(cycle) * (elephant ? .16 : .24);
      const lift = Math.max(0, Math.cos(cycle)) * .15;
      const hip: V = [end*body*.62,leg+.18,side*.22];
      const knee: V = [end*body*.62 + stride*.5 - .07,leg*.46 + lift*.4,side*.22];
      const foot: V = [end*body*.62 + stride,.06 + lift,side*.22];
      line(hip,knee,elephant || heavy ? .14 : .08,c);
      line(knee,foot,elephant || heavy ? .11 : .06,c);
      ball(foot[0]+.035,foot[1]-.025,foot[2],.105,.06,.075,ac);
    }
    const neckTop = (tall ? 2.95 : camel ? 1.95 : leg + .68) + Math.sin(phase)*.055;
    const hx = tall ? .9 : .91;
    line([.52,leg+.25,0],[hx,neckTop,0],tall ? .15 : .18,c);
    ball(hx+.1,neckTop,0,.3,.21,.2,c);
    ball(hx+.3,neckTop-.08,0,.2,.15,.16,ac);
    line([-.7,leg+.35,0],[-.95,leg+.02,Math.sin(phase*.7)*.14],.055,ac);
    if (elephant) {
      for (const k of [-1,1]) {
        ball(hx-.17,neckTop-.06,k*.34,.24,.39,.12,ac);
        line([hx+.26,neckTop-.15,k*.12],[hx+.52,neckTop-.37,k*.15],.055,[.9,.85,.7]);
      }
      line([hx+.3,neckTop-.08,0],[hx+.42,.2,0],.13,c);
    } else if (shape === 'rhino') {
      line([hx+.3,neckTop,0],[hx+.42,neckTop+.32,0],.075,ac);
    } else if (['deer','antelope','goat','buffalo','sheep'].includes(shape)) {
      for (const k of [-1,1]) {
        line([hx,neckTop+.1,k*.1],[hx-.14,neckTop+.45,k*.23],.045,ac);
        if (shape === 'deer') line([hx-.1,neckTop+.34,k*.2],[hx+.07,neckTop+.5,k*.25],.03,ac);
      }
    } else if (!tall && !camel) {
      for (const k of [-1,1])
        line([hx,neckTop+.1,k*.11],[hx-.08,neckTop+(shape === 'rabbit' ? .55 : .28),k*.14],.055,c);
    }
    if (shape === 'camel') ball(-.12,leg+.72,0,.34,.42,.26,c);
    if (shape === 'lion') ball(hx-.08,neckTop,0,.33,.36,.32,ac);
    if (shape === 'giraffe' || shape === 'cheetah') {
      for (let i=0;i<5;i++) for (const k of [-1,1])
        ball(-.48+i*.23,leg+.4+Math.sin(i*2)*.13,k*.29,.1,.09,.055,ac);
      if (tall) for (let i=0;i<4;i++)
        ball(.7,leg+.8+i*.42,.11,.09,.12,.055,ac);
    }
    if (shape === 'zebra' || shape === 'horse' || shape === 'donkey') {
      for (let i=0;i<5;i++) for (const k of [-1,1])
        ball(-.5+i*.24,leg+.3,k*.31,.055,.31,.045,ac);
    }
  }
  for (const group of cachedWorldWildlife(world)) {
    const ahead = group.distance - distance;
    if (ahead > WILDLIFE_VISIBILITY || ahead < -25) continue;
    const z = group.distance + 9.8;
    const event = challenges.events.find(e => e.kind === 'deer' && e.distance === group.distance);
    const progress = event ? Math.min(1, challengeAge(event, elapsed) / WILDLIFE_WALK_SECONDS) : 0;
    const shift = group.crossing ? -18 + progress * 36
      : group.side * (14 + Math.sin(elapsed * .22 + group.distance) * 2);
    for (let i=0;i<group.species.length;i++) for (let pair=0;pair<2;pair++) {
      const az = z + (i - (group.species.length-1)/2)*2.8 + (pair ? .65 : -.65);
      const ax = road(az) + shift + (pair ? 1.15 : -1.15);
      const ground = Math.abs(ax-road(az)) < 4.6 ? deck(az) + .04 : height(ax,az);
      drawAnimal(group.species[i], ax, ground, az, group.crossing ? 1 : -group.side, elapsed+i+pair);
    }
  }
  return data;
}
