import { useState } from 'react';
import { CarColorPicker } from './CarColorPicker';
import { readCarColor, saveCarColor } from './carColor';
import { trackText } from './i18n';
import { RUSH_CONFIG } from './config';
import { TrackRush } from './TrackRush';
import {
  Bookmark,
  Palette,
  LockKeyhole,
  Play,
  Mountain,
  Trees,
  Palmtree,
  Snowflake,
  Sun,
  Flower2,
  Building2,
  House,
  Anchor,
  Castle,
  Rocket,
  Cloud,
  Fish,
  Candy,
  TrainFront,
} from 'lucide-react';
import { type Game } from '../../core/catalog';

const worlds = [
  {
    id: 'valley',
    en: 'Green Valley',
    ar: 'الوادي الأخضر',
    color: '#79b96a',
    sky: '#8ed6ef',
    hill: '#4d9454',
    icon: Mountain,
  },
  {
    id: 'forest',
    en: 'Pine Forest',
    ar: 'غابة الصنوبر',
    color: '#477e54',
    sky: '#a3d5d1',
    hill: '#275d42',
    icon: Trees,
  },
  {
    id: 'island',
    en: 'Tropical Island',
    ar: 'الجزيرة الاستوائية',
    color: '#d8c28a',
    sky: '#72d5ed',
    hill: '#399e91',
    icon: Palmtree,
  },
  {
    id: 'snow',
    en: 'Snowy Mountains',
    ar: 'الجبال الثلجية',
    color: '#e2edf2',
    sky: '#9ac4e9',
    hill: '#b2c9d9',
    icon: Snowflake,
  },
  {
    id: 'desert',
    en: 'Golden Desert',
    ar: 'الصحراء الذهبية',
    color: '#e4b96e',
    sky: '#a4d8ed',
    hill: '#b98249',
    icon: Sun,
  },
  {
    id: 'flowers',
    en: 'Flower Garden',
    ar: 'حديقة الزهور',
    color: '#9fc776',
    sky: '#b5dafa',
    hill: '#a08cc1',
    icon: Flower2,
  },
];
const living = [
  { id: 'city', en: 'Happy City', ar: 'المدينة السعيدة', icon: Building2 },
  { id: 'nile', en: 'Nile Village', ar: 'قرية النيل', icon: House },
  { id: 'coastal', en: 'Coastal Town', ar: 'المدينة الساحلية', icon: Anchor },
  { id: 'alpine', en: 'Mountain Village', ar: 'القرية الجبلية', icon: Mountain },
  { id: 'arabian', en: 'Old Town', ar: 'المدينة القديمة', icon: Castle },
  { id: 'future', en: 'Future City', ar: 'مدينة المستقبل', icon: TrainFront },
];
const fantasy = [
  { id: 'candy', en: 'Candy Land', ar: 'أرض الحلوى', icon: Candy },
  { id: 'dino', en: 'Dino Land', ar: 'أرض الديناصورات', icon: Trees },
  { id: 'sky', en: 'Cloud Land', ar: 'أرض السحاب', icon: Cloud },
  { id: 'ocean', en: 'Ocean Adventure', ar: 'مغامرة المحيط', icon: Fish },
  { id: 'magic', en: 'Magic Village', ar: 'القرية السحرية', icon: Castle },
  { id: 'space', en: 'Space Adventure', ar: 'مغامرة الفضاء', icon: Rocket },
];
export function WorldArt({ world: w }: { world: (typeof worlds)[number] }) {
  const tree = (x: number, y: number, s: number, i: number) => (
    <g key={i} transform={'translate(' + x + ' ' + y + ') scale(' + s + ')'}>
      <ellipse rx="22" ry="5" fill="#234b3b" opacity=".22" />
      <path d="M-4 0 L-3 -34 L4 -34 L5 0Z" fill="#805b39" />
      <ellipse cy="-40" rx="22" ry="24" fill="#43864b" />
      <ellipse cx="-9" cy="-50" rx="14" ry="17" fill="#79b967" />
    </g>
  );
  return (
    <svg
      viewBox="0 0 480 220"
      role="img"
      aria-label={w.en}
      style={{ display: 'block', width: '100%', height: '100%' }}
      preserveAspectRatio="xMidYMid slice"
    >
      <rect width="480" height="220" fill={w.sky} />
      <circle cx="390" cy="38" r="22" fill="#fff1bc" />
      {w.id === 'valley' && (
        <>
          <path d="M0 110 Q70 20 160 95 Q240 12 320 90 Q410 20 480 90 V220 H0Z" fill={w.hill} />
          <path d="M0 115 Q110 75 240 115 Q360 70 480 110 V220 H0Z" fill={w.color} />
          <path
            d="M235 105 Q320 130 215 165 L100 220 H380 Q310 185 275 165 Q355 130 250 105Z"
            fill="#e6d8b7"
          />
          <path
            d="M238 105 Q326 130 224 165 L120 220 H360 Q300 185 266 165 Q346 130 247 105Z"
            fill="#656d72"
          />
          <path
            d="M243 106 Q335 130 245 165 L240 220"
            fill="none"
            stroke="#fff0b8"
            strokeWidth="2"
            strokeDasharray="8 8"
          />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) =>
            tree(
              i < 4 ? 24 + i * 35 : 320 + (i - 4) * 44,
              130 + (i % 4) * 19,
              0.65 + (i % 4) * 0.16,
              i,
            ),
          )}
        </>
      )}
      {w.id === 'forest' && (
        <>
          <rect y="85" width="480" height="135" fill="#405c36" />
          {Array.from({ length: 22 }, (_, i) => (
            <g key={i} transform={'translate(' + (i * 24 - 12) + ' ' + (125 + (i % 3) * 9) + ')'}>
              <rect x="-5" y="-110" width="10" height="115" fill="#514638" />
              <path
                d="M0 -140 L-28 -65 H28Z M0 -110 L-34 -35 H34Z"
                fill={i % 2 ? '#326a4b' : '#25543d'}
              />
            </g>
          ))}
          <path
            d="M225 98 Q155 132 250 155 Q310 185 145 220 H340 Q390 180 285 145 Q210 125 242 98Z"
            fill="#b99a6d"
          />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path
              key={i}
              d={'M' + (i < 6 ? i * 40 : 350 + (i - 3) * 45) + ' 220 l12 -150 h16 l12 150Z'}
              fill="#614b36"
            />
          ))}
          <path
            d="M0 182 Q160 150 220 190 T480 182"
            fill="none"
            stroke="#6aa9a4"
            strokeWidth="12"
          />
          <path d="M180 175 L290 175 L310 203 L160 203Z" fill="#94613e" />
          {[0, 1, 2, 3, 4].map((i) => (
            <path
              key={i}
              d={'M' + (180 - i * 4) + ' ' + (178 + i * 5) + ' H' + (290 + i * 4)}
              stroke="#d4a16a"
              strokeWidth="3"
            />
          ))}
        </>
      )}
      {w.id === 'island' && (
        <>
          <rect y="85" width="480" height="135" fill="#39b9c1" />
          <path d="M0 95 Q120 70 200 120 Q250 160 480 180 V220 H0Z" fill="#f0d69a" />
          <path d="M0 95 Q100 82 155 115 L205 155 L0 175Z" fill="#6fae69" />
          <path
            d="M55 220 Q100 165 190 160 Q290 160 360 110 L385 105 Q330 180 205 190 L160 220Z"
            fill="#a27b50"
          />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <path
              key={i}
              d={'M' + (95 + i * 30) + ' ' + (202 - i * 7) + ' l30 13'}
              stroke="#e6c18b"
              strokeWidth="3"
            />
          ))}
          {[30, 110, 180, 425].map((x, i) => (
            <g key={i} transform={'translate(' + x + ' ' + (i === 3 ? 195 : 145 + i * 8) + ')'}>
              <path d="M0 0 Q-8 -35 5 -65" stroke="#8e653d" strokeWidth="8" fill="none" />
              {[0, 1, 2, 3, 4].map((j) => (
                <path
                  key={j}
                  d="M5 -65 Q-30 -85 -43 -52 Q-18 -65 5 -65"
                  fill="#338d59"
                  transform={'rotate(' + j * 72 + ' 5 -65)'}
                />
              ))}
            </g>
          ))}
          <path
            d="M270 95 q40 -25 85 0 M370 145 q40 -15 80 0"
            fill="none"
            stroke="#b5f0e7"
            strokeWidth="3"
          />
        </>
      )}
      {w.id === 'snow' && (
        <>
          <path
            d="M0 130 L85 10 L160 100 L255 5 L350 115 L420 25 L480 105 V220 H0Z"
            fill="#829eb7"
          />
          <path
            d="M45 67 L85 10 L125 62 L86 48Z M200 65 L255 5 L307 65 L260 48Z M385 69 L420 25 L455 65Z"
            fill="#f7fcff"
          />
          <path d="M0 125 L150 100 L310 145 L480 105 V220 H0Z" fill="#e2edf2" />
          <path
            d="M285 100 L95 135 L365 175 L175 220"
            fill="none"
            stroke="#a3b4c2"
            strokeWidth="30"
            strokeLinejoin="round"
          />
          <path
            d="M285 100 L95 135 L365 175 L175 220"
            fill="none"
            stroke="#647785"
            strokeWidth="20"
            strokeLinejoin="round"
          />
          {[30, 65, 420, 455].map((x, i) => (
            <g key={i} transform={'translate(' + x + ' ' + (165 + (i % 2) * 35) + ')'}>
              <path d="M0 -65 L-22 -20 H22Z M0 -45 L-29 0 H29Z" fill="#42716b" />
              <path
                d="M0 -65 L-15 -35 L0 -42 L15 -35Z M0 -45 L-20 -12 L0 -20 L20 -12Z"
                fill="#fff"
              />
            </g>
          ))}
        </>
      )}
      {w.id === 'desert' && (
        <>
          <path d="M0 110 Q100 65 200 120 Q340 60 480 100 V220 H0Z" fill="#d8a05d" />
          <path
            d="M0 45 L95 35 L125 145 L0 190Z M480 30 L380 40 L340 145 L480 185Z"
            fill="#ae7046"
          />
          <path
            d="M0 85 L110 70 M0 115 L120 100 M480 70 L370 80 M480 110 L355 120"
            stroke="#e0a46c"
            strokeWidth="8"
          />
          <path
            d="M210 110 Q170 145 245 170 L120 220 H350 L285 170 Q215 140 230 110Z"
            fill="#f4d29a"
          />
          <path
            d="M145 130 Q130 35 240 35 Q345 35 330 130 L300 130 Q310 65 240 65 Q165 65 175 130Z"
            fill="#b97b50"
          />
          {[45, 400, 440].map((x, i) => (
            <path
              key={i}
              d={'M' + x + ' 210 v-48 m0 25 h-12 v-17 m12 8 h12 v-20'}
              stroke="#4f8051"
              strokeWidth="7"
              strokeLinecap="round"
              fill="none"
            />
          ))}
        </>
      )}
      {w.id === 'flowers' && (
        <>
          <path d="M0 100 Q120 50 240 100 Q360 50 480 100 V220 H0Z" fill="#91bd73" />
          <ellipse cx="345" cy="150" rx="100" ry="40" fill="#76c5d4" />
          <path
            d="M235 90 Q80 125 170 160 Q220 185 85 220"
            stroke="#e9d9bc"
            strokeWidth="48"
            fill="none"
          />
          {Array.from({ length: 14 }, (_, i) => (
            <ellipse
              key={i}
              cx={i < 7 ? 35 + i * 20 : 270 + (i - 7) * 30}
              cy={125 + (i % 3) * 25}
              rx="18"
              ry="9"
              fill={['#bd80c4', '#ef9ba9', '#f5d16b'][i % 3]}
            />
          ))}
          {[30, 95, 290, 440].map((x, i) => (
            <g key={i} transform={'translate(' + x + ' ' + (205 - (i % 2) * 35) + ')'}>
              <path d="M0 0 Q-8 -30 0 -60" stroke="#4c914d" strokeWidth="5" fill="none" />
              {[0, 1, 2, 3, 4, 5].map((j) => (
                <ellipse
                  key={j}
                  cx="0"
                  cy="-76"
                  rx="9"
                  ry="15"
                  fill={i % 2 ? '#e8a1c5' : '#b7a0ed'}
                  transform={'rotate(' + j * 60 + ' 0 -60)'}
                />
              ))}
              <circle cy="-60" r="9" fill="#f4cf58" />
            </g>
          ))}
        </>
      )}
    </svg>
  );
}

export function getTrackResumeDetails(world: string, ar: boolean) {
  const adventure = [...worlds, ...living, ...fantasy].find((item) => item.id === world);
  let best = 0;
  try {
    best = Number(localStorage.getItem('rush-best-' + world)) || 0;
  } catch {
    // Storage may be unavailable.
  }
  return {
    adventure: adventure ? (ar ? adventure.ar : adventure.en) : undefined,
    best,
  };
}

import { TrackRushCardArt } from './TrackRushCardArt';
export { TrackRushCardArt };

function isAdventureCompleted(world: string): boolean {
  try {
    return Number(localStorage.getItem('rush-best-' + world) || 0) >=
      RUSH_CONFIG.lapLength * RUSH_CONFIG.laps;
  } catch {
    return false;
  }
}

export function TrackRushProfile({
  game,
  ar,
  saved,
  onSave,
  onPlay,
}: {
  game: Game;
  ar: boolean;
  saved: boolean;
  onSave: () => void;
  onPlay: (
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
      | 'space',
  ) => void;
}) {
  const [color, setColor] = useState(readCarColor);
  const [colorPickerOpen, setColorPickerOpen] = useState(false);
  const adventures = [...worlds, ...living, ...fantasy];
  const unlockedIndex = adventures.findIndex((w) => !isAdventureCompleted(w.id));
  const nextAdventure = adventures[unlockedIndex < 0 ? 0 : unlockedIndex];
  return (
    <div dir={ar ? 'rtl' : 'ltr'} className="rush-profile">
      <style>{`
 .rush-profile{max-width:1000px;margin:auto;padding:0 0 24px;min-height:0;color:inherit}
 .rp-meta-top{display:flex;align-items:center;justify-content:space-between;gap:12px}.rp-save{border:1px solid #ffffff55;border-radius:12px;padding:8px;background:transparent;color:white;cursor:pointer}.rp-facts{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 18px}.rp-facts span{border:1px solid #ffffff40;border-radius:20px;padding:5px 10px;font-size:12px}.rp-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:18px}.rp-top button{display:flex;align-items:center;gap:8px;background:transparent;color:inherit;border:1px solid #82948a55;border-radius:14px;padding:10px 14px;cursor:pointer;font:inherit}
 .rp-hero{overflow:hidden;border-radius:24px;background:#315e46;color:white;box-shadow:0 12px 36px #183a3020}.rp-art{height:clamp(170px,35vw,320px);overflow:hidden}.rp-art .joyride-card-art{display:block;width:100%;height:100%;object-fit:cover;object-position:center}.rp-copy{padding:22px}.rp-copy h1{font-size:clamp(30px,6vw,52px);margin:4px 0}.rp-copy p{margin:8px 0 20px;color:#e1f1df}.rp-kicker{font-size:12px;letter-spacing:2px;font-weight:800}.rp-play{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;border:0;border-radius:15px;padding:15px;background:#b9ec77;color:#193e2a;font:inherit;font-weight:800;cursor:pointer}
 .rp-heading{margin:28px 0 12px}.rp-heading h2{margin:0}.rp-heading p{opacity:.7;margin:5px 0}.rp-worlds{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:14px}.rp-world{overflow:hidden;border:1px solid #82948a55;border-radius:18px;background:transparent;color:inherit;text-align:start;padding:0;font:inherit}.rp-world:not(:disabled){cursor:pointer}.rp-world:disabled{opacity:.8}.rp-world-art{height:130px;position:relative}.rp-status{position:absolute;top:10px;inset-inline-end:10px;background:#173c32e8;color:white;border-radius:20px;padding:5px 10px;font-size:11px;display:flex;gap:5px;align-items:center}.rp-world-copy{padding:14px;display:flex;gap:10px;align-items:center}.rp-world-copy strong{display:block}.rp-world-copy small{opacity:.7}.rp-world-copy div{flex:1}.rp-note{font-size:12px;opacity:.65;margin-top:14px}

 .rp-hero {
   display:grid;
   grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);
   border-radius:18px;
   background:var(--surface, #315e46);
   color:inherit;
   border:1px solid #82948a55;
   box-shadow:none;
 }
 .rp-art{height:auto;min-height:220px;position:relative}
 .rp-art .joyride-card-art{position:absolute;inset:0}
 .rp-copy{padding:18px;min-width:0;align-self:center}
 .rp-meta-top{gap:8px;margin-bottom:4px}
 .rp-copy h1{font-size:clamp(24px,4vw,34px);line-height:1.2;margin:0}
 .rp-save{display:grid;place-items:center;border:0;background:transparent;color:inherit;padding:8px;flex-shrink:0}
 .rp-copy p{font-size:13px;line-height:1.5;color:inherit;opacity:.8;margin:6px 0 12px}
 .rp-facts{gap:6px;margin:0 0 14px}
 .rp-facts span{border-color:#82948a55;padding:3px 8px;font-size:11px}
 .rp-play{width:auto;min-height:42px;padding:9px 22px;border-radius:10px;gap:7px;font-size:14px}
 .rp-play svg{width:16px;height:16px}
 .rp-actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
 .rp-actions .rp-play,.rp-color{min-height:34px;padding:6px 12px;border-radius:9px;font-size:13px;gap:6px;cursor:pointer}
 .rp-color{display:inline-flex;align-items:center;justify-content:center;border:1px solid #82948a66;background:transparent;color:inherit;font:inherit;font-size:13px}
 .rp-color-swatch{width:12px;height:12px;border-radius:50%;border:1px solid #82948a88}
 @media(max-width:600px){
   .rp-hero{grid-template-columns:minmax(0,1fr)}
   .rp-art{height:clamp(140px,40vw,220px);min-height:0}
   .rp-copy{padding:12px 14px 14px}
   .rp-play{width:auto}
 }

 .rp-map-title{font-size:20px;margin:22px 0 12px}
 .rp-roadmap{display:grid;gap:28px;isolation:isolate}
 .rp-map-stage{margin:0;padding:0;overflow:hidden;border-radius:18px;background:#244536;isolation:isolate}
 .rp-map-stop{position:relative;height:clamp(142px,24vw,210px);overflow:hidden}
 .rp-map-scene{position:absolute;inset:0;pointer-events:none}
 .rp-map-scene> *{width:100%;height:100%}
 .rp-map-locked .rp-map-scene{filter:saturate(.48)}
 .rp-map-locked .rp-map-scene::after{content:"";position:absolute;inset:0;background:#68717b38;backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);pointer-events:none}
 .rp-map-stop::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,#14251e55,transparent 28%,transparent 72%,#14251e66);pointer-events:none}
 .rp-map-trail{position:absolute;inset:0;width:100%;height:100%;z-index:1;pointer-events:none}
 .rp-map-stage-title{position:absolute;z-index:2;top:8px;inset-inline-start:12px;margin:0;padding:5px 10px;border-radius:8px;background:#132a23d9;color:white;font-size:12px}
 .rp-map-node{position:absolute;z-index:3;inset:0;display:grid;place-items:center;gap:5px;background:none;border:0;padding:0;color:white;cursor:pointer;font:inherit}
 .rp-map-right .rp-map-node{--node-x:75%}
 .rp-map-left .rp-map-node{--node-x:25%}
 .rp-map-number{position:absolute;left:var(--node-x);top:50%;transform:translate(-50%,-50%);display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:#515b66a6;color:#fff;border:1px solid #ffffff80;backdrop-filter:blur(8px);font-size:16px;font-weight:800;box-shadow:0 3px 12px #10251e66}
 .rp-map-name{position:absolute;left:var(--node-x);transform:translateX(-50%);top:calc(50% + 27px);display:flex;align-items:center;justify-content:center;gap:5px;width:max-content;max-width:42vw;padding:5px 8px;border-radius:8px;background:#14251ee8;font-size:12px;font-weight:700;line-height:1.3}
 .rp-map-node:focus-visible{outline:3px solid white;outline-offset:-3px}
 .rp-map-number.is-completed{background:#b9ec77b8;color:#193e2a;border-color:#e8ffd1;box-shadow:0 0 12px #b9ec7740}
 .rp-map-node:not(:disabled):hover .rp-map-number{filter:brightness(1.15)}
 .rp-map-node:disabled{cursor:not-allowed}
 `}</style>
      <section className="rp-hero">
        <div className="rp-art">
          <TrackRushCardArt />
        </div>
        <div className="rp-copy">
          <div className="rp-meta-top">
            <h1>{ar ? (game.titleAr ?? game.title) : game.title}</h1>
            <button
              className="rp-save"
              aria-label={trackText(ar, 'Save game')}
              aria-pressed={saved}
              onClick={onSave}
            >
              <Bookmark size={22} fill={saved ? 'currentColor' : 'none'} />
            </button>
          </div>
          <p>{trackText(ar, 'Little roads. Big adventures. Explore colorful 3D worlds.')}</p>
          <div className="rp-facts">
            <span>{trackText(ar, 'Adventure & exploration')}</span>
            <span>{trackText(ar, 'Single player')}</span>
          </div>
          <div className="rp-actions">
            <button className="rp-play" onClick={() => onPlay(nextAdventure.id as NonNullable<Parameters<typeof onPlay>[0]>)}>
              <Play size={22} fill="currentColor" />
              {trackText(ar, 'Play')}
            </button>
            <button type="button" className="rp-color" onClick={() => setColorPickerOpen(true)}>
              <Palette size={16} />
              {ar ? 'تخصيص العربية' : 'Customize car'}
              <span className="rp-color-swatch" style={{ background: color }} />
            </button>
          </div>
        </div>
      </section>
      {colorPickerOpen && (
        <CarColorPicker color={color} ar={ar} onClose={() => setColorPickerOpen(false)}
          onChange={(value) => { setColor(value); saveCarColor(value); }} />
      )}
      <h2 className="rp-map-title">{trackText(ar, 'Choose Your Adventure')}</h2>
      <div className="rp-roadmap">
        {[
          { id: 'nature', title: trackText(ar, 'Nature'), items: worlds },
          { id: 'living', title: ar ? 'مدن وقرى' : 'Cities & Villages', items: living },
          { id: 'fantasy', title: ar ? 'الخيال' : 'Fantasy', items: fantasy },
        ].map((group, groupIndex) => (
          <section key={group.id} className="rp-map-stage" aria-label={group.title}>
            {group.items.map((w, i) => {
              const index = groupIndex * 6 + i;
              const world = w.id as NonNullable<Parameters<typeof onPlay>[0]>;
              const right = index % 2 === 0;
              const completed = isAdventureCompleted(world);
              const locked = !completed && unlockedIndex >= 0 && index > unlockedIndex;
              return (
                <div key={w.id} className={'rp-map-stop ' + (right ? 'rp-map-right' : 'rp-map-left') + (locked ? ' rp-map-locked' : '')}>
                  <div className="rp-map-scene" aria-hidden="true">
                    {world === 'valley' ? (
                      <WorldArt world={worlds[0]} />
                    ) : (
                      <TrackRush ar={ar} world={world} preview onExit={() => {}} />
                    )}
                  </div>
                  <svg className="rp-map-trail" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                    <path d={right ? 'M50 0 C50 22 75 22 75 50 S50 78 50 100' : 'M50 0 C50 22 25 22 25 50 S50 78 50 100'} fill="none" stroke="#17241f" strokeWidth="8" opacity=".85" vectorEffect="non-scaling-stroke"/>
                    <path d={right ? 'M50 0 C50 22 75 22 75 50 S50 78 50 100' : 'M50 0 C50 22 25 22 25 50 S50 78 50 100'} fill="none" stroke="#e4f1c9" strokeWidth="2" strokeDasharray="5 5" vectorEffect="non-scaling-stroke"/>
                  </svg>
                  {i === 0 && <h3 className="rp-map-stage-title">{group.title}</h3>}
                  <button className="rp-map-node" disabled={locked} onClick={() => onPlay(world)} aria-label={`${trackText(ar, 'Adventure')} ${index + 1}: ${ar ? w.ar : w.en}${completed ? (ar ? '، مكتملة' : ', completed') : locked ? (ar ? '، مغلقة' : ', locked') : ''}`}>
                    <span className={'rp-map-number' + (completed ? ' is-completed' : '')}>{locked ? <LockKeyhole size={18} /> : String(index + 1).padStart(2, '0')}</span>
                    <span className="rp-map-name">{ar ? w.ar : w.en}{locked ? <small>{String(index + 1).padStart(2, '0')}</small> : <Play size={13} fill="currentColor" />}</span>
                  </button>
                </div>
              );
            })}
          </section>
        ))}
      </div>
    </div>
  );
}
