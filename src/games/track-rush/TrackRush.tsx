// Track Rush gameplay and 3D environment renderer.
import { useEffect, useRef, useState } from 'react';
import { RUSH_CONFIG, trackLapLength, trackDuration } from './config';
import { valleyRoad, VALLEY_BRIDGES, VALLEY_TUNNELS, VALLEY_BRIDGE_RAMP } from './valleyRoute';
import { trackText, type TrackTextKey } from './i18n';
import { cross, dot, sub, unit, type V } from './math';
import { useTrackAudio } from './useTrackAudio';
import { carColorRgb, readCarColor } from './carColor';
import { LapCelebration } from './LapCelebration';
import {
  advanceValleyChallenges, createValleyChallenges, valleyNotice, type ValleyNotice,
} from './valleyChallenges';
import { buildValleyScenery } from './ValleyScenery';
import { ValleyChallengeBanner } from './ValleyChallengeBanner';

const previewCache = new Map<string, string>();
let previewQueue: Promise<void> = Promise.resolve();
const valleyHeight = (x: number, z: number) =>
  1.3 * Math.sin(z * 0.036) +
  Math.min(1, Math.max(0, (Math.abs(x - valleyRoad(z)) - 9) / 16)) *
    (3 + 2 * Math.sin(x * 0.12 + z * 0.04) + 2 * Math.cos(z * 0.09 - x * 0.08));
// Weather is rendered in world space behind the vehicle, with depth testing.
function weatherMesh(
  carZ: number, seconds: number, intensity: number, snow: boolean,
  road: (z: number) => number, deck: (z: number) => number,
): number[] {
  const data: number[] = [];
  const random = (seed: number) => {
    const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return value - Math.floor(value);
  };
  const color: V = snow ? [.93, .97, 1] : [.71, .83, .91];
  const vertex = (x: number, y: number, z: number) => data.push(x, y, z, 0, 0, -1, ...color);
  const first = Math.floor(carZ / 45);
  for (let section = first; section <= first + 2; section++) {
    for (let i = 0; i < Math.floor(150 * intensity); i++) {
      const seed = section * 251 + i + 1;
      const z = section * 45 + random(seed) * 45;
      if (z < carZ + 2.5 || z > carZ + 60) continue;
      const x = road(z) + (random(seed + 700) - .5) * 36 +
        (snow ? Math.sin(seconds * 1.4 + seed) * .3 : 0);
      const fall = snow ? .8 + random(seed + 900) : 8 + random(seed + 900) * 5;
      const y = deck(z) + ((random(seed + 1200) * 16 - seconds * fall) % 16 + 16) % 16;
      const w = snow ? .045 : .018;
      const h = snow ? .07 : .42;
      const dx = snow ? 0 : .07;
      vertex(x-w,y,z); vertex(x+w,y,z); vertex(x+dx+w,y-h,z);
      vertex(x-w,y,z); vertex(x+dx+w,y-h,z); vertex(x+dx-w,y-h,z);
    }
  }
  return data;
}
export function TrackRush({
  ar,
  onExit,
  world = 'valley',
  preview = false,
  carPreviewColor,
  durationSeconds: requestedDuration,
}: {
  ar: boolean;
  onExit: () => void;
  world?:
    | 'valley'
    | 'forest'
    | 'island'
    | 'desert'
    | 'snow'
    | 'flowers'
    | 'city'
    | 'nile'
    | 'coastal'
    | 'alpine'
    | 'arabian'
    | 'future'
    | 'candy'
    | 'dino'
    | 'sky'
    | 'ocean'
    | 'magic'
    | 'space';
  preview?: boolean;
  carPreviewColor?: string;
  durationSeconds?: number;
}) {
  const lapLength = trackLapLength(world);
  const durationSeconds = requestedDuration ?? trackDuration(world);
  const t = (key: TrackTextKey) => trackText(ar, key);
  const km = t('km/h'),
    meter = t('m');
  const forest = world === 'forest',
    island = world === 'island',
    desert = world === 'desert',
    snow = world === 'snow',
    flowers = world === 'flowers',
    city = world === 'city',
    nile = world === 'nile',
    coastal = world === 'coastal',
    alpine = world === 'alpine',
    arabian = world === 'arabian',
    future = world === 'future',
    urban = coastal || alpine || arabian || future,
    candy = world === 'candy',
    dino = world === 'dino',
    sky = world === 'sky',
    ocean = world === 'ocean',
    magic = world === 'magic',
    space = world === 'space',
    fantasy = candy || dino || sky || ocean || magic || space;
  const road = fantasy
    ? (z: number) => 5 * Math.sin(z * 0.05)
    : urban
      ? (z: number) => 4 * Math.sin(z * 0.045)
      : city
        ? (z: number) => 2.5 * Math.sin(z * 0.035)
        : nile
          ? (z: number) => 3 * Math.sin(z * 0.045)
          : flowers
            ? (z: number) => 7 * Math.sin(z * 0.07) + 2 * Math.cos(z * 0.15)
            : desert
              ? (z: number) => 11 * Math.sin(z * 0.038) + 5 * Math.sin(z * 0.09)
              : snow
                ? (z: number) => 13 * Math.sin(z * 0.065) + 4 * Math.sin(z * 0.13)
                : island
                  ? (z: number) => 8 * Math.sin(z * 0.045) + 3 * Math.cos(z * 0.085)
                  : forest
                    ? (z: number) => 6 * Math.sin(z * 0.055) + 3 * Math.sin(z * 0.12)
                    : valleyRoad;
  const height =
    fantasy || urban || city || nile
      ? (_x: number, _z: number) => 0
      : flowers
        ? (x: number, z: number) =>
            0.45 * Math.sin(z * 0.07) +
            Math.min(1, Math.max(0, (Math.abs(x - road(z)) - 3.4) / 8)) *
              (0.8 + 0.6 * Math.sin(x * 0.2 + z * 0.09))
        : desert
          ? (x: number, z: number) =>
              0.8 * Math.sin(z * 0.045) +
              Math.min(1, Math.max(0, (Math.abs(x - road(z)) - 3.8) / 9)) *
                (3 + 2 * Math.sin(x * 0.15 + z * 0.08) + 2 * Math.cos(z * 0.07))
          : snow
            ? (x: number, z: number) =>
                3 * Math.sin(z * 0.04) +
                1.4 * Math.sin(z * 0.09) +
                Math.min(1, Math.max(0, (Math.abs(x - road(z)) - 3.8) / 10)) *
                  (6 + 4 * Math.sin(x * 0.12 + z * 0.05) + 3 * Math.cos(z * 0.08))
            : island
              ? (x: number, z: number) => {
                  const d = x - road(z);
                  return d > 5
                    ? Math.max(-2, 1 - (d - 5) * 0.35)
                    : 1 +
                        Math.min(1, Math.max(0, (-d - 4) / 10)) *
                          (2 + Math.sin(z * 0.09 + x * 0.18));
                }
              : forest
                ? (x: number, z: number) =>
                    0.65 * Math.sin(z * 0.065) +
                    Math.min(1, Math.max(0, (Math.abs(x - road(z)) - 2.6) / 5)) *
                      (1.5 + 1.2 * Math.sin(x * 0.24 + z * 0.11))
                : valleyHeight;
  // Route profiles share geometry and camera elevation, not a single road layout.
  const profiles: Record<
    string,
    { bridges: number[]; tunnels: number[]; rise: number; width: number; span: number }
  > = {
    valley: { bridges: [28, 110], tunnels: [72], rise: 3, width: 4.6, span: 10 },
    forest: { bridges: [23, 85, 145], tunnels: [54], rise: 2.4, width: 2.6, span: 7 },
    island: { bridges: [40, 114], tunnels: [], rise: 3.5, width: 3.1, span: 12 },
    snow: { bridges: [96], tunnels: [32, 130], rise: 4, width: 3.5, span: 12 },
    desert: { bridges: [108], tunnels: [24, 82, 145], rise: 2.8, width: 3.5, span: 9 },
    flowers: { bridges: [30, 90, 150], tunnels: [60], rise: 2, width: 3.2, span: 7 },
    city: { bridges: [48, 120], tunnels: [84], rise: 5, width: 5.5, span: 13 },
    nile: { bridges: [35, 100, 165], tunnels: [], rise: 2.5, width: 5.5, span: 8 },
    coastal: { bridges: [42, 112], tunnels: [78], rise: 3.5, width: 5, span: 12 },
    alpine: { bridges: [60, 132], tunnels: [28, 98], rise: 5, width: 5, span: 10 },
    arabian: { bridges: [105], tunnels: [30, 90, 150], rise: 1.8, width: 5, span: 7 },
    future: { bridges: [35, 110], tunnels: [75, 145], rise: 7, width: 5, span: 15 },
    candy: { bridges: [30, 110], tunnels: [68, 145], rise: 4, width: 5, span: 10 },
    dino: { bridges: [42, 118], tunnels: [80], rise: 4, width: 5, span: 12 },
    sky: { bridges: [25, 65, 110, 150], tunnels: [], rise: 7, width: 5, span: 14 },
    ocean: { bridges: [], tunnels: [25, 65, 105, 145], rise: 0, width: 5, span: 15 },
    magic: { bridges: [35, 115], tunnels: [75], rise: 3, width: 5, span: 9 },
    space: { bridges: [30, 85, 140], tunnels: [57, 112], rise: 6, width: 5, span: 12 },
  };
  const route = profiles[world];
  const bump = (z: number, center: number, span: number) => {
    const t = Math.abs(z - center) / span;
    return t >= 1 ? 0 : (1 + Math.cos(Math.PI * t)) * 0.5;
  };
  const length = RUSH_CONFIG.segmentLength;
  const deck = (z: number) =>
    height(road(z), z) +
    route.rise *
      Math.max(
        0,
        ...(world === 'valley'
          ? VALLEY_BRIDGES.map((center) => bump(z, center, VALLEY_BRIDGE_RAMP))
          : route.bridges.flatMap((t) =>
          [-1, 0, 1].map((k) =>
            bump(z, t + (Math.floor(z / length) + k) * length, route.span * 1.8),
          ),
        )),
      );
  const ref = useRef<HTMLCanvasElement>(null);
  const [pressed, setPressed] = useState(false);
  const throttle = useRef(false);
  const brake = useRef(false);
  const [braking, setBraking] = useState(false);
  const paused = useRef(false);
  const started = useRef(false);
  const [isPaused, setPaused] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const lastCelebratedLap = useRef(0);
  const [celebration, setCelebration] = useState<{ lap: number; finished: boolean } | null>(null);
  const [challengeHud, setChallengeHud] = useState<ValleyNotice | null>(null);
  const [hud, setHud] = useState({
    time: durationSeconds,
    distance: 0,
    speed: 0,
    peak: 0,
    done: false,
  });
  const [round, setRound] = useState(0);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [best, setBest] = useState(0);
  const [sound, setSound] = useState(true);
  const soundRef = useRef(true);
  const speedAudio = useRef(0);
  const [snapshot, setSnapshot] = useState<string | undefined>(() =>
    preview && !carPreviewColor ? previewCache.get(world) : undefined,
  );
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let cancelled = false;
    let dispose = () => {};
    const render = () => {
      if (cancelled) return;
      if (preview && !carPreviewColor && previewCache.has(world)) {
        setSnapshot(previewCache.get(world));
        return;
      }
      const gl = canvas.getContext('webgl', {
        antialias: true,
        alpha: false,
        preserveDrawingBuffer: preview,
      });
      if (!gl) return;
      const shader = (type: number, source: string) => {
        const s = gl.createShader(type)!;
        gl.shaderSource(s, source);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
          throw Error(gl.getShaderInfoLog(s) || 'Shader error');
        return s;
      };
      const vs = shader(
        gl.VERTEX_SHADER,
        `attribute vec3 p,n,c; uniform mat4 view; uniform vec3 eye; uniform float aspect; uniform float zoom; uniform vec3 sunDir; uniform float daylight; uniform float weather; uniform float clock; uniform float wind; varying vec3 color; varying float fog; void main(){vec3 pp=p; if(wind>.5&&n.y<.65&&c.g>c.r*1.35&&c.g>c.b*1.25)pp.x+=sin(clock*1.8+p.z*.2)*.08; vec4 q=view*vec4(pp,1.); float d=-q.z; gl_Position=vec4(q.x*zoom/aspect,q.y*zoom,1.002*d-.2,d); float light=.62+.38*max(0.,dot(normalize(n),sunDir)); float lamp=pow(max(0.,cos(p.z*.314159)),8.)*exp(-abs(p.x-eye.x)*.09); color=c*light*mix(vec3(.76,.83,1.),vec3(1.,.97,.89),daylight)*mix(.80,1.,daylight)+c*lamp*(1.-daylight)*.35; fog=smoothstep(35.-weather*15.,155.-weather*65.,distance(p,eye));}`,
      );
      const fs = shader(
        gl.FRAGMENT_SHADER,
        'precision mediump float; varying vec3 color; varying float fog; uniform vec3 horizon; void main(){gl_FragColor=vec4(mix(color,horizon,fog),1.);}',
      );
      const program = gl.createProgram()!;
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      gl.useProgram(program);
      const skyVS = shader(
        gl.VERTEX_SHADER,
        'attribute vec2 pos; varying vec2 uv; void main(){uv=pos;gl_Position=vec4(pos,0.9999,1.);}',
      );
      const skyFS = shader(
        gl.FRAGMENT_SHADER,
        `precision mediump float;
 varying vec2 uv; uniform vec3 rightDir,upDir,backDir,sunDir; uniform float aspect,clock,daylight; uniform vec3 horizon; uniform float mode; uniform float weather;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
 void main(){vec3 ray=normalize(rightDir*uv.x*aspect/1.65+upDir*uv.y/1.65-backDir);
 float h=max(0.,ray.y);vec3 zenith=mix(vec3(.025,.045,.14),vec3(.19,.53,.89),daylight);
 vec3 col=mix(horizon,zenith,pow(h,.55));
 float sd=max(0.,dot(ray,sunDir));float md=max(0.,dot(ray,-sunDir));
 col+=vec3(1.,.67,.29)*pow(sd,24.)*.30*daylight;
 col=mix(col,vec3(1.,.96,.73),smoothstep(.9985,.9995,sd)*smoothstep(-.08,.03,sunDir.y));
 col=mix(col,vec3(.83,.90,1.),smoothstep(.9988,.9996,md)*(1.-daylight));
 vec2 starUV=vec2(atan(ray.z,ray.x),asin(ray.y))*85.;vec2 cell=floor(starUV);float star=step(.975,hash(cell))*(1.-smoothstep(.02,.19,length(fract(starUV)-.5)));col+=star*(1.-daylight)*(.65+.35*sin(clock*1.7+hash(cell)*30.))*smoothstep(0.,.12,h);
 if(ray.y>.025&&mode<.5){vec2 p=ray.xz/(ray.y+.16)*2.5+vec2(clock*.018,clock*.007);float n=noise(p)*.55+noise(p*2.03)*.28+noise(p*4.1)*.12+noise(p*8.2)*.05;float cloud=smoothstep(.49,.70,n)*smoothstep(.025,.18,ray.y);vec3 cc=mix(vec3(.16,.21,.35),vec3(1.,.96,.90),daylight);col=mix(col,cc,cloud*.94);}
 if(mode>1.5)col=mix(vec3(.05,.21,.35),vec3(.22,.65,.78),h*.7+.2);
 col=mix(col,vec3(.49,.59,.67),weather*.35); if(mode<.5&&daylight>.2){vec2 b=vec2(atan(ray.z,ray.x),asin(ray.y)); b.x+=clock*.025; vec2 cellB=floor(b*9.); vec2 q=fract(b*9.)-.5; float flap=.08+.07*sin(clock*8.+hash(cellB)*20.); float wing=1.-smoothstep(.012,.035,abs(q.y-abs(q.x)*flap*4.)); float bird=wing*step(abs(q.x),.15)*step(.94,hash(cellB))*smoothstep(.06,.18,h);col=mix(col,vec3(.13,.17,.20),bird*.8);}
 gl_FragColor=vec4(col,1.);}`,
      );
      const skyProgram = gl.createProgram()!;
      gl.attachShader(skyProgram, skyVS);
      gl.attachShader(skyProgram, skyFS);
      gl.linkProgram(skyProgram);
      const skyBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, skyBuffer);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
        gl.STATIC_DRAW,
      );
      // Lightweight local-space sports car mesh, transformed each frame.
      const carData: number[] = [];
      const wheelData: number[][] = [];
      const face = (out: number[], a: V, b: V, d: V, col: V) => {
        const n = unit(cross(sub(b, a), sub(d, a)));
        for (const p of [a, b, d]) out.push(...p, ...n, ...col);
      };
      const panel = (out: number[], a: V, b: V, d: V, e: V, col: V) => {
        face(out, a, b, d, col);
        face(out, a, d, e, col);
      };
      const boxMesh = (
        out: number[],
        x: number,
        y: number,
        z: number,
        w: number,
        h: number,
        l: number,
        col: V,
      ) => {
        const a: V = [x - w / 2, y, z - l / 2],
          b: V = [x + w / 2, y, z - l / 2],
          d: V = [x + w / 2, y, z + l / 2],
          e: V = [x - w / 2, y, z + l / 2];
        const top = (p: V): V => [p[0], p[1] + h, p[2]];
        panel(out, a, top(a), top(b), b, col);
        panel(out, b, top(b), top(d), d, col);
        panel(out, d, top(d), top(e), e, col);
        panel(out, e, top(e), top(a), a, col);
        panel(out, top(a), top(e), top(d), top(b), col);
      };
      const shell = (rings: number[][], col: V) => {
        const ring = (r: number[]): V[] => [
          [-r[1], r[2], r[0]],
          [r[1], r[2], r[0]],
          [r[3], r[4], r[0]],
          [-r[3], r[4], r[0]],
        ];
        for (let i = 0; i < rings.length - 1; i++) {
          const a = ring(rings[i]),
            b = ring(rings[i + 1]);
          for (let j = 0; j < 4; j++)
            panel(carData, a[j], b[j], b[(j + 1) % 4], a[(j + 1) % 4], col);
        }
        const a = ring(rings[0]),
          b = ring(rings[rings.length - 1]);
        panel(carData, a[0], a[1], a[2], a[3], col);
        panel(carData, b[3], b[2], b[1], b[0], col);
      };
      // Compact closed-cabin pickup with rounded fenders.
      const paint: V = carColorRgb(carPreviewColor ?? readCarColor());
      const trim: V = [0.055, 0.075, 0.105];
      const silver: V = [0.55, 0.61, 0.69];
      const tube = (a: V, b: V, radius: number, color: V) => {
        const axis = unit(sub(b, a));
        const u = unit(cross(axis, Math.abs(axis[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
        const v = cross(axis, u);
        const point = (p: V, t: number): V => [
          p[0] + radius * (u[0] * Math.cos(t) + v[0] * Math.sin(t)),
          p[1] + radius * (u[1] * Math.cos(t) + v[1] * Math.sin(t)),
          p[2] + radius * (u[2] * Math.cos(t) + v[2] * Math.sin(t)),
        ];
        for (let j = 0; j < 12; j++) {
          const t = j * Math.PI / 6, next = (j + 1) * Math.PI / 6;
          panel(carData, point(a, t), point(a, next), point(b, next), point(b, t), color);
          face(carData, a, point(a, next), point(a, t), color);
          face(carData, b, point(b, t), point(b, next), color);
        }
      };
      shell([
        [-1.62, 0.67, 0.32, 0.76, 0.68],
        [-1.42, 0.86, 0.28, 0.89, 0.79],
        [-0.76, 0.86, 0.28, 0.82, 0.79],
        [-0.45, 0.78, 0.28, 0.73, 0.79],
        [0.48, 0.78, 0.28, 0.73, 0.79],
        [0.82, 0.86, 0.28, 0.84, 0.77],
        [1.42, 0.84, 0.32, 0.78, 0.67],
        [1.65, 0.64, 0.38, 0.62, 0.58],
      ], paint);
      // Match the roof stripes on the sloping hood.
      for (const center of [-0.15, 0.15]) {
        const hood = [[0.94, 0.814], [1.42, 0.67], [1.62, 0.619]];
        for (let i = 0; i < hood.length - 1; i++) {
          const [z0, y0] = hood[i], [z1, y1] = hood[i + 1];
          const left = center - 0.055, right = center + 0.055, lift = 0.009;
          panel(carData, [left, y0 + lift, z0], [left, y1 + lift, z1],
            [right, y1 + lift, z1], [right, y0 + lift, z0], [0.94, 0.96, 1]);
        }
      }
      // Closed cab with chamfered roof and inset dark windows.
      shell([
        [-0.56, 0.72, 0.78, 0.66, 0.86],
        [-0.43, 0.72, 0.79, 0.57, 1.32],
        [-0.31, 0.70, 0.79, 0.54, 1.39],
        [0.39, 0.69, 0.79, 0.53, 1.38],
        [0.51, 0.68, 0.79, 0.56, 1.30],
        [0.92, 0.65, 0.76, 0.62, 0.82],
      ], [0.10, 0.22, 0.33]);
      shell([
        [-0.43, 0.57, 1.31, 0.52, 1.37],
        [-0.30, 0.56, 1.38, 0.49, 1.43],
        [0.38, 0.55, 1.37, 0.48, 1.42],
        [0.51, 0.56, 1.29, 0.52, 1.34],
      ], paint);
      boxMesh(carData, 0, 0.79, -1.06, 1.29, 0.025, 0.92, trim);
      boxMesh(carData, 0, 0.79, -1.51, 1.49, 0.20, 0.14, paint);
      boxMesh(carData, 0, 0.29, -1.65, 1.55, 0.19, 0.18, trim);
      boxMesh(carData, 0, 0.32, -1.75, 0.77, 0.12, 0.08, silver);
      boxMesh(carData, 0, 0.33, 1.62, 1.4, 0.13, 0.15, trim);
      // Front headlights, inset lenses and the central grille.
      boxMesh(carData, 0, 0.46, 1.67, 0.48, 0.12, 0.07, trim);
      for (const y of [0.485, 0.535])
        boxMesh(carData, 0, y, 1.712, 0.38, 0.012, 0.012, silver);
      for (const side of [-1, 1]) {
        boxMesh(carData, side * 0.44, 0.45, 1.67, 0.34, 0.16, 0.075, trim);
        boxMesh(carData, side * 0.44, 0.475, 1.714, 0.27, 0.11, 0.025, [1, 0.94, 0.75]);
        boxMesh(carData, side * 0.44, 0.49, 1.731, 0.21, 0.035, 0.012, [1, 1, 0.94]);
        boxMesh(carData, side * 0.72, 0.79, -1.04, 0.14, 0.20, 0.94, paint);
        boxMesh(carData, side * 0.76, 0.99, 0.55, 0.20, 0.13, 0.16, trim);
        boxMesh(carData, side * 0.15, 1.432, 0.03, 0.11, 0.012, 0.57, [0.94, 0.96, 1]);
        boxMesh(carData, side * 0.15, 0.80, -1.59, 0.11, 0.17, 0.025, [0.94, 0.96, 1]);
        boxMesh(carData, side * 0.61, 0.57, -1.64, 0.29, 0.17, 0.055, [1, 0.06, 0.035]);
        boxMesh(carData, side * 0.15, 0.842, -0.98, 0.12, 0.012, 0.42, [0.94, 0.96, 1]);
        boxMesh(carData, side * 0.15, 0.49, -1.64, 0.12, 0.18, 0.025, [0.94, 0.96, 1]);
        tube([side * 0.43, 0.29, -1.63], [side * 0.43, 0.29, -1.83], 0.075, silver);
        for (const z of [-1.08, 1.08]) {
          for (let j = 0; j < 8; j++) {
            const a = j * Math.PI / 8, b = (j + 1) * Math.PI / 8;
            const point = (xx: number, t: number, radius: number): V => [xx, 0.37 + radius * Math.sin(t), z + radius * Math.cos(t)];
            panel(carData, point(side * 0.72, a, 0.45), point(side * 1.03, a, 0.45), point(side * 1.03, b, 0.45), point(side * 0.72, b, 0.45), trim);
          }
        }
      }
      for (let k = 0; k < 4; k++) {
        const out: number[] = [];
        for (let j = 0; j < 20; j++) {
          const a = (j * Math.PI) / 10,
            b = ((j + 1) * Math.PI) / 10;
          const p = (x: number, r: number, t: number): V => [x, r * Math.cos(t), r * Math.sin(t)];
          panel(
            out,
            p(-0.15, 0.37, a),
            p(0.15, 0.37, a),
            p(0.15, 0.37, b),
            p(-0.15, 0.37, b),
            [0.035, 0.04, 0.05],
          );
          for (const side of [-1, 1]) {
            const x = side * 0.151;
            face(out, [x, 0, 0], p(x, 0.37, a), p(x, 0.37, b), [0.07, 0.08, 0.09]);
            face(
              out,
              [x + side * 0.002, 0, 0],
              p(x + side * 0.002, 0.23, a),
              p(x + side * 0.002, 0.23, b),
              j % 4 === 0 ? [0.75, 0.8, 0.86] : [0.24, 0.28, 0.34],
            );
          }
        }
        wheelData.push(out);
      }
      const carBuffer = gl.createBuffer()!;
      const valleyBuffer = gl.createBuffer()!;
      const carFrame = new Float32Array(
        carData.length + wheelData.reduce((n, w) => n + w.length, 0),
      );
      const chunks = new Map<number, { buffer: WebGLBuffer; count: number }[]>();
      const globalRoad = road,
        globalHeight = height,
        globalDeck = deck;
      const buildChunk = function* (index: number): Generator<void, void, unknown> {
        const offset = index * length;
        const road = (z: number) => globalRoad(z + offset),
          height = (x: number, z: number) => globalHeight(x, z + offset),
          deck = (z: number) => globalDeck(z + offset);
        const bridgeCenters = world === 'valley'
          ? VALLEY_BRIDGES.filter((z) => z + route.span >= offset && z - route.span < offset + length).map((z) => z - offset)
          : route.bridges;
        const tunnelCenters = world === 'valley'
          ? VALLEY_TUNNELS.filter((z) => z + route.span >= offset && z - route.span < offset + length).map((z) => z - offset)
          : route.tunnels;
        let seed = 81 + index * 7919;
        const rand = () => {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          return seed / 4294967296;
        };
        const data: number[] = [];
        const tri = (a: V, b: V, c: V, col: V) => {
          const mid = (a[2] + b[2] + c[2]) / 3;
          if (!preview && (mid < (index === 0 ? -20 : 0) || mid >= length)) return;
          let n = unit(cross(sub(b, a), sub(c, a)));
          for (const p of [a, b, c]) data.push(p[0], p[1], p[2] + offset, ...n, ...col);
        };
        const quad = (a: V, b: V, c: V, d: V, col: V) => {
          tri(a, b, c, col);
          tri(a, c, d, col);
        };
        const ground = (x: number, z: number): V => [x, height(x, z), z];
        for (let z = -20; z < 240; z += 2)
          for (let x = -80; x < 80; x += 2) { yield; 
            const k = 0.91 + rand() * 0.13;
            quad(
              ground(x, z),
              ground(x, z + 2),
              ground(x + 2, z + 2),
              ground(x + 2, z),
              fantasy
                ? candy
                  ? [0.98 * k, 0.69 * k, 0.81 * k]
                  : sky
                    ? [0.66 * k, 0.83 * k, 0.97 * k]
                    : ocean
                      ? [0.26 * k, 0.66 * k, 0.72 * k]
                      : space
                        ? [0.25 * k, 0.25 * k, 0.39 * k]
                        : magic
                          ? [0.4 * k, 0.65 * k, 0.39 * k]
                          : [0.43 * k, 0.72 * k, 0.29 * k]
                : city
                  ? [0.49 * k, 0.76 * k, 0.35 * k]
                  : nile
                    ? [0.4 * k, 0.78 * k, 0.25 * k]
                    : flowers
                      ? [0.38 * k, 0.68 * k, 0.29 * k]
                      : desert
                        ? [0.83 * k, 0.59 * k, 0.32 * k]
                        : snow
                          ? [0.88 * k, 0.93 * k, 0.96 * k]
                          : island
                            ? x > road(z) + 4
                              ? [0.88 * k, 0.76 * k, 0.48 * k]
                              : [0.43 * k, 0.66 * k, 0.26 * k]
                            : forest
                              ? [0.25 * k, 0.39 * k, 0.16 * k]
                              : [0.35 * k, 0.64 * k, 0.24 * k],
            );
          }
        const strip = (z: number, a: number, b: number, col: V, lift = 0.05) => {
          const p = (t: number, o: number): V => [road(t) + o, deck(t) + lift, t];
          quad(p(z, a), p(z + 1, a), p(z + 1, b), p(z, b), col);
        };
        if (
          !forest &&
          !island &&
          !desert &&
          !snow &&
          !flowers &&
          !city &&
          !nile &&
          !urban &&
          !fantasy
        )
          for (let z = -20; z < 239; z++) { yield; 
            strip(z, -4.6, 4.6, [0.66, 0.58, 0.42]);
            strip(z, -3.9, 3.9, [0.31 + rand() * 0.015, 0.34, 0.36], 0.08);
            for (const x of [-3.65, 3.5]) strip(z, x, x + 0.15, [0.92, 0.89, 0.76], 0.1);
            if (z % 9 < 4) strip(z, -0.065, 0.065, [0.96, 0.86, 0.52], 0.11);
          }
        const ellipsoid = (
          x: number,
          y: number,
          z: number,
          rx: number,
          ry: number,
          rz: number,
          col: V,
          steps = 10,
        ) => {
          const p = (a: number, b: number): V => [
            x + rx * Math.sin(a) * Math.cos(b),
            y + ry * Math.cos(a),
            z + rz * Math.sin(a) * Math.sin(b),
          ];
          for (let i = 0; i < 6; i++)
            for (let j = 0; j < steps; j++) {
              const a = (i * Math.PI) / 6,
                b = (j * 2 * Math.PI) / steps,
                aa = ((i + 1) * Math.PI) / 6,
                bb = ((j + 1) * 2 * Math.PI) / steps;
              quad(p(a, b), p(aa, b), p(aa, bb), p(a, bb), col);
            }
        };
        const branchMesh = (a: V, b: V, r1: number, r2: number, col: V) => {
          const axis = unit(sub(b, a)),
            u = unit(cross(axis, Math.abs(axis[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
            v = cross(axis, u);
          const ring = (p: V, r: number, t: number): V => [
            p[0] + r * (u[0] * Math.cos(t) + v[0] * Math.sin(t)),
            p[1] + r * (u[1] * Math.cos(t) + v[1] * Math.sin(t)),
            p[2] + r * (u[2] * Math.cos(t) + v[2] * Math.sin(t)),
          ];
          for (let j = 0; j < 7; j++) {
            const t = (j * 6.283) / 7,
              q = ((j + 1) * 6.283) / 7;
            quad(ring(a, r1, t), ring(a, r1, q), ring(b, r2, q), ring(b, r2, t), col);
          }
        };
        if (city || nile || urban || fantasy) {
          const slab = (x: number, z: number, w: number, d: number, y: number, col: V) =>
            quad([x, y, z], [x, y, z + d], [x + w, y, z + d], [x + w, y, z], col);
          const block = (x: number, z: number, w: number, d: number, h: number, col: V, y = 0) => {
            const a: V = [x, y, z],
              b: V = [x + w, y, z],
              cc: V = [x + w, y, z + d],
              dd: V = [x, y, z + d],
              e: V = [x, y + h, z],
              f: V = [x + w, y + h, z],
              g: V = [x + w, y + h, z + d],
              k: V = [x, y + h, z + d];
            quad(a, b, f, e, col);
            quad(b, cc, g, f, col);
            quad(cc, dd, k, g, col);
            quad(dd, a, e, k, col);
            quad(e, k, g, f, col);
          };
          const colors: V[] = [
            [1, 0.68, 0.47],
            [0.49, 0.81, 0.96],
            [1, 0.88, 0.53],
            [0.91, 0.63, 0.83],
            [0.59, 0.88, 0.72],
            [1, 0.94, 0.81],
          ];
          const white: V = [1, 0.96, 0.85],
            wood: V = [0.64, 0.39, 0.23],
            glass: V = [0.28, 0.6, 0.76];
          const tree = (x: number, z: number, s: number) => {
            branchMesh([x, 0, z], [x, 2.5 * s, z], 0.19 * s, 0.08 * s, wood);
            for (let j = 0; j < 5; j++) {
              const t = j * 2.4;
              ellipsoid(
                x + Math.cos(t) * 0.65 * s,
                2.5 * s + (j % 3) * 0.38 * s,
                z + Math.sin(t) * 0.65 * s,
                1.05 * s,
                1.1 * s,
                1.05 * s,
                [0.25 + j * 0.035, 0.65 + j * 0.025, 0.24],
                8,
              );
            }
          };
          const flowersAt = (x: number, z: number) => {
            for (let i = 0; i < 9; i++) {
              const xx = x + (rand() - 0.5) * 1.5,
                zz = z + (rand() - 0.5) * 1.5;
              branchMesh([xx, 0.06, zz], [xx, 0.36, zz], 0.025, 0.015, [0.28, 0.62, 0.19]);
              ellipsoid(xx, 0.38, zz, 0.14, 0.09, 0.14, colors[i % 5], 5);
            }
          };
          const shadow = (x: number, z: number, w: number, d: number) =>
            ellipsoid(x, 0.025, z, w, 0.018, d, [0.3, 0.48, 0.23], 12);
          const bench = (x: number, z: number) => {
            for (const dx of [-0.65, 0.65]) block(x + dx, z, 0.13, 0.5, 0.48, [0.25, 0.37, 0.39]);
            block(x - 0.8, z, 1.6, 0.55, 0.12, wood, 0.48);
            block(x - 0.8, z + 0.48, 1.6, 0.12, 0.45, wood, 0.65);
          };
          const hedge = (x: number, z: number, n: number) => {
            for (let j = 0; j < n; j++)
              ellipsoid(x + j * 0.55, 0.45, z, 0.43, 0.55, 0.46, [0.28, 0.66, 0.26], 7);
          };
          const awning = (x: number, z: number, w: number) => {
            for (let j = 0; j < 10; j++) {
              const a = x + (j * w) / 10,
                b = a + w / 10;
              quad(
                [a, 2.6, z],
                [b, 2.6, z],
                [b, 2.12, z - 1.1],
                [a, 2.12, z - 1.1],
                j % 2 ? white : [0.96, 0.35, 0.3],
              );
              block(a, z - 1.12, w / 10, 0.08, 0.2, j % 2 ? white : [0.96, 0.35, 0.3], 1.94);
            }
          };
          const house = (
            x: number,
            z: number,
            w: number,
            d: number,
            h: number,
            col: V,
            roof: boolean,
          ) => {
            shadow(x + w / 2 + 0.6, z + d / 2 + 0.6, w * 0.66, d * 0.65);
            block(x, z, w, d, h, col);
            block(x - 0.12, z - 0.12, w + 0.24, d + 0.24, 0.18, white, h - 0.15);
            if (roof) {
              const a: V = [x - 0.3, h, z - 0.3],
                b: V = [x + w + 0.3, h, z - 0.3],
                cc: V = [x + w + 0.3, h, z + d + 0.3],
                dd: V = [x - 0.3, h, z + d + 0.3],
                e: V = [x + w / 2, h + 1.6, z - 0.3],
                f: V = [x + w / 2, h + 1.6, z + d + 0.3];
              const tile: V = [0.84, 0.32, 0.2];
              tri(a, b, e, tile);
              tri(dd, f, cc, tile);
              quad(a, e, f, dd, tile);
              quad(b, cc, f, e, tile);
            } else {
              block(x + 0.25, z + 0.25, w - 0.5, d - 0.5, 0.45, white, h);
              block(x + w * 0.3, z + d * 0.3, w * 0.4, d * 0.4, 0.9, col, h + 0.45);
            }
            for (let y = 1.4; y < h - 0.5; y += 2.2) {
              for (let j = 0; j < Math.floor(w / 1.8); j++) {
                const wx = x + 0.55 + j * 1.8;
                block(wx - 0.08, z - 0.08, 1.18, 0.1, 1.25, white, y - 0.08);
                block(wx, z - 0.13, 1, 0.07, 1.08, glass, y);
                block(wx + 0.46, z - 0.18, 0.07, 0.06, 1.08, white, y);
                block(wx - 0.15, z - 0.35, 1.3, 0.42, 0.12, white, y - 0.15);
                if (y > 2) block(wx, z - 0.42, 1, 0.24, 0.18, [0.91, 0.43, 0.32], y - 0.03);
              }
              for (let j = 0; j < Math.floor(d / 2); j++) {
                const zz = z + 0.55 + j * 2;
                for (const side of [-1, 1]) {
                  const xx = side < 0 ? x - 0.12 : x + w;
                  block(xx, zz, 0.12, 1.15, 1.2, white, y - 0.06);
                  block(side < 0 ? xx - 0.04 : xx + 0.12, zz + 0.08, 0.04, 0.99, 1.04, glass, y);
                }
              }
            }
            block(x + w * 0.42, z - 0.16, w * 0.19, 0.18, 1.9, wood);
            for (const xx of [x + 0.1, x + w - 0.28]) block(xx, z - 0.14, 0.18, 0.18, h, white);
            if (city) {
              block(x + 0.3, z - 0.2, w - 0.6, 0.12, 0.22, white, 2.75);
              awning(x + 0.4, z - 0.22, w - 0.8);
              for (let j = 0; j < 3; j++) {
                block(
                  x + 0.45 + (j * (w - 0.8)) / 3,
                  z - 0.18,
                  (w - 0.8) / 3 - 0.12,
                  0.1,
                  1.2,
                  [0.35, 0.67, 0.77],
                  0.65,
                );
              }
            } else {
              for (let j = 0; j < 5; j++) {
                block(
                  x + 0.2 + (j * (w - 0.4)) / 5,
                  z - 0.07,
                  0.14,
                  0.1,
                  0.35,
                  [0.74, 0.48, 0.28],
                  h - 0.65,
                );
              }
              block(x + 0.3, z + 0.3, 0.65, 0.65, 0.65, [0.77, 0.43, 0.25], h + 0.45);
            }
          };
          for (let z = -20; z < 239; z++) { yield; 
            strip(z, -5.5, 5.5, city ? [0.93, 0.83, 0.68] : [0.82, 0.72, 0.46]);
            strip(z, -3.7, 3.7, city ? [0.4, 0.45, 0.49] : [0.78, 0.6, 0.37], 0.08);
            if (city) {
              for (const side of [-1, 1])
                strip(z, side * 3.5 - 0.06, side * 3.5 + 0.06, white, 0.1);
              if (z % 8 < 4) strip(z, -0.07, 0.07, [1, 0.91, 0.54], 0.1);
            }
          }
          if (fantasy) {
            const pink: V = [1, 0.36, 0.66],
              gold: V = [1, 0.81, 0.25],
              purple: V = [0.62, 0.4, 0.91],
              cyan: V = [0.29, 0.89, 0.94];
            for (let z = -20; z < 239; z++) { yield; 
              strip(
                z,
                -5,
                5,
                candy ? pink : sky ? white : space ? purple : ocean ? cyan : gold,
                0.12,
              );
              strip(
                z,
                -3.5,
                3.5,
                candy
                  ? [1, 0.85, 0.89]
                  : sky
                    ? [0.7, 0.83, 0.96]
                    : ocean
                      ? [0.38, 0.69, 0.77]
                      : space
                        ? [0.29, 0.34, 0.52]
                        : magic
                          ? [0.74, 0.59, 0.78]
                          : [0.68, 0.49, 0.28],
                0.15,
              );
              if (z % 6 < 3) strip(z, -0.08, 0.08, white, 0.17);
            }
            for (let z = 10; z < 230; z += 12)
              for (const side of [-1, 1]) { yield; 
                const x = road(z) + side * (7 + rand() * 3);
                if (candy) {
                  const h = 3 + rand() * 2;
                  branchMesh([x, 0, z], [x, h, z], 0.22, 0.22, white);
                  ellipsoid(x, h, z, 1.45, 1.45, 0.45, colors[Math.floor(rand() * 6)], 14);
                  for (let j = 0; j < 9; j++) {
                    const t = j * 2.4,
                      rr = j * 0.13;
                    ellipsoid(
                      x + Math.cos(t) * rr,
                      h + Math.sin(t) * rr,
                      z - 0.43,
                      0.19,
                      0.19,
                      0.1,
                      white,
                      7,
                    );
                  }
                  for (let j = 0; j < 4; j++)
                    ellipsoid(x + j * 0.65, 0.45, z + 3, 0.45, 0.45, 0.45, colors[j], 8);
                  if (z % 24 === 10) {
                    house(x + side * 6, z, 5, 6, 3.5, pink, true);
                    ellipsoid(x + side * 6 + 2.5, 4.8, z + 3, 2.8, 1.1, 3.3, purple, 12);
                  }
                }
                if (dino) {
                  tree(x, z, 1.5);
                  const xx = x + side * 5;
                  ellipsoid(xx, 1.8, z + 4, 1.5, 1.3, 2.5, [0.4, 0.72, 0.28], 12);
                  branchMesh([xx, 2, z + 3], [xx, 4.8, z + 1], 0.65, 0.38, [0.43, 0.75, 0.31]);
                  ellipsoid(xx, 4.9, z + 0.7, 0.65, 0.55, 0.9, [0.46, 0.77, 0.34], 10);
                  branchMesh([xx, 1.8, z + 6], [xx, 0.9, z + 9], 0.65, 0.03, [0.39, 0.68, 0.25]);
                  for (const dx of [-0.8, 0.8])
                    for (const dz of [3, 5])
                      branchMesh(
                        [xx + dx, 0, z + dz],
                        [xx + dx, 1.6, z + dz],
                        0.3,
                        0.4,
                        [0.38, 0.65, 0.25],
                      );
                  ellipsoid(xx - 0.4, 5.1, z + 0.2, 0.1, 0.12, 0.12, [0.12, 0.18, 0.13], 6);
                }
                if (sky) {
                  for (let j = 0; j < 5; j++)
                    ellipsoid(x + j * 1.2, -0.2, z + Math.sin(j) * 2, 2.4, 1.2, 2.8, white, 10);
                  if (z % 24 === 10) {
                    block(x, z, 4, 5, 3.5, [0.92, 0.87, 1]);
                    branchMesh([x + 2, 3.5, z + 2.5], [x + 2, 6.2, z + 2.5], 2.7, 0.03, purple);
                    for (let j = 0; j < 3; j++)
                      ellipsoid(x + side * 5, 3 + j, z + 3, 1.3, 0.65, 1.3, white, 9);
                  }
                }
                if (ocean) {
                  for (let j = 0; j < 5; j++) {
                    const xx = x + j * 0.5,
                      h = 1 + rand() * 2;
                    branchMesh([xx, 0, z], [xx, h, z], 0.15, 0.1, colors[j]);
                    branchMesh(
                      [xx, h * 0.5, z],
                      [xx + 0.65, h + 0.3, z + 0.3],
                      0.1,
                      0.03,
                      colors[j],
                    );
                  }
                  const y = 3 + rand() * 3;
                  ellipsoid(x, y, z + 4, 1.1, 0.6, 0.35, gold, 10);
                  tri([x + 1, y, z + 4], [x + 2, y + 0.65, z + 4], [x + 2, y - 0.65, z + 4], pink);
                  ellipsoid(x - 0.65, y + 0.15, z + 3.7, 0.12, 0.12, 0.12, [0.1, 0.17, 0.24], 6);
                  for (let j = 0; j < 4; j++)
                    ellipsoid(x + 0.4 * j, y + j * 0.65, z + 2, 0.13, 0.13, 0.13, cyan, 6);
                }
                if (magic) {
                  house(x, z, 4.5, 5, 3.2, colors[Math.floor(rand() * 6)], true);
                  branchMesh([x + 2.25, 3.2, z + 2.5], [x + 2.25, 6.5, z + 2.5], 3, 0.03, purple);
                  tree(x + side * 5, z + 5, 1.2);
                  branchMesh([x, 0, z - 2], [x, 2.4, z - 2], 0.08, 0.06, wood);
                  ellipsoid(x, 2.5, z - 2, 0.35, 0.45, 0.35, gold, 8);
                  flowersAt(x, z - 3);
                }
                if (space) {
                  const y = 4 + rand() * 5;
                  ellipsoid(x, y, z, 2.5, 2.5, 2.5, colors[Math.floor(rand() * 6)], 14);
                  for (let j = 0; j < 24; j++) {
                    const a = (j * 6.283) / 24,
                      b = ((j + 1) * 6.283) / 24;
                    quad(
                      [x + 3 * Math.cos(a), y, z + 3 * Math.sin(a)],
                      [x + 4 * Math.cos(a), y, z + 4 * Math.sin(a)],
                      [x + 4 * Math.cos(b), y, z + 4 * Math.sin(b)],
                      [x + 3 * Math.cos(b), y, z + 3 * Math.sin(b)],
                      gold,
                    );
                  }
                  if (z % 24 === 10) {
                    branchMesh([x, 0, z + 6], [x, 5, z + 6], 0.8, 0.8, white);
                    branchMesh([x, 5, z + 6], [x, 7, z + 6], 0.8, 0.02, pink);
                    ellipsoid(x, 3.7, z + 5.25, 0.42, 0.42, 0.12, cyan, 8);
                  }
                }
              }
            if (space) {
              for (let i = 0; i < 150; i++)
                ellipsoid(
                  -70 + rand() * 140,
                  12 + rand() * 35,
                  20 + rand() * 220,
                  0.1,
                  0.1,
                  0.1,
                  white,
                  5,
                );
            }
          } else if (urban) {
            const stone: V = [0.86, 0.75, 0.57],
              blue: V = [0.22, 0.7, 0.84];
            for (let z = -20; z < 239; z++) { yield; 
              strip(z, -5, 5, alpine ? [0.77, 0.73, 0.63] : stone, 0.11);
              strip(z, -3.5, 3.5, arabian ? [0.78, 0.61, 0.43] : [0.39, 0.44, 0.48], 0.13);
              if (arabian) {
                for (let j = 0; j < 7; j++)
                  strip(z, -3.5 + j, 0.04 - 3.5 + j, [0.64, 0.49, 0.34], 0.14);
              } else if (z % 8 < 4) strip(z, -0.06, 0.06, white, 0.15);
            }
            for (let z = 10; z < 230; z += 16) { yield; 
              const x = road(z);
              if (coastal) {
                house(x - 13, z, 6, 8, 4 + rand() * 3, colors[Math.floor(rand() * 6)], true);
                tree(x - 6.5, z + 3, 0.8);
                flowersAt(x - 6, z);
                block(x + 6, z, 1, 13, 0.4, white);
                if (z % 32 === 10) {
                  block(13, z, 15, 3, 0.35, wood);
                  for (let j = 0; j < 3; j++) {
                    const bx = 18 + j * 5;
                    ellipsoid(bx, 0.25, z + 5, 0.7, 0.3, 2.1, colors[j], 10);
                    branchMesh([bx, 0.3, z + 5], [bx, 3.5, z + 5], 0.05, 0.04, wood);
                    tri([bx, 3.4, z + 5], [bx, 0.7, z + 5], [bx, 0.7, z + 7], white);
                  }
                }
              }
              if (alpine) {
                for (const side of [-1, 1]) {
                  const xx = x + side * 10 - (side < 0 ? 6 : 0);
                  house(xx, z, 6, 7, 3.4, side < 0 ? [0.94, 0.83, 0.65] : [0.77, 0.54, 0.32], true);
                  block(xx, z - 0.35, 6, 0.35, 0.22, wood, 2.7);
                  for (let j = 0; j < 5; j++)
                    block(xx + j * 1.2, z - 0.42, 0.13, 0.13, 0.65, wood, 2.8);
                  flowersAt(xx + 2, z - 2);
                  for (let j = 0; j < 3; j++) {
                    const tx = x + side * (16 + j * 4);
                    branchMesh([tx, 0, z + j * 2], [tx, 5, z + j * 2], 0.17, 0.05, wood);
                    for (let k = 0; k < 4; k++)
                      branchMesh(
                        [tx, 1 + k, z + j * 2],
                        [tx, 3 + k, z + j * 2],
                        1.3 - k * 0.23,
                        0.02,
                        [0.19, 0.48, 0.28],
                      );
                  }
                }
              }
              if (arabian) {
                for (const side of [-1, 1]) {
                  const xx = x + side * 7 - (side < 0 ? 5 : 0);
                  house(xx, z, 5, 9, 4 + rand() * 2, [0.93, 0.76, 0.52], false);
                  awning(xx + 0.2, z - 0.3, 4.6);
                  for (let j = 0; j < 3; j++) {
                    block(xx + j * 1.5, z - 0.9, 1.1, 0.65, 0.65, wood);
                    ellipsoid(xx + 0.5 + j * 1.5, 0.8, z - 0.7, 0.45, 0.3, 0.4, colors[j], 7);
                  }
                  branchMesh(
                    [x + side * 5.7, 0, z + 3],
                    [x + side * 5.7, 2.8, z + 3],
                    0.07,
                    0.06,
                    wood,
                  );
                  ellipsoid(x + side * 5.7, 2.7, z + 3, 0.22, 0.35, 0.22, [1, 0.78, 0.26], 8);
                }
              }
              if (future) {
                for (const side of [-1, 1]) {
                  const xx = x + side * 12;
                  const h = 9 + rand() * 9;
                  branchMesh([xx, 0, z], [xx, h, z], 3.2, 2.2, [0.7, 0.88, 0.94]);
                  for (let j = 1; j < h; j += 1.6)
                    branchMesh(
                      [xx, j, z],
                      [xx, j + 0.35, z],
                      3.15 - (j / h) * 0.9,
                      3.15 - (j / h) * 0.9,
                      [0.24, 0.6, 0.78],
                    );
                  ellipsoid(xx, h, z, 2.3, 0.65, 2.3, white, 12);
                  for (let j = 0; j < 3; j++)
                    ellipsoid(
                      xx + (j - 1) * 1.1,
                      h + 0.65,
                      z,
                      0.8,
                      0.6,
                      0.8,
                      [0.36, 0.77, 0.39],
                      8,
                    );
                  tree(x + side * 6.5, z + 4, 0.75);
                  flowersAt(x + side * 6, z + 1);
                }
                block(x + 8, z, 0.7, 0.7, 5.8, white);
              }
            }
            if (coastal) {
              slab(15, -20, 65, 260, 0.09, blue);
              for (let z = 0; z < 230; z += 3)
                slab(16 + rand() * 30, z, 2 + rand() * 3, 0.13, 0.1, [0.72, 0.93, 0.96]);
            }
            if (alpine) {
              for (let i = 0; i < 18; i++) { yield; 
                const x = (i % 2 ? 1 : -1) * (35 + rand() * 20),
                  z = 20 + i * 13,
                  h = 14 + rand() * 12;
                branchMesh([x, 0, z], [x, h, z], 15, 3, [0.53, 0.66, 0.69]);
                branchMesh([x, h, z], [x, h + 7, z], 3, 0.02, white);
              }
            }
            if (arabian) {
              for (const z of [30, 90, 150]) { yield; 
                const x = road(z);
                for (let j = 0; j < 12; j++) {
                  const a = (j * Math.PI) / 12,
                    b = ((j + 1) * Math.PI) / 12;
                  branchMesh(
                    [x + 5 * Math.cos(a), 5 * Math.sin(a), z],
                    [x + 5 * Math.cos(b), 5 * Math.sin(b), z],
                    0.55,
                    0.55,
                    stone,
                  );
                }
              }
            }
            if (future) {
              for (let z = -20; z < 239; z++) { yield; 
                block(road(z) + 7.5, z, 2, 1, 0.35, [0.74, 0.85, 0.9], 5.5);
                block(road(z) + 8.3, z, 0.3, 1, 0.15, [0.26, 0.54, 0.71], 5.85);
              }
              for (const z of [25, 85, 145]) { yield; 
                const x = road(z) + 8.5;
                ellipsoid(x, 6.45, z, 0.85, 0.65, 3.5, white, 12);
                ellipsoid(x, 6.65, z, 0.72, 0.38, 2.8, blue, 12);
              }
            }
          } else if (city) {
            for (let z = 0; z < 230; z += 32) { yield; 
              slab(-65, z, 130, 5, 0.11, [0.4, 0.45, 0.49]);
              for (let j = 0; j < 8; j++)
                slab(road(z) - 3.5 + j * 0.9, z + 5, 0.48, 1.8, 0.12, white);
            }
            for (let z = 10; z < 225; z += 32)
              for (const side of [-1, 1]) { yield; 
                const x = road(z) + side * 10 - (side < 0 ? 6 : 0);
                if (z % 64 === 10 && side === 1) {
                  slab(x - 2, z, 12, 16, 0.04, [0.88, 0.78, 0.6]);
                  ellipsoid(x + 4, 0.25, z + 7, 3, 0.3, 3, [0.91, 0.86, 0.73], 14);
                  ellipsoid(x + 4, 0.48, z + 7, 2.5, 0.15, 2.5, [0.25, 0.78, 0.89], 14);
                  branchMesh([x + 4, 0.4, z + 7], [x + 4, 2.4, z + 7], 0.15, 0.06, [0.63, 0.91, 1]);
                  for (let j = 0; j < 4; j++) flowersAt(x + j * 2, z + 2);
                  continue;
                }
                for (let j = 0; j < 2; j++) {
                  const xx = x + side * j * 10,
                    h = 4 + rand() * 5;
                  house(
                    xx,
                    z,
                    6,
                    9,
                    h,
                    colors[(Math.floor(z / 32) + j + (side === 1 ? 2 : 0)) % 6],
                    j === 0,
                  );
                }
              }
            for (let z = 9; z < 225; z += 32) { yield; 
              const x = road(z) + 8;
              bench(x, z + 3);
              hedge(x + 1, z + 13, 7);
              for (let j = 0; j < 4; j++) flowersAt(x + j * 0.65, z + 12);
            }
            for (let z = 8; z < 225; z += 8)
              for (const side of [-1, 1]) { yield; 
                if (z % 32 < 7) continue;
                const x = road(z) + side * 6.5;
                tree(x, z, 0.75 + rand() * 0.25);
                flowersAt(x, z + 2);
                if (z % 16 === 8) {
                  branchMesh([x, 0, z + 3], [x, 3.5, z + 3], 0.08, 0.06, [0.31, 0.43, 0.46]);
                  ellipsoid(x, 3.5, z + 3, 0.32, 0.22, 0.32, white, 7);
                }
              }
          } else {
            slab(15, -20, 13, 260, 0.07, [0.2, 0.71, 0.79]);
            for (let z = -10; z < 235; z += 3) { yield; 
              slab(15, z, 0.55, 2, 0.09, [0.65, 0.91, 0.85]);
              slab(27.5, z, 0.5, 2, 0.09, [0.65, 0.91, 0.85]);
              if (z % 9 === 0) slab(17 + rand() * 8, z, 1.7, 0.13, 0.09, [0.69, 0.93, 0.92]);
            }
            for (let z = 8; z < 230; z += 22) { yield; 
              for (let j = 0; j < 10; j++) {
                const x = -42 + j * 3;
                slab(x, z, 2.4, 17, 0.06, [0.29 + rand() * 0.18, 0.67 + rand() * 0.2, 0.18]);
                for (let k = 0; k < 8; k++)
                  for (let m = 0; m < 2; m++) {
                    const xx = x + 0.6 + m,
                      zz = z + 1 + k * 2;
                    tri(
                      [xx - 0.25, 0.07, zz],
                      [xx, 0.65, zz],
                      [xx + 0.25, 0.07, zz],
                      [0.42, 0.81, 0.23],
                    );
                  }
              }
              const x = road(z) + 7;
              house(x, z, 4.5, 5, 3.2, colors[Math.floor(rand() * 6)], false);
              block(x - 0.4, z - 1, 5.3, 0.25, 0.65, white);
              flowersAt(x, z - 2);
              if (z % 44 === 8) house(-12, z + 7, 5, 6, 3.8, colors[2], true);
            }
            for (let z = 12; z < 230; z += 10) { yield; 
              const x = road(z) - 6.5,
                h = 4 + rand() * 2;
              branchMesh([x, 0, z], [x + 0.3, h, z], 0.2, 0.1, wood);
              for (let j = 0; j < 9; j++) {
                const t = (j * 6.283) / 9,
                  dx = Math.cos(t),
                  dz = Math.sin(t);
                quad(
                  [x + 0.3, h, z],
                  [x + 0.3 + dx * 1.2 - dz * 0.45, h + 0.65, z + dz * 1.2 + dx * 0.45],
                  [x + 0.3 + dx * 2.7, h - 0.65, z + dz * 2.7],
                  [x + 0.3 + dx * 1.2 + dz * 0.45, h + 0.65, z + dz * 1.2 - dx * 0.45],
                  [0.2, 0.65 + j * 0.018, 0.23],
                );
              }
              flowersAt(x, z + 2);
            }
            for (let z = 14; z < 225; z += 22) { yield; 
              const x = road(z) - 8;
              for (let j = 0; j < 7; j++) {
                block(x, z + j * 0.65, 0.12, 0.12, 0.7, wood);
                if (j < 6) block(x, z + j * 0.65, 0.09, 0.65, 0.09, wood, 0.42);
              }
              tree(x - 2, z + 3, 0.9);
              for (let j = 0; j < 5; j++) flowersAt(x - 1, z + j * 0.8);
            }
            for (let z = 20; z < 225; z += 36) { yield; 
              const x = 21;
              const hull: V = [0.67, 0.36, 0.18];
              ellipsoid(x, 0.16, z, 0.75, 0.24, 2.2, hull, 10);
              ellipsoid(x, 0.32, z, 0.53, 0.12, 1.7, [0.92, 0.72, 0.43], 10);
              branchMesh([x, 0.35, z], [x, 3.3, z], 0.045, 0.035, wood);
              tri([x, 3.2, z], [x, 0.7, z], [x, 0.7, z + 1.7], white);
            }
            for (const z of [35, 100, 165]) { yield; 
              block(13, z, 17, 3, 0.35, [0.78, 0.57, 0.32], 0.12);
              for (let j = 0; j < 9; j++)
                for (const side of [0, 1])
                  block(13 + j * 2, z + side * 2.8, 0.12, 0.12, 0.8, wood, 0.47);
              for (const side of [0, 1]) block(13, z + side * 2.8, 17, 0.12, 0.12, wood, 1.15);
            }
          }
          for (let i = 0; i < 12; i++) { yield; 
            const x = -65 + rand() * 130,
              z = 35 + rand() * 180,
              y = 18 + rand() * 9;
            for (let j = 0; j < 4; j++)
              ellipsoid(x + j * 2.5, y + rand(), z, 3.5, 1.5, 2, [1, 1, 0.98], 8);
          }
        } else if (flowers) {
          const palette: V[] = [
            [0.95, 0.35, 0.53],
            [0.99, 0.75, 0.16],
            [0.64, 0.35, 0.86],
            [0.98, 0.88, 0.83],
            [0.96, 0.48, 0.24],
          ];
          for (let z = -20; z < 239; z++) { yield; 
            strip(z, -3.2, 3.2, [0.67, 0.51, 0.39]);
            strip(z, -2.75, 2.75, [0.88, 0.75, 0.62], 0.08);
            if (z % 2 === 0) strip(z, -2.75, 2.75, [0.77, 0.64, 0.52], 0.09);
            for (const side of [-1, 1])
              strip(z, side * 2.95 - 0.12, side * 2.95 + 0.12, [0.91, 0.85, 0.73], 0.12);
          }
          const bloom = (x: number, z: number, s: number, col: V) => {
            const y = height(x, z),
              h = y + s * 2.4;
            branchMesh([x, y, z], [x, h, z], s * 0.075, s * 0.045, [0.24, 0.52, 0.18]);
            for (const side of [-1, 1]) {
              tri(
                [x, y + s * 0.65, z],
                [x + side * s * 0.85, y + s * 1.25, z + 0.15 * s],
                [x, y + s * 1.4, z],
                [0.3, 0.63, 0.22],
              );
            }
            for (let j = 0; j < 6; j++) {
              const t = (j * 6.283) / 6;
              ellipsoid(
                x + Math.cos(t) * s * 0.55,
                h,
                z + Math.sin(t) * s * 0.55,
                s * 0.48,
                s * 0.17,
                s * 0.48,
                col,
                5,
              );
            }
            ellipsoid(x, h + 0.12 * s, z, s * 0.32, s * 0.22, s * 0.32, [0.96, 0.65, 0.13], 6);
          };
          for (let i = 0; i < 220; i++) { yield; 
            const z = rand() * 230,
              side = rand() < 0.5 ? -1 : 1,
              offset = 3.8 + rand() * 12;
            if (side === 1 && [30, 90, 150].some((t) => Math.abs(z - t) < 7) && offset > 6)
              continue;
            const col = palette[Math.floor(rand() * palette.length)];
            for (let j = 0; j < 5; j++) {
              const t = z + (rand() - 0.5) * 2,
                x = road(t) + side * (offset + rand() * 1.4);
              bloom(x, t, 0.13 + rand() * 0.3, col);
            }
          }
          for (let i = 0; i < 42; i++) { yield; 
            const z = 6 + i * 5.2,
              side = i % 2 ? 1 : -1;
            bloom(road(z) + side * 4.5, z, 0.65 + rand() * 0.65, palette[i % 5]);
          }
          for (const z of [30, 90, 150]) { yield; 
            const x = road(z) + 10,
              y = height(x, z) + 0.15;
            ellipsoid(x, y, z, 5, 0.14, 6, [0.22, 0.67, 0.74], 16);
            for (let j = 0; j < 12; j++) {
              const t = (j * 6.283) / 12;
              ellipsoid(
                x + Math.cos(t) * 5,
                y,
                z + Math.sin(t) * 6,
                0.8,
                0.4,
                0.8,
                [0.67, 0.66, 0.55],
                7,
              );
            }
            for (let j = 0; j < 5; j++) {
              const t = j * 1.3;
              ellipsoid(
                x + Math.cos(t) * 2,
                y + 0.18,
                z + Math.sin(t) * 2,
                0.55,
                0.07,
                0.42,
                [0.28, 0.6, 0.24],
                7,
              );
            }
          }
          for (let i = 0; i < 55; i++) { yield; 
            const z = rand() * 230,
              x = road(z) - (14 + rand() * 15),
              y = height(x, z),
              s = 0.7 + rand();
            branchMesh([x, y, z], [x, y + 3 * s, z], 0.17 * s, 0.07 * s, [0.48, 0.31, 0.19]);
            for (let j = 0; j < 4; j++)
              ellipsoid(
                x + (rand() - 0.5) * s,
                y + 3 * s + rand() * s,
                z + (rand() - 0.5) * s,
                s,
                s * 0.8,
                s,
                [0.7 + rand() * 0.2, 0.38 + rand() * 0.2, 0.57],
                7,
              );
          }
        } else if (desert || snow) {
          for (let z = -20; z < 239; z++) { yield; 
            strip(z, -3.5, 3.5, desert ? [0.7, 0.46, 0.23] : [0.83, 0.9, 0.95]);
            strip(
              z,
              -2.9,
              2.9,
              desert ? [0.94 - rand() * 0.04, 0.73, 0.43] : [0.38, 0.46, 0.53],
              0.09,
            );
            if (snow) {
              for (const side of [-1, 1])
                strip(z, side * 2.75 - 0.07, side * 2.75 + 0.07, [0.91, 0.95, 0.97], 0.12);
              if (z % 8 < 3) strip(z, -0.06, 0.06, [0.97, 0.88, 0.53], 0.12);
            }
          }
          if (desert) {
            for (let i = 0; i < 95; i++) { yield; 
              const z = rand() * 235,
                x = road(z) + (rand() < 0.5 ? -1 : 1) * (7 + rand() * 30),
                y = height(x, z),
                s = 1 + rand() * 3;
              for (let j = 0; j < 3; j++)
                branchMesh(
                  [x, y + j * s * 0.75, z],
                  [x + 0.2 * s, y + (j + 1) * s * 0.75, z],
                  s * (1 - j * 0.19),
                  s * (0.88 - j * 0.19),
                  [0.63 + j * 0.055, 0.36 + j * 0.045, 0.19 + j * 0.03],
                );
            }
            for (const z of [24, 82, 145]) { yield; 
              const x = road(z),
                y = height(x, z);
              for (let j = 0; j < 12; j++) {
                const a = (j * Math.PI) / 12,
                  b = ((j + 1) * Math.PI) / 12;
                branchMesh(
                  [x + 5.8 * Math.cos(a), y + 6.5 * Math.sin(a), z],
                  [x + 5.8 * Math.cos(b), y + 6.5 * Math.sin(b), z],
                  1.15,
                  1.15,
                  [0.72, 0.43, 0.23],
                );
              }
            }
            for (let i = 0; i < 90; i++) { yield; 
              const z = rand() * 230,
                x = road(z) + (rand() < 0.5 ? -1 : 1) * (4.6 + rand() * 10),
                y = height(x, z),
                s = 0.5 + rand();
              branchMesh([x, y, z], [x, y + 2 * s, z], 0.16 * s, 0.13 * s, [0.25, 0.48, 0.24]);
              for (const side of [-1, 1]) {
                branchMesh(
                  [x, y + 0.8 * s, z],
                  [x + side * 0.55 * s, y + 1.15 * s, z],
                  0.1 * s,
                  0.09 * s,
                  [0.28, 0.52, 0.25],
                );
                branchMesh(
                  [x + side * 0.55 * s, y + 1.15 * s, z],
                  [x + side * 0.55 * s, y + 1.65 * s, z],
                  0.09 * s,
                  0.07 * s,
                  [0.28, 0.52, 0.25],
                );
              }
            }
          } else {
            for (let i = 0; i < 100; i++) { yield; 
              const z = rand() * 240,
                x = road(z) + (rand() < 0.5 ? -1 : 1) * (15 + rand() * 48),
                y = height(x, z),
                s = 4 + rand() * 10;
              branchMesh([x, y - 2, z], [x, y + s, z], s * 0.8, s * 0.28, [0.49, 0.59, 0.68]);
              branchMesh(
                [x, y + s, z],
                [x + 0.5, y + s * 1.65, z],
                s * 0.28,
                0.02,
                [0.94, 0.97, 1],
              );
            }
            for (let i = 0; i < 150; i++) { yield; 
              const z = rand() * 235,
                x = road(z) + (rand() < 0.5 ? -1 : 1) * (5 + rand() * 15),
                y = height(x, z),
                s = 0.65 + rand() * 1.2;
              branchMesh([x, y, z], [x, y + 5 * s, z], 0.16 * s, 0.06 * s, [0.35, 0.27, 0.19]);
              for (let j = 0; j < 4; j++) {
                const h = y + (1 + j * 0.95) * s,
                  r = (1.5 - j * 0.25) * s;
                branchMesh([x, h, z], [x, h + 2 * s, z], r, 0.02, [0.18, 0.36, 0.34]);
                branchMesh(
                  [x, h + 0.45 * s, z],
                  [x, h + 2.1 * s, z],
                  r * 0.78,
                  0.02,
                  [0.91, 0.96, 0.98],
                );
              }
            }
            for (let z = 0; z < 220; z += 3) { yield; 
              const side = 1,
                x = road(z) + side * 3.3,
                y = height(road(z), z);
              branchMesh([x, y, z], [x, y + 0.65, z], 0.07, 0.07, [0.45, 0.53, 0.59]);
              branchMesh(
                [x, y + 0.55, z],
                [road(z + 3) + side * 3.3, height(road(z + 3), z + 3) + 0.55, z + 3],
                0.06,
                0.06,
                [0.65, 0.72, 0.77],
              );
            }
          }
        } else if (island) {
          for (let z = -20; z < 239; z++) { yield; 
            const bridge = (z >= 32 && z < 48) || (z >= 105 && z < 122);
            strip(z, -3.1, 3.1, bridge ? [0.55, 0.34, 0.17] : [0.91, 0.78, 0.51], 0.06);
            strip(z, -2.65, 2.65, bridge ? [0.72, 0.49, 0.27] : [0.48, 0.51, 0.49], 0.1);
            if (bridge) {
              strip(z, -2.65, 2.65, [0.42, 0.27, 0.14], 0.115);
              strip(z, -2.65, 2.65, [0.72, 0.49, 0.27], 0.13);
              for (const side of [-1, 1]) {
                const x = road(z) + side * 2.9,
                  y = height(road(z), z);
                branchMesh([x, y, z], [x, y + 0.8, z], 0.07, 0.07, [0.42, 0.27, 0.14]);
                branchMesh(
                  [x, y + 0.7, z],
                  [road(z + 1) + side * 2.9, height(road(z + 1), z + 1) + 0.7, z + 1],
                  0.06,
                  0.06,
                  [0.54, 0.35, 0.19],
                );
              }
            } else if (z % 8 < 3) strip(z, -0.06, 0.06, [0.97, 0.91, 0.68], 0.12);
          }
          for (let z = -20; z < 240; z += 2) { yield; 
            const a = road(z) + 7,
              b = road(z + 2) + 7;
            quad(
              [a, -0.25, z],
              [b, -0.25, z + 2],
              [100, -0.25, z + 2],
              [100, -0.25, z],
              [0.12, 0.65 + rand() * 0.05, 0.7],
            );
            quad(
              [a, -0.23, z],
              [b, -0.23, z + 2],
              [b + 1, -0.23, z + 2],
              [a + 1, -0.23, z],
              [0.67, 0.91, 0.86],
            );
          }
          for (let i = 0; i < 125; i++) { yield; 
            const z = rand() * 235,
              x = road(z) - (5 + rand() * 22),
              y = height(x, z),
              s = 0.75 + rand() * 0.85,
              lean = (rand() - 0.5) * 2 * s;
            const top: V = [x + lean, y + 5.7 * s, z];
            branchMesh(
              [x, y, z],
              [x + lean * 0.35, y + 2.8 * s, z],
              0.23 * s,
              0.16 * s,
              [0.48, 0.32, 0.17],
            );
            branchMesh(
              [x + lean * 0.35, y + 2.8 * s, z],
              top,
              0.16 * s,
              0.11 * s,
              [0.56, 0.39, 0.21],
            );
            for (let j = 0; j < 8; j++) {
              const t = (j * 6.283) / 8,
                dx = Math.cos(t),
                dz = Math.sin(t);
              const mid: V = [top[0] + dx * 1.4 * s, top[1] + 0.65 * s, z + dz * 1.4 * s],
                end: V = [top[0] + dx * 3 * s, top[1] - 0.65 * s, z + dz * 3 * s];
              const col: V = [0.13, 0.45 + rand() * 0.15, 0.22];
              quad(
                top,
                [mid[0] - dz * 0.45 * s, mid[1], mid[2] + dx * 0.45 * s],
                end,
                [mid[0] + dz * 0.45 * s, mid[1], mid[2] - dx * 0.45 * s],
                col,
              );
            }
          }
          for (let i = 0; i < 80; i++) { yield; 
            const z = rand() * 230,
              x = road(z) - 4 - rand() * 12,
              y = height(x, z),
              s = 0.2 + rand() * 0.6;
            ellipsoid(x, y + s * 0.4, z, s, s * 0.55, s * 0.8, [0.36, 0.46, 0.29], 7);
          }
          for (let i = 0; i < 8; i++) { yield; 
            const z = 40 + i * 27,
              x = road(z) + 35 + rand() * 25;
            ellipsoid(x, -1, z, 8 + rand() * 5, 3 + rand() * 2, 9, [0.77, 0.67, 0.42], 10);
            ellipsoid(x, 1, z, 6, 2, 7, [0.36, 0.61, 0.3], 10);
          }
        } else if (forest) {
          const creek = (z: number) =>
            Math.abs(z - 23) < 3 || Math.abs(z - 85) < 3 || Math.abs(z - 145) < 3;
          for (let z = -20; z < 239; z++) { yield; 
            if (creek(z)) {
              strip(z, -2.5, 2.5, [0.49, 0.3, 0.15], 0.18);
              strip(z, -2.45, 2.45, [0.65, 0.43, 0.24], 0.2);
              strip(z, -2.5, -2.32, [0.32, 0.2, 0.1], 0.24);
              strip(z, 2.32, 2.5, [0.32, 0.2, 0.1], 0.24);
            } else {
              strip(z, -2.6, 2.6, [0.43, 0.32, 0.19]);
              strip(z, -2.15, 2.15, [0.62 + rand() * 0.05, 0.46, 0.29], 0.08);
            }
          }
          for (const z of [23, 85, 145]) { yield; 
            for (let x = -28; x < 28; x += 2) {
              const y = height(road(z), z) - 0.04;
              quad(
                [x, y, z - 3],
                [x, y, z + 3],
                [x + 2, y, z + 3],
                [x + 2, y, z - 3],
                [0.22, 0.57, 0.59],
              );
            }
            for (let j = -3; j <= 3; j++) {
              const t = z + j;
              for (const side of [-1, 1]) {
                const x = road(t) + side * 2.5,
                  y = height(road(t), t);
                branchMesh([x, y, z + j], [x, y + 0.85, z + j], 0.08, 0.08, [0.38, 0.24, 0.12]);
                if (j < 3)
                  branchMesh(
                    [x, y + 0.75, t],
                    [road(t + 1) + side * 2.5, height(road(t + 1), t + 1) + 0.75, t + 1],
                    0.065,
                    0.065,
                    [0.49, 0.31, 0.16],
                  );
              }
            }
          }
          for (let i = 0; i < 420; i++) { yield; 
            const z = rand() * 235;
            if (creek(z)) continue;
            const x = road(z) + (rand() < 0.5 ? -1 : 1) * (4.1 + rand() * 30),
              y = height(x, z),
              s = 0.75 + rand() * 1.2;
            branchMesh([x, y, z], [x, y + 8 * s, z], 0.24 * s, 0.07 * s, [0.32, 0.22, 0.13]);
            for (let j = 0; j < 5; j++) {
              const h = y + (2.6 + j * 1.05) * s,
                r = (2.1 - j * 0.3) * s;
              branchMesh([x, h, z], [x, h + 2.5 * s, z], r, 0.02, [
                0.12 + j * 0.015,
                0.32 + rand() * 0.12,
                0.15,
              ]);
            }
          }
          for (let i = 0; i < 230; i++) { yield; 
            const z = rand() * 230;
            if (creek(z)) continue;
            const x = road(z) + (rand() < 0.5 ? -1 : 1) * (3 + rand() * 8),
              y = height(x, z),
              s = 0.15 + rand() * 0.5;
            if (i % 4 === 0)
              ellipsoid(x, y + s * 0.25, z, s, s * 0.5, s * 0.8, [0.36, 0.4, 0.32], 7);
            else
              for (let j = 0; j < 7; j++) {
                const t = (j * 6.283) / 7;
                tri(
                  [x, y, z],
                  [x + Math.cos(t) * s, y + s * 0.8, z + Math.sin(t) * s],
                  [x + Math.cos(t + 0.3) * s, y + s * 0.35, z + Math.sin(t + 0.3) * s],
                  [0.28, 0.52, 0.18],
                );
              }
          }
        } else {
          for (let i = 0; i < 185; i++) { yield; 
            const z = rand() * 235,
              x = road(z) + (rand() < 0.5 ? -1 : 1) * (8 + rand() * 48),
              y = height(x, z),
              s = 0.75 + rand() * 1.55;
            const top: V = [x + 0.18 * s, y + 2.7 * s, z];
            branchMesh([x, y - 0.1, z], top, 0.22 * s, 0.065 * s, [0.38, 0.25, 0.14]);
            const green: V = [0.17 + rand() * 0.08, 0.4 + rand() * 0.14, 0.13 + rand() * 0.07];
            for (let j = 0; j < 5; j++) {
              const t = j * 2.4 + rand() * 0.6,
                reach = (0.65 + rand() * 0.65) * s;
              const end: V = [
                x + Math.cos(t) * reach,
                y + (2.1 + rand() * 1.15) * s,
                z + Math.sin(t) * reach,
              ];
              branchMesh(
                [x, y + (1.1 + j * 0.17) * s, z],
                end,
                0.09 * s,
                0.025 * s,
                [0.39, 0.27, 0.15],
              );
              for (let k = 0; k < 3; k++) {
                const m = 0.65 + rand() * 0.35,
                  shade = 0.85 + rand() * 0.3;
                ellipsoid(
                  end[0] + (rand() - 0.5) * s,
                  end[1] + rand() * 0.6 * s,
                  end[2] + (rand() - 0.5) * s,
                  m * s,
                  (0.65 + rand() * 0.35) * s,
                  m * s,
                  [green[0] * shade, green[1] * shade, green[2] * shade],
                  7,
                );
              }
            }
          }
          for (let i = 0; i < 105; i++) { yield; 
            const z = rand() * 220,
              x = road(z) + (rand() < 0.5 ? -1 : 1) * (6 + rand() * 18),
              y = height(x, z);
            const s = 0.25 + rand() * 0.45;
            ellipsoid(x, y + s * 0.5, z, s * 1.4, s, s, [0.25, 0.48 + rand() * 0.12, 0.18], 7);
          }
          for (let i = 0; i < 220; i++) { yield; 
            const z0 = rand() * 225,
              side = rand() < 0.5 ? -1 : 1,
              offset = 5.4 + rand() * 12;
            const flower = i % 4 === 0;
            const palette: V[] = [
              [0.96, 0.78, 0.22],
              [0.94, 0.88, 0.76],
              [0.72, 0.43, 0.73],
              [0.94, 0.47, 0.49],
            ];
            const petal = palette[i % 4];
            for (let j = 0; j < 18; j++) {
              const z = z0 + (rand() - 0.5) * 3,
                x = road(z) + side * (offset + rand() * 1.7),
                y = height(x, z),
                s = 0.09 + rand() * 0.23;
              const lean = (rand() - 0.5) * s;
              const shade = 0.8 + rand() * 0.35;
              tri(
                [x - s * 0.23, y, z],
                [x + lean, y + s * 2.5, z + 0.06],
                [x + s * 0.23, y, z],
                [0.23 * shade, 0.49 * shade, 0.15 * shade],
              );
              tri(
                [x, y, z - s * 0.23],
                [x + lean, y + s * 2.5, z + 0.06],
                [x, y, z + s * 0.23],
                [0.32 * shade, 0.59 * shade, 0.19 * shade],
              );
              if (flower && j % 3 === 0) {
                const h = s * 2.5;
                for (let k = 0; k < 5; k++) {
                  const t = (k * 6.283) / 5;
                  ellipsoid(
                    x + lean + Math.cos(t) * s * 0.28,
                    y + h,
                    z + 0.06 + Math.sin(t) * s * 0.28,
                    s * 0.23,
                    s * 0.1,
                    s * 0.23,
                    petal,
                    5,
                  );
                }
                ellipsoid(
                  x + lean,
                  y + h + 0.02,
                  z + 0.06,
                  s * 0.16,
                  s * 0.12,
                  s * 0.16,
                  [0.94, 0.68, 0.13],
                  5,
                );
              }
            }
          }
          // Keep the distant hills outside the road corridor, including bends.
          for (let i = 0; i < 14; i++) { yield; 
            const z = -15 + i * 18 + rand() * 8,
              side = i % 2 === 0 ? -1 : 1,
              x = road(z) + side * (60 + rand() * 18);
            const peak = 15 + rand() * 20;
            if (world === 'valley') {
              // Uneven ridgelines vary with each section of the route.
              const phase = rand() * Math.PI * 2;
              const rings: V[][] = [];
              for (let r = 0; r <= 3; r++) {
                const ring: V[] = [];
                for (let k = 0; k < 9; k++) {
                  const a = k * Math.PI * 2 / 9;
                  const scale = (1 - r / 3) * (0.85 + 0.15 * Math.sin(a * 3 + phase));
                  ring.push([
                    x + Math.cos(a) * 25 * scale + r * Math.sin(phase) * 1.3,
                    2 + peak * (r / 3) * (0.88 + 0.12 * Math.cos(a * 2 + phase)),
                    z + Math.sin(a) * 24 * scale,
                  ]);
                }
                rings.push(ring);
              }
              for (let r = 0; r < 3; r++)
                for (let k = 0; k < 9; k++) {
                  const next = (k + 1) % 9;
                  quad(rings[r][k], rings[r][next], rings[r+1][next], rings[r+1][k],
                    [0.32 + r * 0.025, 0.51 + r * 0.025, 0.39 + r * 0.025]);
                }
            } else ellipsoid(x, 4, z, 25, peak, 24, [0.35, 0.54, 0.48]);
          }
          for (let i = 0; i < 13; i++) { yield; 
            const x = -100 + rand() * 200,
              z = 45 + rand() * 170,
              y = 26 + rand() * 15;
            for (let j = 0; j < 4; j++)
              ellipsoid(x + j * 3, y + rand() * 2, z, 5, 2.1, 3, [1, 1, 0.98]);
          }
        }
        // Structural meshes follow the exact deck used by the road and camera.
        const timber: V = [0.57, 0.35, 0.2],
          stone: V = [0.65, 0.6, 0.51],
          metal: V = [0.7, 0.81, 0.87];
        const material: V =
          forest || nile || island || dino
            ? timber
            : future || space || ocean
              ? metal
              : candy
                ? [0.96, 0.42, 0.67]
                : magic
                  ? [0.63, 0.4, 0.84]
                  : stone;
        const edge = route.width;
        const point = (z: number, x: number, y: number): V => [road(z) + x, deck(z) + y, z];
        for (const center of bridgeCenters) { yield; 
          const from = center - route.span,
            to = center + route.span;
          for (let z = from; z < to; z++) {
            for (const side of [-1, 1]) {
              const x = side * edge;
              quad(
                point(z, x, -0.45),
                point(z + 1, x, -0.45),
                point(z + 1, x, 0.04),
                point(z, x, 0.04),
                material,
              );
              branchMesh(point(z, x, 1.05), point(z + 1, x, 1.05), 0.075, 0.075, material);
              if ((z - from) % 2 === 0)
                branchMesh(point(z, x, 0.08), point(z, x, 1.05), 0.09, 0.07, material);
            }
            if ((z - from) % 5 === 0 && !sky && !space) {
              for (const side of [-1, 1]) {
                const x = road(z) + side * (edge - 0.5);
                branchMesh(
                  [x, height(x, z) - 0.3, z],
                  point(z, side * (edge - 0.5), -0.12),
                  0.36,
                  0.28,
                  material,
                );
              }
            }
            if (forest || island || nile || dino)
              strip(z, -edge + 0.2, edge - 0.2, [0.67, 0.47, 0.29], 0.19);
            if (candy) {
              for (let j = 0; j < 6; j++)
                strip(
                  z,
                  -edge + (j * edge) / 3,
                  -edge + ((j + 1) * edge) / 3,
                  [
                    [1, 0.35, 0.53],
                    [1, 0.65, 0.25],
                    [1, 0.86, 0.3],
                    [0.35, 0.81, 0.49],
                    [0.34, 0.7, 0.98],
                    [0.7, 0.45, 0.92],
                  ][j] as V,
                  0.19,
                );
            }
          }
        }
        for (const center of tunnelCenters) { yield; 
          const radius = edge + 0.55,
            roof = 5.5,
            from = center - route.span,
            to = center + route.span;
          const shell: V = ocean
            ? [0.33, 0.72, 0.83]
            : space
              ? [0.43, 0.51, 0.7]
              : candy
                ? [0.63, 0.34, 0.22]
                : magic
                  ? [0.48, 0.31, 0.65]
                  : snow
                    ? [0.72, 0.82, 0.89]
                    : material;
          const arch = (z: number, a: number): V =>
            point(z, Math.cos(a) * radius, 0.15 + Math.sin(a) * roof);
          for (let z = from; z < to; z++) {
            for (let j = 0; j < 16; j++) {
              const a = (j * Math.PI) / 16,
                b = ((j + 1) * Math.PI) / 16;
              if (!ocean && !(future && j % 4 === 1))
                quad(arch(z, a), arch(z + 1, a), arch(z + 1, b), arch(z, b), shell);
              if ((z - from) % 3 === 0) branchMesh(arch(z, a), arch(z, b), 0.13, 0.13, metal);
            }
            if ((z - from) % 4 === 0)
              for (const side of [-1, 1])
                ellipsoid(
                  road(z) + side * (radius * 0.78),
                  deck(z) + 3.3,
                  z,
                  0.18,
                  0.16,
                  0.42,
                  [1, 0.93, 0.65],
                  6,
                );
          }
        }
        for (let z = 0; z < length; z += 20) { yield; 
          for (const side of [-1, 1]) {
            const x = road(z) + side * (route.width + 0.8),
              y = height(x, z);
            branchMesh([x, y, z], [x, y + 5, z], 0.085, 0.065, [0.55, 0.59, 0.64]);
            branchMesh([x, y + 5, z], [x - side * 0.8, y + 5, z], 0.065, 0.05, [0.55, 0.59, 0.64]);
            ellipsoid(x - side * 0.8, y + 4.95, z, 0.32, 0.13, 0.22, [1, 1, 0.83], 8);
          }
        }
        for (let z = 0; z < length; z++) { yield; 
          const absolute = offset + z;
          if (absolute % lapLength === 4 || absolute % lapLength === 5) {
            for (let j = 0; j < 12; j++)
              strip(
                z,
                -route.width + (j * route.width) / 6,
                -route.width + ((j + 1) * route.width) / 6,
                (j + absolute) % 2 ? [1, 1, 1] : [0.025, 0.025, 0.035],
                0.32,
              );
          }
        }
        for (let z = 0; z < length; z++) { yield; 
          if ((offset + z) % lapLength !== 4) continue;
          for (const side of [-1, 1]) {
            const x = road(z) + side * (route.width + 0.35),
              y = deck(z);
            branchMesh([x, y, z], [x, y + 2.6, z], 0.09, 0.09, [0.94, 0.94, 0.94]);
            for (let j = 0; j < 4; j++)
              for (let k = 0; k < 3; k++)
                quad(
                  [x, y + 1.7 + j * 0.22, z + k * 0.25],
                  [x, y + 1.7 + (j + 1) * 0.22, z + k * 0.25],
                  [x, y + 1.7 + (j + 1) * 0.22, z + (k + 1) * 0.25],
                  [x, y + 1.7 + j * 0.22, z + (k + 1) * 0.25],
                  (j + k) % 2 ? [1, 1, 1] : [0.03, 0.03, 0.04],
                );
          }
        }
        const batches: { buffer: WebGLBuffer; count: number }[] = [];
        // Keep each upload small and aligned to complete triangles.
        const batchSize = 9 * 3 * 8192;
        let complete = false;
        try {
        for (let start = 0; start < data.length; start += batchSize) {
          const end = Math.min(data.length, start + batchSize);
          const buffer = gl.createBuffer()!;
          const vertices = new Float32Array(end - start);
          for (let i = start; i < end; i++) vertices[i - start] = data[i];
          gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
          gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
          batches.push({ buffer, count: vertices.length / 9 });
          yield;
        }
        chunks.set(index, batches);
        complete = true;
        data.length = 0;
        } finally {
          if (!complete) for (const batch of batches) gl.deleteBuffer(batch.buffer);
        }
      };
      const view = gl.getUniformLocation(program, 'view'),
        eye = gl.getUniformLocation(program, 'eye'),
        aspect = gl.getUniformLocation(program, 'aspect');
      if (carPreviewColor) {
        canvas.width = 480;
        canvas.height = 250;
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0.70, 0.83, 0.88, 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.DEPTH_TEST);
        gl.useProgram(program);
        const eyePosition: V = [2.7, 1.95, 3.2];
        const target: V = [0, 0.65, 0];
        const back = unit(sub(eyePosition, target));
        const right = unit(cross([0, 1, 0], back));
        const up = cross(back, right);
        gl.uniformMatrix4fv(view, false, new Float32Array([
          right[0], up[0], back[0], 0,
          right[1], up[1], back[1], 0,
          right[2], up[2], back[2], 0,
          -dot(right, eyePosition), -dot(up, eyePosition), -dot(back, eyePosition), 1,
        ]));
        gl.uniform3fv(eye, eyePosition);
        gl.uniform1f(aspect, canvas.width / canvas.height);
        gl.uniform1f(gl.getUniformLocation(program, 'zoom'), 2.65);
        gl.uniform3fv(gl.getUniformLocation(program, 'sunDir'), unit([0.65, 1, 0.45]));
        gl.uniform1f(gl.getUniformLocation(program, 'daylight'), 1);
        gl.uniform1f(gl.getUniformLocation(program, 'weather'), 0);
        gl.uniform1f(gl.getUniformLocation(program, 'clock'), 0);
        gl.uniform3fv(gl.getUniformLocation(program, 'horizon'), [0.70, 0.83, 0.88]);
        const shadow: number[] = [];
        const shadowPoint = (angle: number): V => [
          1.13 * Math.cos(angle), -0.025, 1.88 * Math.sin(angle),
        ];
        for (let i = 0; i < 40; i++) {
          face(shadow, [0, -0.025, 0], shadowPoint((i + 1) * Math.PI / 20),
            shadowPoint(i * Math.PI / 20), [0.58, 0.71, 0.76]);
        }
        const mesh = new Float32Array([...shadow, ...carData, ...wheelData.flatMap((wheel, i) => {
          const positioned = wheel.slice();
          for (let j = 0; j < positioned.length; j += 9) {
            positioned[j] += (i % 2 ? 1 : -1) * 0.85;
            positioned[j + 1] += 0.37;
            positioned[j + 2] += i < 2 ? -1.08 : 1.08;
          }
          return positioned;
        })]);
        gl.bindBuffer(gl.ARRAY_BUFFER, carBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW);
        for (const [i, name] of ['p', 'n', 'c'].entries()) {
          const loc = gl.getAttribLocation(program, name);
          gl.enableVertexAttribArray(loc);
          gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 36, i * 12);
        }
        gl.drawArrays(gl.TRIANGLES, 0, mesh.length / 9);
        dispose = () => {
          gl.deleteBuffer(carBuffer);
          gl.deleteBuffer(valleyBuffer);
          gl.deleteBuffer(skyBuffer);
          gl.deleteProgram(skyProgram);
          gl.deleteShader(skyVS);
          gl.deleteShader(skyFS);
          gl.deleteProgram(program);
          gl.deleteShader(vs);
          gl.deleteShader(fs);
        };
        return;
      }
      const finishChunk = (job: Generator<void, void, unknown>) => {
        while (!job.next().done) { /* initial or emergency load */ }
      };
      finishChunk(buildChunk(0));
      let pendingChunk: { index: number; job: Generator<void, void, unknown> } | null = null;
      gl.enable(gl.DEPTH_TEST);
      gl.clearColor(
        space ? 0.07 : ocean ? 0.12 : forest ? 0.62 : 0.47,
        space ? 0.1 : ocean ? 0.48 : forest ? 0.78 : 0.75,
        space ? 0.23 : ocean ? 0.72 : forest ? 0.72 : 0.91,
        1,
      );
      let frame = 0,
        start = 0,
        last = 0,
        distance = 0,
        velocity = 0,
        elapsed = 0,
        peak = 0,
        lastHud = -1,
        ready = preview ? 0 : 3;
      const challenges = world === 'valley' && !preview
        ? createValleyChallenges(lapLength, RUSH_CONFIG.laps)
        : null;
      let valleyMesh: number[] = [];
      let valleyMeshAt = -Infinity;
      // Advance the race simulation before rendering each frame.
      function updateRace(now: number, dt: number) {
        if (ready > 0 && !paused.current) {
          ready = Math.max(0, ready - dt);
          if (ready === 0) started.current = true;
        }

        const raceDistance = lapLength * RUSH_CONFIG.laps;
        const active =
          started.current &&
          !paused.current &&
          !challenges?.failure &&
          elapsed < durationSeconds &&
          distance < raceDistance;
        const step = active ? Math.min(dt, durationSeconds - elapsed) : 0;
        elapsed += step;

        if (active) {
          if (brake.current) {
            velocity = Math.max(0, velocity - step * 9);
          } else if (throttle.current) {
            velocity = Math.min(RUSH_CONFIG.maxSpeed, velocity + step * RUSH_CONFIG.acceleration);
          } else {
            velocity = Math.max(0, velocity - step * RUSH_CONFIG.deceleration);
          }
          distance += velocity * step;
          peak = Math.max(peak, velocity);
          if (challenges) {
            advanceValleyChallenges(challenges, distance, velocity, elapsed, step);
            if (challenges.failure) lastHud = -1;
          }
        }

        const done = elapsed >= durationSeconds || distance >= raceDistance || Boolean(challenges?.failure);
        if (done) {
          velocity = 0;
          throttle.current = false;
        }

        if (!preview && (now - lastHud > 100 || lastHud < 0)) {
          lastHud = now;
          setCountdown(ready > 0 ? Math.ceil(ready) : null);
          speedAudio.current = velocity;
          if (challenges) setChallengeHud(valleyNotice(challenges, distance, elapsed));
          setHud({
            time: Math.max(0, durationSeconds - elapsed),
            distance,
            speed: velocity,
            peak,
            done,
          });
        }
      }

      const draw = (now: number) => {
        if (!start) {
          start = now;
          last = now;
        }
        const dt = Math.min(0.1, (now - last) / 1000);
        last = now;
        updateRace(now, dt);

        // Camera and visible terrain chunks.
        const z = preview
          ? Math.max(4, ((world === 'valley' ? VALLEY_BRIDGES[0] : route.bridges[0]) ?? route.tunnels[0] ?? 25) - route.span - 8)
          : 4 + distance;
        if (!preview) {
          const index = Math.floor(z / length);
          // Generate the next section in small slices so input and rendering stay responsive.
          if (!chunks.has(index)) {
            if (pendingChunk?.index === index) finishChunk(pendingChunk.job);
            else finishChunk(buildChunk(index));
            pendingChunk = null;
          }
          if (!chunks.has(index + 1) && !pendingChunk)
            pendingChunk = { index: index + 1, job: buildChunk(index + 1) };
          if (pendingChunk) {
            const deadline = performance.now() + 3;
            do {
              if (pendingChunk.job.next().done) {
                pendingChunk = null;
                break;
              }
            } while (performance.now() < deadline);
          }
          for (const [k, v] of chunks)
            if (k < index - 1) {
              for (const batch of v) gl.deleteBuffer(batch.buffer);
              chunks.delete(k);
            }
        }
        const cz = z + (preview ? 0 : 5.8);
        const heading = unit([road(cz + 0.5) - road(cz - 0.5), 0, 1]);
        const e: V = preview
          ? [road(z), deck(z) + (city || nile ? 2.65 : 3.3), z]
          : [road(cz) - heading[0] * 5.8, deck(cz) + 4.2, cz - heading[2] * 5.8];
        const target: V = preview
          ? [road(z + 15), deck(z + 15) + 1, z + 15]
          : [road(cz) + heading[0] * 9.2, deck(cz + 9.2) + 0.55, cz + heading[2] * 9.2];
        const back = unit(sub(e, target)),
          right = unit(cross([0, 1, 0], back)),
          up = cross(back, right);
        const dpr = Math.min(devicePixelRatio, 1.5),
          w = preview ? 480 : Math.max(1, Math.round(canvas.clientWidth * dpr)),
          h = preview ? 260 : Math.max(1, Math.round(canvas.clientHeight * dpr));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        gl.viewport(0, 0, w, h);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        const seconds = preview ? 0 : (now - start) / 1000,
          weather =
            preview || space || ocean || desert
              ? 0
              : Math.max(0, Math.sin((seconds - 25) / 17)) * 0.8,
          phase = (seconds / 180) * 6.2831853 + 1.0;
        const sun: V = unit([Math.cos(phase) * 0.8, Math.sin(phase), 0.42]);
        const day = space ? 0.18 : ocean ? 0.65 : Math.max(0, Math.min(1, (sun[1] + 0.12) / 0.4));
        const twilight = Math.max(0, 1 - Math.abs(sun[1]) / 0.3);
        const horizon: V = ocean
          ? [0.13, 0.48, 0.62]
          : space
            ? [0.045, 0.055, 0.15]
            : [
                0.13 + 0.575 * day + 0.22 * twilight,
                0.18 + 0.645 * day + 0.07 * twilight,
                0.32 + 0.57 * day - 0.03 * twilight,
              ];
        gl.disable(gl.DEPTH_TEST);
        gl.depthMask(false);
        gl.useProgram(skyProgram);
        gl.bindBuffer(gl.ARRAY_BUFFER, skyBuffer);
        const pos = gl.getAttribLocation(skyProgram, 'pos');
        gl.enableVertexAttribArray(pos);
        gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
        for (const [name, v] of [
          ['rightDir', right],
          ['upDir', up],
          ['backDir', back],
          ['sunDir', sun],
          ['horizon', horizon],
        ] as [string, V][])
          gl.uniform3fv(gl.getUniformLocation(skyProgram, name), v);
        for (const [name, v] of [
          ['aspect', w / h],
          ['clock', seconds],
          ['daylight', day],
          ['mode', ocean ? 2 : space ? 1 : 0],
          ['weather', weather],
        ] as [string, number][])
          gl.uniform1f(gl.getUniformLocation(skyProgram, name), v);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.disableVertexAttribArray(pos);
        gl.depthMask(true);
        gl.enable(gl.DEPTH_TEST);
        gl.useProgram(program);
        gl.uniform3fv(
          gl.getUniformLocation(program, 'sunDir'),
          sun[1] > 0 ? sun : unit([-sun[0], -sun[1], -sun[2]]),
        );
        gl.uniform1f(gl.getUniformLocation(program, 'daylight'), day);
        gl.uniform1f(gl.getUniformLocation(program, 'weather'), weather);
        gl.uniform1f(gl.getUniformLocation(program, 'clock'), seconds);
        gl.uniform3fv(gl.getUniformLocation(program, 'horizon'), horizon);
        gl.uniformMatrix4fv(
          view,
          false,
          new Float32Array([
            right[0],
            up[0],
            back[0],
            0,
            right[1],
            up[1],
            back[1],
            0,
            right[2],
            up[2],
            back[2],
            0,
            -dot(right, e),
            -dot(up, e),
            -dot(back, e),
            1,
          ]),
        );
        gl.uniform3fv(eye, e);
        gl.uniform1f(aspect, w / h);
        gl.uniform1f(
          gl.getUniformLocation(program, 'zoom'),
          1.65 - (0.16 * velocity) / RUSH_CONFIG.maxSpeed,
        );
        gl.uniform1f(gl.getUniformLocation(program, 'wind'), 1);
        for (const batches of chunks.values()) for (const chunk of batches) {
          gl.bindBuffer(gl.ARRAY_BUFFER, chunk.buffer);
          for (const [i, name] of ['p', 'n', 'c'].entries()) {
            const loc = gl.getAttribLocation(program, name);
            gl.enableVertexAttribArray(loc);
            gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 36, i * 12);
          }
          gl.drawArrays(gl.TRIANGLES, 0, chunk.count);
        }
        gl.uniform1f(gl.getUniformLocation(program, 'wind'), 0);
        const drawTransient = (vertices: number[], buffer = carBuffer, upload = true) => {
          if (!vertices.length) return;
          gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
          if (upload) gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.DYNAMIC_DRAW);
          for (const [i, name] of ['p', 'n', 'c'].entries()) {
            const loc = gl.getAttribLocation(program, name);
            gl.enableVertexAttribArray(loc);
            gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 36, i * 12);
          }
          gl.drawArrays(gl.TRIANGLES, 0, vertices.length / 9);
        };
        if (challenges) {
          // Wildlife animation is sampled at 20 Hz while the camera remains smooth.
          if (elapsed - valleyMeshAt >= 0.05 || valleyMeshAt === -Infinity) {
            valleyMesh = buildValleyScenery(challenges, distance, elapsed, road, deck, height);
            valleyMeshAt = elapsed;
            gl.bindBuffer(gl.ARRAY_BUFFER, valleyBuffer);
            gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(valleyMesh), gl.DYNAMIC_DRAW);
          }
          drawTransient(valleyMesh, valleyBuffer, false);
        }
        if (!preview && weather > .15) {
          drawTransient(weatherMesh(cz, seconds, weather, snow, road, deck));
        }
        if (!preview) {
          const forward = unit([
              road(cz + 0.5) - road(cz - 0.5),
              deck(cz + 0.5) - deck(cz - 0.5),
              1,
            ]),
            side = unit(cross([0, 1, 0], forward)),
            vertical = cross(forward, side),
            base: V = [road(cz), deck(cz) + 0.12, cz];
          let at = 0;
          const emit = (data: number[], wheel = -1) => {
            const vehicleScale = 0.59;
            const angle = distance / (0.37 * vehicleScale),
              cs = Math.cos(angle),
              sn = Math.sin(angle);
            for (let i = 0; i < data.length; i += 9) {
              let [x, y, z, nx, ny, nz] = data.slice(i, i + 6);
              if (wheel >= 0) {
                const yy = y * cs - z * sn,
                  zz = y * sn + z * cs,
                  nn = ny * cs - nz * sn;
                nz = ny * sn + nz * cs;
                ny = nn;
                x += (wheel % 2 ? 1 : -1) * 0.85;
                y = yy + 0.37;
                z = zz + (wheel < 2 ? -1.08 : 1.08);
              }
              for (let k = 0; k < 3; k++)
                carFrame[at++] = base[k] + vehicleScale * (side[k] * x + vertical[k] * y + forward[k] * z);
              for (let k = 0; k < 3; k++)
                carFrame[at++] = side[k] * nx + vertical[k] * ny + forward[k] * nz;
              carFrame[at++] = data[i + 6];
              carFrame[at++] = data[i + 7];
              carFrame[at++] = data[i + 8];
            }
          };
          emit(carData);
          wheelData.forEach((w, i) => emit(w, i));
          gl.bindBuffer(gl.ARRAY_BUFFER, carBuffer);
          gl.bufferData(gl.ARRAY_BUFFER, carFrame, gl.DYNAMIC_DRAW);
          for (const [i, name] of ['p', 'n', 'c'].entries()) {
            const loc = gl.getAttribLocation(program, name);
            gl.enableVertexAttribArray(loc);
            gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 36, i * 12);
          }
          gl.drawArrays(gl.TRIANGLES, 0, carFrame.length / 9);
          frame = requestAnimationFrame(draw);
        }
      };
      dispose = () => {
        cancelAnimationFrame(frame);
        pendingChunk?.job.return();
        pendingChunk = null;
        for (const batches of chunks.values()) for (const chunk of batches) gl.deleteBuffer(chunk.buffer);
        chunks.clear();
        gl.deleteBuffer(carBuffer);
        gl.deleteBuffer(valleyBuffer);
        gl.deleteBuffer(skyBuffer);
        gl.deleteProgram(skyProgram);
        gl.deleteShader(skyVS);
        gl.deleteShader(skyFS);
        gl.deleteProgram(program);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
        if (preview) gl.getExtension('WEBGL_lose_context')?.loseContext();
      };
      if (preview) {
        try {
          draw(performance.now());
          const image = canvas.toDataURL('image/webp', 0.86);
          previewCache.set(world, image);
          if (!cancelled) setSnapshot(image);
        } finally {
          dispose();
          dispose = () => {};
        }
      } else frame = requestAnimationFrame(draw);
    };
    if (preview) {
      previewQueue = previewQueue
        .catch(() => {})
        .then(
          () =>
            new Promise<void>((resolve) => {
              requestAnimationFrame(() => {
                try {
                  render();
                } catch (error) {
                  console.warn('Preview unavailable', world, error);
                } finally {
                  resolve();
                }
              });
            }),
        );
    } else render();
    return () => {
      cancelled = true;
      dispose();
    };
  }, [world, preview, round, durationSeconds, carPreviewColor, lapLength]);
  useEffect(() => {
    if (preview) return;
    const gameUrl = window.location.href;
    const guard = () => {
      if (!window.history.state?.trackRushGuard || window.location.href !== gameUrl) {
        window.history.pushState({ ...window.history.state, trackRushGuard: true }, '', gameUrl);
      }
    };
    const confirm = () => {
      paused.current = true;
      throttle.current = false;
      brake.current = false;
      setPressed(false);
      setBraking(false);
      setPaused(true);
      setConfirmExit(true);
    };
    const onBack = () => {
      // Hash navigation can also emit popstate, including when exiting the game.
      if (window.location.href !== gameUrl) return;
      guard();
      confirm();
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        confirm();
      }
    };
    guard();
    window.addEventListener('popstate', onBack);
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('popstate', onBack);
      window.removeEventListener('keydown', key);
    };
  }, [preview]);
  useEffect(() => {
    try {
      setBest(Number(localStorage.getItem('rush-best-' + world) || 0));
    } catch {}
  }, [world]);
  useEffect(() => {
    if (!hud.done || preview) return;
    try {
      const key = 'rush-best-' + world;
      const value = Math.max(Number(localStorage.getItem(key) || 0), Math.round(hud.distance));
      localStorage.setItem(key, String(value));
      setBest(value);
    } catch {}
  }, [hud.done, hud.distance, world, preview]);
  useEffect(() => {
    if (preview) return;
    const lap = Math.min(RUSH_CONFIG.laps, Math.floor(hud.distance / lapLength));
    if (lap > lastCelebratedLap.current) {
      lastCelebratedLap.current = lap;
      setCelebration({ lap, finished: lap === RUSH_CONFIG.laps });
    }
  }, [hud.distance, preview]);
  useEffect(() => {
    if (!celebration) return;
    const timer = window.setTimeout(() => setCelebration(null), 1600);
    return () => window.clearTimeout(timer);
  }, [celebration]);
  const { unlockAudio, resetAudio } = useTrackAudio({
    preview,
    soundRef,
    speedAudio,
    throttle,
    brake,
    paused,
    countdown,
    hud,
    challenge: challengeHud,
    lapLength,
    valley: world === 'valley',
  });

  if (preview && snapshot)
    return (
      <img
        src={snapshot}
        alt=""
        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
      />
    );
  const glass = {
    background: '#152c3b35',
    backdropFilter: 'blur(5px)',
    border: '1px solid #ffffff66',
    borderRadius: 14,
    color: 'white',
    textShadow: '0 1px 3px #0008',
  };
  const restart = () => {
    resetAudio();
    lastCelebratedLap.current = 0;
    setCelebration(null);
    setChallengeHud(null);
    speedAudio.current = 0;
    setCountdown(null);
    brake.current = false;
    setBraking(false);
    throttle.current = false;
    started.current = false;
    paused.current = false;
    setPressed(false);
    setPaused(false);
    setHud({ time: durationSeconds, distance: 0, speed: 0, peak: 0, done: false });
    setRound((n) => n + 1);
  };
  const clock = Math.ceil(hud.time);
  return (
    <>
      <canvas
        ref={ref}
        aria-label={
          ar
            ? 'بيئة السباق'
            : city
              ? 'Happy City environment'
              : nile
                ? 'Nile Village environment'
                : flowers
                  ? 'Flower Paradise environment'
                  : desert
                    ? 'Golden Desert environment'
                    : snow
                      ? 'Snowy Mountains environment'
                      : island
                        ? 'Tropical Island environment'
                        : forest
                          ? 'Whispering Forest environment'
                          : 'Green Valley environment'
        }
        style={
          preview
            ? { width: '100%', height: '100%', display: 'block' }
            : {
                position: 'fixed',
                inset: 0,
                width: '100%',
                height: '100%',
                zIndex: 1000,
                display: 'block',
                background: '#78bfe8',
              }
        }
        onDoubleClick={preview ? undefined : () => {
          paused.current = true;
          throttle.current = false;
          brake.current = false;
          setPressed(false);
          setBraking(false);
          setPaused(true);
          setConfirmExit(true);
        }}
      />
      {!preview && celebration && !isPaused && (
        <LapCelebration lap={celebration.lap} finished={celebration.finished} ar={ar} />
      )}
      {!preview && !isPaused && !hud.done && challengeHud && (
        <ValleyChallengeBanner notice={challengeHud} ar={ar} />
      )}
      {!preview && (
        <div
          style={{
            position: 'fixed',
            zIndex: 1002,
            top: 'max(12px, env(safe-area-inset-top))',
            left: 12,
            right: 12,
            display: 'grid',
            gridTemplateColumns: '40px repeat(3,minmax(0,1fr)) 40px',
            gridTemplateRows: '40px 3px',
            alignItems: 'stretch',
            gap: 5,
            fontVariantNumeric: 'tabular-nums',
            direction: ar ? 'rtl' : 'ltr',
          }}
        >
          <button
            aria-label={sound ? t('Mute sound') : t('Enable sound')}
            onClick={() => {
              soundRef.current = !soundRef.current;
              setSound(soundRef.current);
              if (soundRef.current) unlockAudio();
            }}
            style={{
              ...glass,
              appearance: 'none',
              WebkitAppearance: 'none',
              padding: 0,
              width: '100%',
              height: '100%',
              minHeight: 0,
              maxHeight: '100%',
              margin: 0,
              boxSizing: 'border-box',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M11 5 6 9H3v6h3l5 4z" />
              {sound ? (
                <>
                  <path d="M15 9a4 4 0 0 1 0 6" />
                  <path d="M18 6a8 8 0 0 1 0 12" />
                </>
              ) : (
                <>
                  <path d="m16 9 6 6" />
                  <path d="m22 9-6 6" />
                </>
              )}
            </svg>
          </button>
          {[
            [
              t('TIME'),
              String(Math.floor(clock / 60)).padStart(2, '0') +
                ':' +
                String(clock % 60).padStart(2, '0'),
            ],
            [t('SPEED'), Math.round(hud.speed * 3.6) + ' ' + km],
            [
              t('LAP'),
              Math.min(RUSH_CONFIG.laps, 1 + Math.floor(hud.distance / lapLength)) +
                '/' +
                RUSH_CONFIG.laps,
            ],
          ].map(([label, value]) => (
            <div
              key={label}
              style={{
                ...glass,
                padding: '0 2px',
                textAlign: 'center',
                minWidth: 0,
                height: '100%',
                minHeight: 0,
                maxHeight: '100%',
                margin: 0,
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 1,
                position: 'relative',
              }}
            >
              <div
                style={{
                  fontSize: 10,
                  lineHeight: '11px',
                  letterSpacing: ar ? 0 : 0.4,
                  whiteSpace: 'nowrap',
                }}
              >
                {label}
              </div>
              <strong
                style={{ fontSize: 14, lineHeight: '16px', whiteSpace: 'nowrap', direction: 'ltr' }}
              >
                {value}
              </strong>
              {label === t('TIME') && (
                <div
                  style={{
                    position: 'absolute',
                    bottom: 3,
                    left: 6,
                    right: 6,
                    height: 2,
                    background: '#ffffff33',
                    borderRadius: 2,
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      height: 2,
                      width: (hud.time / durationSeconds) * 100 + '%',
                      background: 'white',
                    }}
                  />
                </div>
              )}
            </div>
          ))}
          <button
            style={{
              ...glass,
              appearance: 'none',
              WebkitAppearance: 'none',
              padding: 0,
              width: '100%',
              height: '100%',
              minHeight: 0,
              maxHeight: '100%',
              margin: 0,
              boxSizing: 'border-box',
              fontSize: 18,
              lineHeight: 1,
              display: 'grid',
              placeItems: 'center',
            }}
            aria-label={isPaused ? t('Resume') : t('Pause')}
            onClick={() => {
              paused.current = !paused.current;
              brake.current = false;
              setBraking(false);
              throttle.current = false;
              setPressed(false);
              setPaused(paused.current);
              setConfirmExit(false);
            }}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {isPaused ? (
                <path d="m8 5 12 7-12 7z" />
              ) : (
                <>
                  <path d="M9 5v14" />
                  <path d="M15 5v14" />
                </>
              )}
            </svg>
          </button>
          <div
            style={{
              display: 'flex',
              gap: 4,
              gridColumn: '1 / -1',
              width: '100%',
              boxSizing: 'border-box',
              padding: '0 4px',
            }}
          >
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                style={{
                  flex: 1,
                  height: 3,
                  borderRadius: 4,
                  background: '#ffffff40',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width:
                      Math.max(0, Math.min(100, (hud.distance / lapLength - i) * 100)) +
                      '%',
                    background: '#ffffffdd',
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      )}
      {!preview && countdown !== null && !isPaused && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1002,
            display: 'grid',
            placeItems: 'center',
            pointerEvents: 'none',
            color: 'white',
            fontSize: 80,
            fontWeight: 900,
            textShadow: '0 4px 20px #0008',
          }}
        >
          {countdown}
        </div>
      )}
      {!preview && (isPaused || hud.done) && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1003,
            display: 'grid',
            placeItems: 'center',
            background: '#0004',
          }}
        >
          <div style={{ ...glass, padding: 24, textAlign: 'center', minWidth: 220 }}>
            <h2>
              {hud.done
                ? challengeHud?.failure
                  ? (ar ? 'انتهت المحاولة' : 'Attempt ended')
                  : hud.distance >= lapLength * RUSH_CONFIG.laps
                  ? t('🏆 Race complete!')
                  : t('Time is up')
                : confirmExit ? (ar ? 'تخرج من اللعبة؟' : 'Exit the game?') : t('Paused')}
            </h2>
            {hud.done && (
              <p>
                {t('Best distance')}: {best} {meter}
              </p>
            )}
            {hud.done && challengeHud?.failure && (
              <p>{ar ? 'قف قبل خط التوقف وانتظر لحد ما الطريق يفتح.' : 'Stop before the line and wait for the road to clear.'}</p>
            )}
            {hud.done && challengeHud && (
              <p>{ar ? 'نقاط القيادة الآمنة' : 'Safe driving points'}: {challengeHud.points}</p>
            )}
            {hud.done && (
              <p>
                {Math.round(hud.distance)} {meter} · {Math.round(hud.peak * 3.6)} {km} {t('max')} ·{' '}
                {Math.min(RUSH_CONFIG.laps, Math.floor(hud.distance / lapLength))}/
                {RUSH_CONFIG.laps} {t('laps')}
              </p>
            )}
            <button
              style={{ ...glass, padding: 12, margin: 5 }}
              onClick={
                hud.done
                  ? restart
                  : () => {
                      paused.current = false;
                      setPaused(false);
                      setConfirmExit(false);
                    }
              }
            >
              {hud.done ? t('Play again') : confirmExit ? (ar ? 'كمل اللعب' : 'Keep playing') : t('Resume')}
            </button>
            <button style={{ ...glass, padding: 12, margin: 5 }} onClick={onExit}>
              {t('Exit')}
            </button>
          </div>
        </div>
      )}
      {!preview && (
        <button
          disabled={hud.done || isPaused}
          type="button"
          aria-label={t('Brake')}
          aria-pressed={braking}
          onPointerDown={(e) => {
            e.preventDefault();
            unlockAudio();
            e.currentTarget.setPointerCapture(e.pointerId);
            brake.current = true;
            setBraking(true);
          }}
          onPointerUp={() => {
            brake.current = false;
            setBraking(false);
          }}
          onPointerCancel={() => {
            brake.current = false;
            setBraking(false);
          }}
          onLostPointerCapture={() => {
            brake.current = false;
            setBraking(false);
          }}
          onBlur={() => {
            brake.current = false;
            setBraking(false);
          }}
          style={{
            position: 'fixed',
            zIndex: 1001,
            left: 24,
            bottom: 'max(28px, env(safe-area-inset-bottom))',
            width: 48,
            height: 48,
            borderRadius: 16,
            border: '1px solid #ffffff66',
            background: braking
              ? '#ff8a8055'
              : 'linear-gradient(145deg,#ffffff38,#ffffff03,#ffffff20)',
            backdropFilter: 'blur(2px)',
            touchAction: 'none',
            display: 'grid',
            placeContent: 'center',
            gap: 5,
            transform: braking ? 'scale(.94)' : 'none',
          }}
        >
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              style={{ width: 22, height: 3, borderRadius: 5, background: '#ffffff99' }}
            />
          ))}
        </button>
      )}
      {!preview && (
        <button
          disabled={hud.done || isPaused}
          type="button"
          aria-label={t('Accelerator')}
          aria-pressed={pressed}
          onPointerDown={(e) => {
            e.preventDefault();
            unlockAudio();
            e.currentTarget.setPointerCapture(e.pointerId);
            throttle.current = true;
            setPressed(true);
          }}
          onPointerUp={() => {
            throttle.current = false;
            setPressed(false);
          }}
          onPointerCancel={() => {
            throttle.current = false;
            setPressed(false);
          }}
          onLostPointerCapture={() => {
            throttle.current = false;
            setPressed(false);
          }}
          onKeyDown={(e) => {
            if (e.key === ' ' || e.key === 'Enter') {
              e.preventDefault();
              unlockAudio();
              throttle.current = true;
              setPressed(true);
            }
          }}
          onKeyUp={(e) => {
            if (e.key === ' ' || e.key === 'Enter') {
              throttle.current = false;
              setPressed(false);
            }
          }}
          onBlur={() => {
            throttle.current = false;
            setPressed(false);
          }}
          style={{
            position: 'fixed',
            zIndex: 1001,
            right: 24,
            bottom: 'max(28px, env(safe-area-inset-bottom))',
            width: 48,
            height: 72,
            borderRadius: 19,
            border: pressed ? '1.5px solid #b7ffdbcc' : '1px solid #ffffff66',
            background: pressed
              ? 'linear-gradient(145deg,#d5ffeb55 0%,#67e9b51a 48%,#b7ffdb33 100%)'
              : 'linear-gradient(145deg,#ffffff38 0%,#ffffff08 36%,#ffffff03 58%,#ffffff20 100%)',
            backdropFilter: 'blur(2px) saturate(1.25)',
            WebkitBackdropFilter: 'blur(2px) saturate(1.25)',
            color: 'white',
            boxShadow: pressed
              ? '0 0 20px #7affb944,inset 0 1px 8px #ffffff30'
              : '0 3px 12px #0001,inset 0 1px 1px #ffffff99,inset 0 -1px 1px #ffffff22',
            transform: pressed ? 'scale(.94)' : 'none',
            transition: 'transform 120ms, background 120ms, box-shadow 120ms',
            touchAction: 'none',
            userSelect: 'none',
            display: 'grid',
            placeContent: 'center',
            gap: 5,
          }}
        >
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              style={{
                display: 'block',
                width: 22,
                height: 3,
                borderRadius: 5,
                background: pressed ? '#d4ffe6dd' : '#ffffff80',
                boxShadow: '0 1px 3px #0002',
              }}
            />
          ))}
        </button>
      )}
    </>
  );
}
