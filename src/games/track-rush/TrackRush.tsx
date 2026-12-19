// Track Rush gameplay and 3D environment renderer.
import { useEffect, useRef, useState } from 'react';
import { RUSH_CONFIG } from './config';
import { trackText, type TrackTextKey } from './i18n';
import { cross, dot, sub, unit, type V } from './math';
import { useTrackAudio } from './useTrackAudio';

const previewCache = new Map<string,string>();
let previewQueue: Promise<void> = Promise.resolve();
const valleyRoad=(z:number)=>9*Math.sin(z*.032)+4*Math.sin(z*.071);
const valleyHeight=(x:number,z:number)=>1.3*Math.sin(z*.036)+Math.min(1,Math.max(0,(Math.abs(x-valleyRoad(z))-5)/13))*(3+2*Math.sin(x*.12+z*.04)+2*Math.cos(z*.09-x*.08));
export function TrackRush({ar,onExit,world='valley',preview=false,durationSeconds=RUSH_CONFIG.durationSeconds}:{ar:boolean;onExit:()=>void;world?:'valley'|'forest'|'island'|'desert'|'snow'|'flowers'|'city'|'nile'|'coastal'|'alpine'|'arabian'|'future'|'candy'|'dino'|'sky'|'ocean'|'magic'|'space';preview?:boolean;durationSeconds?:number}){
 const t=(key:TrackTextKey)=>trackText(ar,key);const km=t("km/h"),meter=t("m");
 const forest=world==='forest',island=world==='island',desert=world==='desert',snow=world==='snow',flowers=world==='flowers',city=world==='city',nile=world==='nile',coastal=world==='coastal',alpine=world==='alpine',arabian=world==='arabian',future=world==='future',urban=coastal||alpine||arabian||future,candy=world==='candy',dino=world==='dino',sky=world==='sky',ocean=world==='ocean',magic=world==='magic',space=world==='space',fantasy=candy||dino||sky||ocean||magic||space;
 const road=fantasy?(z:number)=>5*Math.sin(z*.05):urban?(z:number)=>4*Math.sin(z*.045):city?(z:number)=>2.5*Math.sin(z*.035):nile?(z:number)=>3*Math.sin(z*.045):flowers?(z:number)=>7*Math.sin(z*.07)+2*Math.cos(z*.15):desert?(z:number)=>11*Math.sin(z*.038)+5*Math.sin(z*.09):snow?(z:number)=>13*Math.sin(z*.065)+4*Math.sin(z*.13):island?(z:number)=>8*Math.sin(z*.045)+3*Math.cos(z*.085):forest?(z:number)=>6*Math.sin(z*.055)+3*Math.sin(z*.12):valleyRoad;
 const height=fantasy||urban||city||nile?(_x:number,_z:number)=>0:flowers?(x:number,z:number)=>.45*Math.sin(z*.07)+Math.min(1,Math.max(0,(Math.abs(x-road(z))-3.4)/8))*(.8+.6*Math.sin(x*.2+z*.09)):desert?(x:number,z:number)=>.8*Math.sin(z*.045)+Math.min(1,Math.max(0,(Math.abs(x-road(z))-3.8)/9))*(3+2*Math.sin(x*.15+z*.08)+2*Math.cos(z*.07)):snow?(x:number,z:number)=>3*Math.sin(z*.04)+1.4*Math.sin(z*.09)+Math.min(1,Math.max(0,(Math.abs(x-road(z))-3.8)/10))*(6+4*Math.sin(x*.12+z*.05)+3*Math.cos(z*.08)):island?(x:number,z:number)=>{const d=x-road(z);return d>5?Math.max(-2,1-(d-5)*.35):1+Math.min(1,Math.max(0,(-d-4)/10))*(2+Math.sin(z*.09+x*.18));}:forest?(x:number,z:number)=>.65*Math.sin(z*.065)+Math.min(1,Math.max(0,(Math.abs(x-road(z))-2.6)/5))*(1.5+1.2*Math.sin(x*.24+z*.11)):valleyHeight;
 // Route profiles share geometry and camera elevation, not a single road layout.
 const profiles:Record<string,{bridges:number[];tunnels:number[];rise:number;width:number;span:number}>={
 valley:{bridges:[28,110],tunnels:[72],rise:3,width:4.6,span:10},
 forest:{bridges:[23,85,145],tunnels:[54],rise:2.4,width:2.6,span:7},
 island:{bridges:[40,114],tunnels:[],rise:3.5,width:3.1,span:12},
 snow:{bridges:[96],tunnels:[32,130],rise:4,width:3.5,span:12},
 desert:{bridges:[108],tunnels:[24,82,145],rise:2.8,width:3.5,span:9},
 flowers:{bridges:[30,90,150],tunnels:[60],rise:2,width:3.2,span:7},
 city:{bridges:[48,120],tunnels:[84],rise:5,width:5.5,span:13},
 nile:{bridges:[35,100,165],tunnels:[],rise:2.5,width:5.5,span:8},
 coastal:{bridges:[42,112],tunnels:[78],rise:3.5,width:5,span:12},
 alpine:{bridges:[60,132],tunnels:[28,98],rise:5,width:5,span:10},
 arabian:{bridges:[105],tunnels:[30,90,150],rise:1.8,width:5,span:7},
 future:{bridges:[35,110],tunnels:[75,145],rise:7,width:5,span:15},
 candy:{bridges:[30,110],tunnels:[68,145],rise:4,width:5,span:10},
 dino:{bridges:[42,118],tunnels:[80],rise:4,width:5,span:12},
 sky:{bridges:[25,65,110,150],tunnels:[],rise:7,width:5,span:14},
 ocean:{bridges:[],tunnels:[25,65,105,145],rise:0,width:5,span:15},
 magic:{bridges:[35,115],tunnels:[75],rise:3,width:5,span:9},
 space:{bridges:[30,85,140],tunnels:[57,112],rise:6,width:5,span:12}};
 const route=profiles[world];
 const bump=(z:number,center:number,span:number)=>{const t=Math.abs(z-center)/span;return t>=1?0:(1+Math.cos(Math.PI*t))*.5;};
 const length=RUSH_CONFIG.segmentLength;
 const deck=(z:number)=>height(road(z),z)+route.rise*Math.max(0,...route.bridges.flatMap(t=>[-1,0,1].map(k=>bump(z,t+(Math.floor(z/length)+k)*length,route.span*1.8))));
 const ref=useRef<HTMLCanvasElement>(null);
 const [pressed,setPressed]=useState(false);
 const throttle=useRef(false);
 const brake=useRef(false);
 const [braking,setBraking]=useState(false);
 const paused=useRef(false);
 const started=useRef(false);
 const [isPaused,setPaused]=useState(false);
 const [hud,setHud]=useState({time:durationSeconds,distance:0,speed:0,peak:0,done:false});
 const [round,setRound]=useState(0);
 const [countdown,setCountdown]=useState<number|null>(null);
 const [best,setBest]=useState(0);
 const [sound,setSound]=useState(true);
 const [precip,setPrecip]=useState(0);
 const soundRef=useRef(true);
 const speedAudio=useRef(0);
 const [snapshot,setSnapshot]=useState<string|undefined>(()=>preview?previewCache.get(world):undefined);
 useEffect(()=>{
 const canvas=ref.current;if(!canvas)return;
 let cancelled=false;let dispose=()=>{};
 const render=()=>{
 if(cancelled)return;
 if(preview&&previewCache.has(world)){setSnapshot(previewCache.get(world));return;}
 const gl=canvas.getContext('webgl',{antialias:true,alpha:false,preserveDrawingBuffer:preview});if(!gl)return;
 const shader=(type:number,source:string)=>{const s=gl.createShader(type)!;gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s)||'Shader error');return s;};
 const vs=shader(gl.VERTEX_SHADER,`attribute vec3 p,n,c; uniform mat4 view; uniform vec3 eye; uniform float aspect; uniform float zoom; uniform vec3 sunDir; uniform float daylight; uniform float weather; uniform float clock; varying vec3 color; varying float fog; void main(){vec3 pp=p; if(n.y<.65&&c.g>c.r*1.35&&c.g>c.b*1.25)pp.x+=sin(clock*1.8+p.z*.2)*.08; vec4 q=view*vec4(pp,1.); float d=-q.z; gl_Position=vec4(q.x*zoom/aspect,q.y*zoom,1.002*d-.2,d); float light=.62+.38*max(0.,dot(normalize(n),sunDir)); float lamp=pow(max(0.,cos(p.z*.314159)),8.)*exp(-abs(p.x-eye.x)*.09); color=c*light*mix(vec3(.76,.83,1.),vec3(1.,.97,.89),daylight)*mix(.80,1.,daylight)+c*lamp*(1.-daylight)*.35; fog=smoothstep(35.-weather*15.,155.-weather*65.,distance(p,eye));}`);
 const fs=shader(gl.FRAGMENT_SHADER,'precision mediump float; varying vec3 color; varying float fog; uniform vec3 horizon; void main(){gl_FragColor=vec4(mix(color,horizon,fog),1.);}');
 const program=gl.createProgram()!;gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.useProgram(program);
 const skyVS=shader(gl.VERTEX_SHADER,'attribute vec2 pos; varying vec2 uv; void main(){uv=pos;gl_Position=vec4(pos,0.9999,1.);}');
 const skyFS=shader(gl.FRAGMENT_SHADER,`precision mediump float;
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
 gl_FragColor=vec4(col,1.);}`);
 const skyProgram=gl.createProgram()!;gl.attachShader(skyProgram,skyVS);gl.attachShader(skyProgram,skyFS);gl.linkProgram(skyProgram);
 const skyBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,skyBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 // Lightweight local-space sports car mesh, transformed each frame.
 const carData:number[]=[];const wheelData:number[][]=[];
 const face=(out:number[],a:V,b:V,d:V,col:V)=>{const n=unit(cross(sub(b,a),sub(d,a)));for(const p of [a,b,d])out.push(...p,...n,...col);};
 const panel=(out:number[],a:V,b:V,d:V,e:V,col:V)=>{face(out,a,b,d,col);face(out,a,d,e,col);};
 const boxMesh=(out:number[],x:number,y:number,z:number,w:number,h:number,l:number,col:V)=>{const a:V=[x-w/2,y,z-l/2],b:V=[x+w/2,y,z-l/2],d:V=[x+w/2,y,z+l/2],e:V=[x-w/2,y,z+l/2];const top=(p:V):V=>[p[0],p[1]+h,p[2]];panel(out,a,top(a),top(b),b,col);panel(out,b,top(b),top(d),d,col);panel(out,d,top(d),top(e),e,col);panel(out,e,top(e),top(a),a,col);panel(out,top(a),top(e),top(d),top(b),col);};
 const shell=(rings:number[][],col:V)=>{const ring=(r:number[]):V[]=>[[-r[1],r[2],r[0]],[r[1],r[2],r[0]],[r[3],r[4],r[0]],[-r[3],r[4],r[0]]];for(let i=0;i<rings.length-1;i++){const a=ring(rings[i]),b=ring(rings[i+1]);for(let j=0;j<4;j++)panel(carData,a[j],b[j],b[(j+1)%4],a[(j+1)%4],col);}const a=ring(rings[0]),b=ring(rings[rings.length-1]);panel(carData,a[0],a[1],a[2],a[3],col);panel(carData,b[3],b[2],b[1],b[0],col);};
 shell([[-1.95,.76,.30,.68,.62],[-1.55,.98,.28,.88,.86],[-.45,1,.28,.92,.91],[.85,.98,.28,.85,.76],[1.85,.78,.32,.68,.57]],[.06,.48,.92]);
 shell([[-.95,.73,.83,.69,.86],[-.48,.72,.85,.57,1.39],[.40,.70,.79,.55,1.36],[1.05,.67,.72,.63,.76]],[.08,.16,.23]);
 boxMesh(carData,0,1.36,-.04,1.12,.055,.86,[.08,.43,.83]);boxMesh(carData,0,.28,-1.91,1.48,.18,.12,[.07,.09,.12]);
 for(const side of [-1,1]){boxMesh(carData,side*.56,.63,-1.94,.48,.13,.055,[1,.06,.035]);boxMesh(carData,side*.65,.49,1.81,.35,.10,.08,[.94,.98,1]);boxMesh(carData,side*.66,.86,-1.45,.10,.20,.15,[.05,.09,.13]);}
 boxMesh(carData,0,1.04,-1.47,1.75,.09,.31,[.06,.12,.18]);boxMesh(carData,0,.48,-1.98,.32,.13,.025,[.92,.94,.98]);
 for(let k=0;k<4;k++){const out:number[]=[];for(let j=0;j<20;j++){const a=j*Math.PI/10,b=(j+1)*Math.PI/10;const p=(x:number,r:number,t:number):V=>[x,r*Math.cos(t),r*Math.sin(t)];panel(out,p(-.15,.37,a),p(.15,.37,a),p(.15,.37,b),p(-.15,.37,b),[.035,.04,.05]);for(const side of [-1,1]){const x=side*.151;face(out,[x,0,0],p(x,.37,a),p(x,.37,b),[.07,.08,.09]);face(out,[x+side*.002,0,0],p(x+side*.002,.23,a),p(x+side*.002,.23,b),j%4===0?[.75,.8,.86]:[.24,.28,.34]);}}wheelData.push(out);}
 const carBuffer=gl.createBuffer()!;const carFrame=new Float32Array(carData.length+wheelData.reduce((n,w)=>n+w.length,0));
 const chunks=new Map<number,{buffer:WebGLBuffer;count:number}>();
 const globalRoad=road,globalHeight=height,globalDeck=deck;
 const buildChunk=(index:number)=>{const offset=index*length;const road=(z:number)=>globalRoad(z+offset),height=(x:number,z:number)=>globalHeight(x,z+offset),deck=(z:number)=>globalDeck(z+offset);
 let seed=81+index*7919;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const data:number[]=[];
 const tri=(a:V,b:V,c:V,col:V)=>{const mid=(a[2]+b[2]+c[2])/3;if(!preview&&(mid<(index===0?-20:0)||mid>=length))return;let n=unit(cross(sub(b,a),sub(c,a)));for(const p of [a,b,c])data.push(p[0],p[1],p[2]+offset,...n,...col);};
 const quad=(a:V,b:V,c:V,d:V,col:V)=>{tri(a,b,c,col);tri(a,c,d,col);};
 const ground=(x:number,z:number):V=>[x,height(x,z),z];
 for(let z=-20;z<240;z+=2)for(let x=-80;x<80;x+=2){const k=.91+rand()*.13;quad(ground(x,z),ground(x,z+2),ground(x+2,z+2),ground(x+2,z),fantasy?(candy?[.98*k,.69*k,.81*k]:sky?[.66*k,.83*k,.97*k]:ocean?[.26*k,.66*k,.72*k]:space?[.25*k,.25*k,.39*k]:magic?[.40*k,.65*k,.39*k]:[.43*k,.72*k,.29*k]):city?[.49*k,.76*k,.35*k]:nile?[.40*k,.78*k,.25*k]:flowers?[.38*k,.68*k,.29*k]:desert?[.83*k,.59*k,.32*k]:snow?[.88*k,.93*k,.96*k]:island?(x>road(z)+4?[.88*k,.76*k,.48*k]:[.43*k,.66*k,.26*k]):forest?[.25*k,.39*k,.16*k]:[.35*k,.64*k,.24*k]);}
 const strip=(z:number,a:number,b:number,col:V,lift=.05)=>{const p=(t:number,o:number):V=>[road(t)+o,deck(t)+lift,t];quad(p(z,a),p(z+1,a),p(z+1,b),p(z,b),col);};
 if(!forest&&!island&&!desert&&!snow&&!flowers&&!city&&!nile&&!urban&&!fantasy)for(let z=-20;z<239;z++){strip(z,-4.6,4.6,[.66,.58,.42]);strip(z,-3.9,3.9,[.31+rand()*.015,.34,.36],.08);for(const x of [-3.65,3.5])strip(z,x,x+.15,[.92,.89,.76],.10);if(z%9<4)strip(z,-.065,.065,[.96,.86,.52],.11);}
 const ellipsoid=(x:number,y:number,z:number,rx:number,ry:number,rz:number,col:V,steps=10)=>{const p=(a:number,b:number):V=>[x+rx*Math.sin(a)*Math.cos(b),y+ry*Math.cos(a),z+rz*Math.sin(a)*Math.sin(b)];for(let i=0;i<6;i++)for(let j=0;j<steps;j++){const a=i*Math.PI/6,b=j*2*Math.PI/steps,aa=(i+1)*Math.PI/6,bb=(j+1)*2*Math.PI/steps;quad(p(a,b),p(aa,b),p(aa,bb),p(a,bb),col);}};
 const branchMesh=(a:V,b:V,r1:number,r2:number,col:V)=>{const axis=unit(sub(b,a)),u=unit(cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0])),v=cross(axis,u);const ring=(p:V,r:number,t:number):V=>[p[0]+r*(u[0]*Math.cos(t)+v[0]*Math.sin(t)),p[1]+r*(u[1]*Math.cos(t)+v[1]*Math.sin(t)),p[2]+r*(u[2]*Math.cos(t)+v[2]*Math.sin(t))];for(let j=0;j<7;j++){const t=j*6.283/7,q=(j+1)*6.283/7;quad(ring(a,r1,t),ring(a,r1,q),ring(b,r2,q),ring(b,r2,t),col);}};
 if(city||nile||urban||fantasy){
 const slab=(x:number,z:number,w:number,d:number,y:number,col:V)=>quad([x,y,z],[x,y,z+d],[x+w,y,z+d],[x+w,y,z],col);
 const block=(x:number,z:number,w:number,d:number,h:number,col:V,y=0)=>{const a:V=[x,y,z],b:V=[x+w,y,z],cc:V=[x+w,y,z+d],dd:V=[x,y,z+d],e:V=[x,y+h,z],f:V=[x+w,y+h,z],g:V=[x+w,y+h,z+d],k:V=[x,y+h,z+d];quad(a,b,f,e,col);quad(b,cc,g,f,col);quad(cc,dd,k,g,col);quad(dd,a,e,k,col);quad(e,k,g,f,col);};
 const colors:V[]=[[1,.68,.47],[.49,.81,.96],[1,.88,.53],[.91,.63,.83],[.59,.88,.72],[1,.94,.81]];
 const white:V=[1,.96,.85],wood:V=[.64,.39,.23],glass:V=[.28,.60,.76];
 const tree=(x:number,z:number,s:number)=>{branchMesh([x,0,z],[x,2.5*s,z],.19*s,.08*s,wood);for(let j=0;j<5;j++){const t=j*2.4;ellipsoid(x+Math.cos(t)*.65*s,2.5*s+(j%3)*.38*s,z+Math.sin(t)*.65*s,1.05*s,1.1*s,1.05*s,[.25+j*.035,.65+j*.025,.24],8);}};
 const flowersAt=(x:number,z:number)=>{for(let i=0;i<9;i++){const xx=x+(rand()-.5)*1.5,zz=z+(rand()-.5)*1.5;branchMesh([xx,.06,zz],[xx,.36,zz],.025,.015,[.28,.62,.19]);ellipsoid(xx,.38,zz,.14,.09,.14,colors[i%5],5);}};
 const shadow=(x:number,z:number,w:number,d:number)=>ellipsoid(x,.025,z,w,.018,d,[.30,.48,.23],12);
 const bench=(x:number,z:number)=>{for(const dx of [-.65,.65])block(x+dx,z,.13,.5,.48,[.25,.37,.39]);block(x-.8,z,1.6,.55,.12,wood,.48);block(x-.8,z+.48,1.6,.12,.45,wood,.65);};
 const hedge=(x:number,z:number,n:number)=>{for(let j=0;j<n;j++)ellipsoid(x+j*.55,.45,z,.43,.55,.46,[.28,.66,.26],7);};
 const awning=(x:number,z:number,w:number)=>{for(let j=0;j<10;j++){const a=x+j*w/10,b=a+w/10;quad([a,2.6,z],[b,2.6,z],[b,2.12,z-1.1],[a,2.12,z-1.1],j%2?white:[.96,.35,.30]);block(a,z-1.12,w/10,.08,.20,j%2?white:[.96,.35,.30],1.94);}};
 const house=(x:number,z:number,w:number,d:number,h:number,col:V,roof:boolean)=>{shadow(x+w/2+.6,z+d/2+.6,w*.66,d*.65);block(x,z,w,d,h,col);block(x-.12,z-.12,w+.24,d+.24,.18,white,h-.15);if(roof){const a:V=[x-.3,h,z-.3],b:V=[x+w+.3,h,z-.3],cc:V=[x+w+.3,h,z+d+.3],dd:V=[x-.3,h,z+d+.3],e:V=[x+w/2,h+1.6,z-.3],f:V=[x+w/2,h+1.6,z+d+.3];const tile:V=[.84,.32,.20];tri(a,b,e,tile);tri(dd,f,cc,tile);quad(a,e,f,dd,tile);quad(b,cc,f,e,tile);}else{block(x+.25,z+.25,w-.5,d-.5,.45,white,h);block(x+w*.3,z+d*.3,w*.4,d*.4,.9,col,h+.45);}
 for(let y=1.4;y<h-.5;y+=2.2){for(let j=0;j<Math.floor(w/1.8);j++){const wx=x+.55+j*1.8;block(wx-.08,z-.08,1.18,.1,1.25,white,y-.08);block(wx,z-.13,1,.07,1.08,glass,y);block(wx+.46,z-.18,.07,.06,1.08,white,y);block(wx-.15,z-.35,1.3,.42,.12,white,y-.15);if(y>2)block(wx,z-.42,1,.24,.18,[.91,.43,.32],y-.03);}for(let j=0;j<Math.floor(d/2);j++){const zz=z+.55+j*2;for(const side of [-1,1]){const xx=side<0?x-.12:x+w;block(xx,zz,.12,1.15,1.2,white,y-.06);block(side<0?xx-.04:xx+.12,zz+.08,.04,.99,1.04,glass,y);}}}
 block(x+w*.42,z-.16,w*.19,.18,1.9,wood);
 for(const xx of [x+.1,x+w-.28])block(xx,z-.14,.18,.18,h,white);
 if(city){block(x+.3,z-.2,w-.6,.12,.22,white,2.75);awning(x+.4,z-.22,w-.8);for(let j=0;j<3;j++){block(x+.45+j*(w-.8)/3,z-.18,(w-.8)/3-.12,.10,1.2,[.35,.67,.77],.65);}}
 else{for(let j=0;j<5;j++){block(x+.2+j*(w-.4)/5,z-.07,.14,.10,.35,[.74,.48,.28],h-.65);}block(x+.3,z+.3,.65,.65,.65,[.77,.43,.25],h+.45);}
 };
 for(let z=-20;z<239;z++){strip(z,-5.5,5.5,city?[.93,.83,.68]:[.82,.72,.46]);strip(z,-3.7,3.7,city?[.40,.45,.49]:[.78,.60,.37],.08);if(city){for(const side of [-1,1])strip(z,side*3.5-.06,side*3.5+.06,white,.10);if(z%8<4)strip(z,-.07,.07,[1,.91,.54],.10);}}
 if(fantasy){
 const pink:V=[1,.36,.66],gold:V=[1,.81,.25],purple:V=[.62,.40,.91],cyan:V=[.29,.89,.94];
 for(let z=-20;z<239;z++){strip(z,-5,5,candy?pink:sky?white:space?purple:ocean?cyan:gold,.12);strip(z,-3.5,3.5,candy?[1,.85,.89]:sky?[.70,.83,.96]:ocean?[.38,.69,.77]:space?[.29,.34,.52]:magic?[.74,.59,.78]:[.68,.49,.28],.15);if(z%6<3)strip(z,-.08,.08,white,.17);}
 for(let z=10;z<230;z+=12)for(const side of [-1,1]){
 const x=road(z)+side*(7+rand()*3);
 if(candy){const h=3+rand()*2;branchMesh([x,0,z],[x,h,z],.22,.22,white);ellipsoid(x,h,z,1.45,1.45,.45,colors[Math.floor(rand()*6)],14);for(let j=0;j<9;j++){const t=j*2.4,rr=j*.13;ellipsoid(x+Math.cos(t)*rr,h+Math.sin(t)*rr,z-.43,.19,.19,.10,white,7);}for(let j=0;j<4;j++)ellipsoid(x+j*.65,.45,z+3,.45,.45,.45,colors[j],8);if(z%24===10){house(x+side*6,z,5,6,3.5,pink,true);ellipsoid(x+side*6+2.5,4.8,z+3,2.8,1.1,3.3,purple,12);}}
 if(dino){tree(x,z,1.5);const xx=x+side*5;ellipsoid(xx,1.8,z+4,1.5,1.3,2.5,[.40,.72,.28],12);branchMesh([xx,2,z+3],[xx,4.8,z+1],.65,.38,[.43,.75,.31]);ellipsoid(xx,4.9,z+.7,.65,.55,.9,[.46,.77,.34],10);branchMesh([xx,1.8,z+6],[xx,.9,z+9],.65,.03,[.39,.68,.25]);for(const dx of [-.8,.8])for(const dz of [3,5])branchMesh([xx+dx,0,z+dz],[xx+dx,1.6,z+dz],.3,.4,[.38,.65,.25]);ellipsoid(xx-.4,5.1,z+.2,.10,.12,.12,[.12,.18,.13],6);}
 if(sky){for(let j=0;j<5;j++)ellipsoid(x+j*1.2,-.2,z+Math.sin(j)*2,2.4,1.2,2.8,white,10);if(z%24===10){block(x, z,4,5,3.5,[.92,.87,1]);branchMesh([x+2,3.5,z+2.5],[x+2,6.2,z+2.5],2.7,.03,purple);for(let j=0;j<3;j++)ellipsoid(x+side*5,3+j,z+3,1.3,.65,1.3,white,9);}}
 if(ocean){for(let j=0;j<5;j++){const xx=x+j*.5,h=1+rand()*2;branchMesh([xx,0,z],[xx,h,z],.15,.10,colors[j]);branchMesh([xx,h*.5,z],[xx+.65,h+.3,z+.3],.10,.03,colors[j]);}const y=3+rand()*3;ellipsoid(x,y,z+4,1.1,.6,.35,gold,10);tri([x+1,y,z+4],[x+2,y+.65,z+4],[x+2,y-.65,z+4],pink);ellipsoid(x-.65,y+.15,z+3.7,.12,.12,.12,[.10,.17,.24],6);for(let j=0;j<4;j++)ellipsoid(x+.4*j,y+j*.65,z+2,.13,.13,.13,cyan,6);}
 if(magic){house(x,z,4.5,5,3.2,colors[Math.floor(rand()*6)],true);branchMesh([x+2.25,3.2,z+2.5],[x+2.25,6.5,z+2.5],3,.03,purple);tree(x+side*5,z+5,1.2);branchMesh([x,0,z-2],[x,2.4,z-2],.08,.06,wood);ellipsoid(x,2.5,z-2,.35,.45,.35,gold,8);flowersAt(x,z-3);}
 if(space){const y=4+rand()*5;ellipsoid(x,y,z,2.5,2.5,2.5,colors[Math.floor(rand()*6)],14);for(let j=0;j<24;j++){const a=j*6.283/24,b=(j+1)*6.283/24;quad([x+3*Math.cos(a),y,z+3*Math.sin(a)],[x+4*Math.cos(a),y,z+4*Math.sin(a)],[x+4*Math.cos(b),y,z+4*Math.sin(b)],[x+3*Math.cos(b),y,z+3*Math.sin(b)],gold);}if(z%24===10){branchMesh([x,0,z+6],[x,5,z+6],.8,.8,white);branchMesh([x,5,z+6],[x,7,z+6],.8,.02,pink);ellipsoid(x,3.7,z+5.25,.42,.42,.12,cyan,8);}}
 }
 if(space){for(let i=0;i<150;i++)ellipsoid(-70+rand()*140,12+rand()*35,20+rand()*220,.10,.10,.10,white,5);}
 }else if(urban){
 const stone:V=[.86,.75,.57],blue:V=[.22,.70,.84];
 for(let z=-20;z<239;z++){strip(z,-5,5,alpine?[.77,.73,.63]:stone,.11);strip(z,-3.5,3.5,arabian?[.78,.61,.43]:[.39,.44,.48],.13);if(arabian){for(let j=0;j<7;j++)strip(z,-3.5+j,.04-3.5+j,[.64,.49,.34],.14);}else if(z%8<4)strip(z,-.06,.06,white,.15);}
 for(let z=10;z<230;z+=16){const x=road(z);
 if(coastal){house(x-13,z,6,8,4+rand()*3,colors[Math.floor(rand()*6)],true);tree(x-6.5,z+3,.8);flowersAt(x-6,z);block(x+6,z,1,13,.4,white);if(z%32===10){block(13,z,15,3,.35,wood);for(let j=0;j<3;j++){const bx=18+j*5;ellipsoid(bx,.25,z+5,.7,.3,2.1,colors[j],10);branchMesh([bx,.3,z+5],[bx,3.5,z+5],.05,.04,wood);tri([bx,3.4,z+5],[bx,.7,z+5],[bx,.7,z+7],white);}}}
 if(alpine){for(const side of [-1,1]){const xx=x+side*10-(side<0?6:0);house(xx,z,6,7,3.4,side<0?[.94,.83,.65]:[.77,.54,.32],true);block(xx,z-.35,6,.35,.22,wood,2.7);for(let j=0;j<5;j++)block(xx+j*1.2,z-.42,.13,.13,.65,wood,2.8);flowersAt(xx+2,z-2);for(let j=0;j<3;j++){const tx=x+side*(16+j*4);branchMesh([tx,0,z+j*2],[tx,5,z+j*2],.17,.05,wood);for(let k=0;k<4;k++)branchMesh([tx,1+k,z+j*2],[tx,3+k,z+j*2],1.3-k*.23,.02,[.19,.48,.28]);}}}
 if(arabian){for(const side of [-1,1]){const xx=x+side*7-(side<0?5:0);house(xx,z,5,9,4+rand()*2,[.93,.76,.52],false);awning(xx+.2,z-.3,4.6);for(let j=0;j<3;j++){block(xx+j*1.5,z-.9,1.1,.65,.65,wood);ellipsoid(xx+.5+j*1.5,.8,z-.7,.45,.3,.4,colors[j],7);}branchMesh([x+side*5.7,0,z+3],[x+side*5.7,2.8,z+3],.07,.06,wood);ellipsoid(x+side*5.7,2.7,z+3,.22,.35,.22,[1,.78,.26],8);}}
 if(future){for(const side of [-1,1]){const xx=x+side*12;const h=9+rand()*9;branchMesh([xx,0,z],[xx,h,z],3.2,2.2,[.70,.88,.94]);for(let j=1;j<h;j+=1.6)branchMesh([xx,j,z],[xx,j+.35,z],3.15-j/h*.9,3.15-j/h*.9,[.24,.60,.78]);ellipsoid(xx,h,z,2.3,.65,2.3,white,12);for(let j=0;j<3;j++)ellipsoid(xx+(j-1)*1.1,h+.65,z,.8,.6,.8,[.36,.77,.39],8);tree(x+side*6.5,z+4,.75);flowersAt(x+side*6,z+1);}block(x+8,z,.7,.7,5.8,white);}
 }
 if(coastal){slab(15,-20,65,260,.09,blue);for(let z=0;z<230;z+=3)slab(16+rand()*30,z,2+rand()*3,.13,.10,[.72,.93,.96]);}
 if(alpine){for(let i=0;i<18;i++){const x=(i%2?1:-1)*(35+rand()*20),z=20+i*13,h=14+rand()*12;branchMesh([x,0,z],[x,h,z],15,3,[.53,.66,.69]);branchMesh([x,h,z],[x,h+7,z],3,.02,white);}}
 if(arabian){for(const z of [30,90,150]){const x=road(z);for(let j=0;j<12;j++){const a=j*Math.PI/12,b=(j+1)*Math.PI/12;branchMesh([x+5*Math.cos(a),5*Math.sin(a),z],[x+5*Math.cos(b),5*Math.sin(b),z],.55,.55,stone);}}}
 if(future){for(let z=-20;z<239;z++){block(road(z)+7.5,z,2,1, .35,[.74,.85,.90],5.5);block(road(z)+8.3,z,.3,1,.15,[.26,.54,.71],5.85);}for(const z of [25,85,145]){const x=road(z)+8.5;ellipsoid(x,6.45,z,.85,.65,3.5,white,12);ellipsoid(x,6.65,z,.72,.38,2.8,blue,12);}}
 }else if(city){
 for(let z=0;z<230;z+=32){slab(-65,z,130,5,.11,[.40,.45,.49]);for(let j=0;j<8;j++)slab(road(z)-3.5+j*.9,z+5,.48,1.8,.12,white);}
 for(let z=10;z<225;z+=32)for(const side of [-1,1]){const x=road(z)+side*10-(side<0?6:0);if(z%64===10&&side===1){slab(x-2,z,12,16,.04,[.88,.78,.60]);ellipsoid(x+4,.25,z+7,3,.3,3,[.91,.86,.73],14);ellipsoid(x+4,.48,z+7,2.5,.15,2.5,[.25,.78,.89],14);branchMesh([x+4,.4,z+7],[x+4,2.4,z+7],.15,.06,[.63,.91,1]);for(let j=0;j<4;j++)flowersAt(x+j*2,z+2);continue;}for(let j=0;j<2;j++){const xx=x+side*j*10,h=4+rand()*5;house(xx,z,6,9,h,colors[(Math.floor(z/32)+j+(side===1?2:0))%6],j===0);}}
 for(let z=9;z<225;z+=32){const x=road(z)+8;bench(x,z+3);hedge(x+1,z+13,7);for(let j=0;j<4;j++)flowersAt(x+j*.65,z+12);}
 for(let z=8;z<225;z+=8)for(const side of [-1,1]){if(z%32<7)continue;const x=road(z)+side*6.5;tree(x,z,.75+rand()*.25);flowersAt(x,z+2);if(z%16===8){branchMesh([x,0,z+3],[x,3.5,z+3],.08,.06,[.31,.43,.46]);ellipsoid(x,3.5,z+3,.32,.22,.32,white,7);}}
 }else{
 slab(15,-20,13,260,.07,[.20,.71,.79]);for(let z=-10;z<235;z+=3){slab(15,z,.55,2,.09,[.65,.91,.85]);slab(27.5,z,.5,2,.09,[.65,.91,.85]);if(z%9===0)slab(17+rand()*8,z,1.7,.13,.09,[.69,.93,.92]);}
 for(let z=8;z<230;z+=22){for(let j=0;j<10;j++){const x=-42+j*3;slab(x,z,2.4,17,.06,[.29+rand()*.18,.67+rand()*.2,.18]);for(let k=0;k<8;k++)for(let m=0;m<2;m++){const xx=x+.6+m,zz=z+1+k*2;tri([xx-.25,.07,zz],[xx,.65,zz],[xx+.25,.07,zz],[.42,.81,.23]);}}const x=road(z)+7;house(x,z,4.5,5,3.2,colors[Math.floor(rand()*6)],false);block(x-.4,z-1,5.3,.25,.65,white);flowersAt(x,z-2);if(z%44===8)house(-12,z+7,5,6,3.8,colors[2],true);}
 for(let z=12;z<230;z+=10){const x=road(z)-6.5,h=4+rand()*2;branchMesh([x,0,z],[x+.3,h,z],.20,.10,wood);for(let j=0;j<9;j++){const t=j*6.283/9,dx=Math.cos(t),dz=Math.sin(t);quad([x+.3,h,z],[x+.3+dx*1.2-dz*.45,h+.65,z+dz*1.2+dx*.45],[x+.3+dx*2.7,h-.65,z+dz*2.7],[x+.3+dx*1.2+dz*.45,h+.65,z+dz*1.2-dx*.45],[.20,.65+j*.018,.23]);}flowersAt(x,z+2);}
 for(let z=14;z<225;z+=22){const x=road(z)-8;for(let j=0;j<7;j++){block(x,z+j*.65,.12,.12,.7,wood);if(j<6)block(x,z+j*.65,.09,.65,.09,wood,.42);}tree(x-2,z+3,.9);for(let j=0;j<5;j++)flowersAt(x-1,z+j*.8);}
 for(let z=20;z<225;z+=36){const x=21;const hull:V=[.67,.36,.18];ellipsoid(x,.16,z,.75,.24,2.2,hull,10);ellipsoid(x,.32,z,.53,.12,1.7,[.92,.72,.43],10);branchMesh([x,.35,z],[x,3.3,z],.045,.035,wood);tri([x,3.2,z],[x,.7,z],[x,.7,z+1.7],white);}
 for(const z of [35,100,165]){block(13,z,17,3,.35,[.78,.57,.32],.12);for(let j=0;j<9;j++)for(const side of [0,1])block(13+j*2,z+side*2.8,.12,.12,.8,wood,.47);for(const side of [0,1])block(13,z+side*2.8,17,.12,.12,wood,1.15);}
 }
 for(let i=0;i<12;i++){const x=-65+rand()*130,z=35+rand()*180,y=18+rand()*9;for(let j=0;j<4;j++)ellipsoid(x+j*2.5,y+rand(),z,3.5,1.5,2,[1,1,.98],8);}
 }else if(flowers){
 const palette:V[]=[[.95,.35,.53],[.99,.75,.16],[.64,.35,.86],[.98,.88,.83],[.96,.48,.24]];
 for(let z=-20;z<239;z++){strip(z,-3.2,3.2,[.67,.51,.39]);strip(z,-2.75,2.75,[.88,.75,.62],.08);if(z%2===0)strip(z,-2.75,2.75,[.77,.64,.52],.09);for(const side of [-1,1])strip(z,side*2.95-.12,side*2.95+.12,[.91,.85,.73],.12);}
 const bloom=(x:number,z:number,s:number,col:V)=>{const y=height(x,z),h=y+s*2.4;branchMesh([x,y,z],[x,h,z],s*.075,s*.045,[.24,.52,.18]);for(const side of [-1,1]){tri([x,y+s*.65,z],[x+side*s*.85,y+s*1.25,z+.15*s],[x,y+s*1.4,z],[.30,.63,.22]);}for(let j=0;j<6;j++){const t=j*6.283/6;ellipsoid(x+Math.cos(t)*s*.55,h,z+Math.sin(t)*s*.55,s*.48,s*.17,s*.48,col,5);}ellipsoid(x,h+.12*s,z,s*.32,s*.22,s*.32,[.96,.65,.13],6);};
 for(let i=0;i<220;i++){const z=rand()*230,side=rand()<.5?-1:1,offset=3.8+rand()*12;if(side===1&&[30,90,150].some(t=>Math.abs(z-t)<7)&&offset>6)continue;const col=palette[Math.floor(rand()*palette.length)];for(let j=0;j<5;j++){const t=z+(rand()-.5)*2,x=road(t)+side*(offset+rand()*1.4);bloom(x,t,.13+rand()*.30,col);}}
 for(let i=0;i<42;i++){const z=6+i*5.2,side=i%2?1:-1;bloom(road(z)+side*4.5,z,.65+rand()*.65,palette[i%5]);}
 for(const z of [30,90,150]){const x=road(z)+10,y=height(x,z)+.15;ellipsoid(x,y,z,5,.14,6,[.22,.67,.74],16);for(let j=0;j<12;j++){const t=j*6.283/12;ellipsoid(x+Math.cos(t)*5,y,z+Math.sin(t)*6,.8,.4,.8,[.67,.66,.55],7);}for(let j=0;j<5;j++){const t=j*1.3;ellipsoid(x+Math.cos(t)*2,y+.18,z+Math.sin(t)*2,.55,.07,.42,[.28,.60,.24],7);}}
 for(let i=0;i<55;i++){const z=rand()*230,x=road(z)-(14+rand()*15),y=height(x,z),s=.7+rand();branchMesh([x,y,z],[x,y+3*s,z],.17*s,.07*s,[.48,.31,.19]);for(let j=0;j<4;j++)ellipsoid(x+(rand()-.5)*s,y+3*s+rand()*s,z+(rand()-.5)*s,s,s*.8,s,[.70+rand()*.2,.38+rand()*.2,.57],7);}
 }else if(desert||snow){
 for(let z=-20;z<239;z++){strip(z,-3.5,3.5,desert?[.70,.46,.23]:[.83,.90,.95]);strip(z,-2.9,2.9,desert?[.94-rand()*.04,.73,.43]:[.38,.46,.53],.09);if(snow){for(const side of [-1,1])strip(z,side*2.75-.07,side*2.75+.07,[.91,.95,.97],.12);if(z%8<3)strip(z,-.06,.06,[.97,.88,.53],.12);}}
 if(desert){
 for(let i=0;i<95;i++){const z=rand()*235,x=road(z)+(rand()<.5?-1:1)*(7+rand()*30),y=height(x,z),s=1+rand()*3;for(let j=0;j<3;j++)branchMesh([x,y+j*s*.75,z],[x+.2*s,y+(j+1)*s*.75,z],s*(1-j*.19),s*(.88-j*.19),[.63+j*.055,.36+j*.045,.19+j*.03]);}
 for(const z of [24,82,145]){const x=road(z),y=height(x,z);for(let j=0;j<12;j++){const a=j*Math.PI/12,b=(j+1)*Math.PI/12;branchMesh([x+5.8*Math.cos(a),y+6.5*Math.sin(a),z],[x+5.8*Math.cos(b),y+6.5*Math.sin(b),z],1.15,1.15,[.72,.43,.23]);}}
 for(let i=0;i<90;i++){const z=rand()*230,x=road(z)+(rand()<.5?-1:1)*(4.6+rand()*10),y=height(x,z),s=.5+rand();branchMesh([x,y,z],[x,y+2*s,z],.16*s,.13*s,[.25,.48,.24]);for(const side of [-1,1]){branchMesh([x,y+.8*s,z],[x+side*.55*s,y+1.15*s,z],.1*s,.09*s,[.28,.52,.25]);branchMesh([x+side*.55*s,y+1.15*s,z],[x+side*.55*s,y+1.65*s,z],.09*s,.07*s,[.28,.52,.25]);}}
 }else{
 for(let i=0;i<100;i++){const z=rand()*240,x=road(z)+(rand()<.5?-1:1)*(15+rand()*48),y=height(x,z),s=4+rand()*10;branchMesh([x,y-2,z],[x,y+s,z],s*.8,s*.28,[.49,.59,.68]);branchMesh([x,y+s,z],[x+.5,y+s*1.65,z],s*.28,.02,[.94,.97,1]);}
 for(let i=0;i<150;i++){const z=rand()*235,x=road(z)+(rand()<.5?-1:1)*(5+rand()*15),y=height(x,z),s=.65+rand()*1.2;branchMesh([x,y,z],[x,y+5*s,z],.16*s,.06*s,[.35,.27,.19]);for(let j=0;j<4;j++){const h=y+(1+j*.95)*s,r=(1.5-j*.25)*s;branchMesh([x,h,z],[x,h+2*s,z],r,.02,[.18,.36,.34]);branchMesh([x,h+.45*s,z],[x,h+2.1*s,z],r*.78,.02,[.91,.96,.98]);}}
 for(let z=0;z<220;z+=3){const side=1,x=road(z)+side*3.3,y=height(road(z),z);branchMesh([x,y,z],[x,y+.65,z],.07,.07,[.45,.53,.59]);branchMesh([x,y+.55,z],[road(z+3)+side*3.3,height(road(z+3),z+3)+.55,z+3],.06,.06,[.65,.72,.77]);}
 }
 }else if(island){
 for(let z=-20;z<239;z++){const bridge=(z>=32&&z<48)||(z>=105&&z<122);strip(z,-3.1,3.1,bridge?[.55,.34,.17]:[.91,.78,.51],.06);strip(z,-2.65,2.65,bridge?[.72,.49,.27]:[.48,.51,.49],.10);if(bridge){strip(z,-2.65,2.65,[.42,.27,.14],.115);strip(z,-2.65,2.65,[.72,.49,.27],.13);for(const side of [-1,1]){const x=road(z)+side*2.9,y=height(road(z),z);branchMesh([x,y,z],[x,y+.8,z],.07,.07,[.42,.27,.14]);branchMesh([x,y+.7,z],[road(z+1)+side*2.9,height(road(z+1),z+1)+.7,z+1],.06,.06,[.54,.35,.19]);}}else if(z%8<3)strip(z,-.06,.06,[.97,.91,.68],.12);}
 for(let z=-20;z<240;z+=2){const a=road(z)+7,b=road(z+2)+7;quad([a,-.25,z],[b,-.25,z+2],[100,-.25,z+2],[100,-.25,z],[.12,.65+rand()*.05,.70]);quad([a,-.23,z],[b,-.23,z+2],[b+1,-.23,z+2],[a+1,-.23,z],[.67,.91,.86]);}
 for(let i=0;i<125;i++){const z=rand()*235,x=road(z)-(5+rand()*22),y=height(x,z),s=.75+rand()*.85,lean=(rand()-.5)*2*s;const top:V=[x+lean,y+5.7*s,z];branchMesh([x,y,z],[x+lean*.35,y+2.8*s,z],.23*s,.16*s,[.48,.32,.17]);branchMesh([x+lean*.35,y+2.8*s,z],top,.16*s,.11*s,[.56,.39,.21]);for(let j=0;j<8;j++){const t=j*6.283/8,dx=Math.cos(t),dz=Math.sin(t);const mid:V=[top[0]+dx*1.4*s,top[1]+.65*s,z+dz*1.4*s],end:V=[top[0]+dx*3*s,top[1]-.65*s,z+dz*3*s];const col:V=[.13,.45+rand()*.15,.22];quad(top,[mid[0]-dz*.45*s,mid[1],mid[2]+dx*.45*s],end,[mid[0]+dz*.45*s,mid[1],mid[2]-dx*.45*s],col);}}
 for(let i=0;i<80;i++){const z=rand()*230,x=road(z)-4-rand()*12,y=height(x,z),s=.2+rand()*.6;ellipsoid(x,y+s*.4,z,s,s*.55,s*.8,[.36,.46,.29],7);}
 for(let i=0;i<8;i++){const z=40+i*27,x=road(z)+35+rand()*25;ellipsoid(x,-1,z,8+rand()*5,3+rand()*2,9,[.77,.67,.42],10);ellipsoid(x,1,z,6,2,7,[.36,.61,.30],10);}
 }else if(forest){
 const creek=(z:number)=>Math.abs(z-23)<3||Math.abs(z-85)<3||Math.abs(z-145)<3;
 for(let z=-20;z<239;z++){if(creek(z)){strip(z,-2.5,2.5,[.49,.30,.15],.18);strip(z,-2.45,2.45,[.65,.43,.24],.20);strip(z,-2.5,-2.32,[.32,.20,.10],.24);strip(z,2.32,2.5,[.32,.20,.10],.24);}else{strip(z,-2.6,2.6,[.43,.32,.19]);strip(z,-2.15,2.15,[.62+rand()*.05,.46,.29],.08);}}
 for(const z of [23,85,145]){for(let x=-28;x<28;x+=2){const y=height(road(z),z)-.04;quad([x,y,z-3],[x,y,z+3],[x+2,y,z+3],[x+2,y,z-3],[.22,.57,.59]);}for(let j=-3;j<=3;j++){const t=z+j;for(const side of [-1,1]){const x=road(t)+side*2.5,y=height(road(t),t);branchMesh([x,y,z+j],[x,y+.85,z+j],.08,.08,[.38,.24,.12]);if(j<3)branchMesh([x,y+.75,t],[road(t+1)+side*2.5,height(road(t+1),t+1)+.75,t+1],.065,.065,[.49,.31,.16]);}}}
 for(let i=0;i<420;i++){const z=rand()*235;if(creek(z))continue;const x=road(z)+(rand()<.5?-1:1)*(4.1+rand()*30),y=height(x,z),s=.75+rand()*1.2;branchMesh([x,y,z],[x,y+8*s,z],.24*s,.07*s,[.32,.22,.13]);for(let j=0;j<5;j++){const h=y+(2.6+j*1.05)*s,r=(2.1-j*.30)*s;branchMesh([x,h,z],[x,h+2.5*s,z],r,.02,[.12+j*.015,.32+rand()*.12,.15]);}}
 for(let i=0;i<230;i++){const z=rand()*230;if(creek(z))continue;const x=road(z)+(rand()<.5?-1:1)*(3+rand()*8),y=height(x,z),s=.15+rand()*.5;if(i%4===0)ellipsoid(x,y+s*.25,z,s,s*.5,s*.8,[.36,.40,.32],7);else for(let j=0;j<7;j++){const t=j*6.283/7;tri([x,y,z],[x+Math.cos(t)*s,y+s*.8,z+Math.sin(t)*s],[x+Math.cos(t+.3)*s,y+s*.35,z+Math.sin(t+.3)*s],[.28,.52,.18]);}}
 }else{
 for(let i=0;i<185;i++){const z=rand()*235,x=road(z)+(rand()<.5?-1:1)*(8+rand()*48),y=height(x,z),s=.75+rand()*1.55;const top:V=[x+.18*s,y+2.7*s,z];branchMesh([x,y-.1,z],top,.22*s,.065*s,[.38,.25,.14]);const green:V=[.17+rand()*.08,.40+rand()*.14,.13+rand()*.07];for(let j=0;j<5;j++){const t=j*2.4+rand()*.6,reach=(.65+rand()*.65)*s;const end:V=[x+Math.cos(t)*reach,y+(2.1+rand()*1.15)*s,z+Math.sin(t)*reach];branchMesh([x,y+(1.1+j*.17)*s,z],end,.09*s,.025*s,[.39,.27,.15]);for(let k=0;k<3;k++){const m=.65+rand()*.35,shade=.85+rand()*.3;ellipsoid(end[0]+(rand()-.5)*s,end[1]+rand()*.6*s,end[2]+(rand()-.5)*s,m*s,(.65+rand()*.35)*s,m*s,[green[0]*shade,green[1]*shade,green[2]*shade],7);}}}
 for(let i=0;i<105;i++){const z=rand()*220,x=road(z)+(rand()<.5?-1:1)*(6+rand()*18),y=height(x,z);const s=.25+rand()*.45;ellipsoid(x,y+s*.5,z,s*1.4,s,s,[.25,.48+rand()*.12,.18],7);}
 for(let i=0;i<220;i++){const z0=rand()*225,side=rand()<.5?-1:1,offset=5.4+rand()*12;const flower=i%4===0;const palette:V[]=[[.96,.78,.22],[.94,.88,.76],[.72,.43,.73],[.94,.47,.49]];const petal=palette[i%4];for(let j=0;j<18;j++){const z=z0+(rand()-.5)*3,x=road(z)+side*(offset+rand()*1.7),y=height(x,z),s=.09+rand()*.23;const lean=(rand()-.5)*s;const shade=.8+rand()*.35;tri([x-s*.23,y,z],[x+lean,y+s*2.5,z+.06],[x+s*.23,y,z],[.23*shade,.49*shade,.15*shade]);tri([x,y,z-s*.23],[x+lean,y+s*2.5,z+.06],[x,y,z+s*.23],[.32*shade,.59*shade,.19*shade]);if(flower&&j%3===0){const h=s*2.5;for(let k=0;k<5;k++){const t=k*6.283/5;ellipsoid(x+lean+Math.cos(t)*s*.28,y+h,z+.06+Math.sin(t)*s*.28,s*.23,s*.10,s*.23,petal,5);}ellipsoid(x+lean,y+h+.02,z+.06,s*.16,s*.12,s*.16,[.94,.68,.13],5);}}}
 for(let i=0;i<14;i++){const x=-130+i*20,z=185+rand()*35;ellipsoid(x,4,z,25,15+rand()*20,24,[.35,.54,.48]);}
 for(let i=0;i<13;i++){const x=-100+rand()*200,z=45+rand()*170,y=26+rand()*15;for(let j=0;j<4;j++)ellipsoid(x+j*3,y+rand()*2,z,5,2.1,3,[1,1,.98]);}
 }
 // Structural meshes follow the exact deck used by the road and camera.
 const timber:V=[.57,.35,.20],stone:V=[.65,.60,.51],metal:V=[.70,.81,.87];
 const material:V=forest||nile||island||dino?timber:future||space||ocean?metal:candy?[.96,.42,.67]:magic?[.63,.40,.84]:stone;
 const edge=route.width;
 const point=(z:number,x:number,y:number):V=>[road(z)+x,deck(z)+y,z];
 for(const center of route.bridges){
 const from=center-route.span,to=center+route.span;
 for(let z=from;z<to;z++){
 for(const side of [-1,1]){
 const x=side*edge;
 quad(point(z,x,-.45),point(z+1,x,-.45),point(z+1,x,.04),point(z,x,.04),material);
 branchMesh(point(z,x,1.05),point(z+1,x,1.05),.075,.075,material);
 if((z-from)%2===0)branchMesh(point(z,x,.08),point(z,x,1.05),.09,.07,material);
 }
 if((z-from)%5===0&&!sky&&!space){for(const side of [-1,1]){const x=road(z)+side*(edge-.5);branchMesh([x,height(x,z)-.3,z],point(z,side*(edge-.5),-.12),.36,.28,material);}}
 if(forest||island||nile||dino)strip(z,-edge+.2,edge-.2,[.67,.47,.29],.19);
 if(candy){for(let j=0;j<6;j++)strip(z,-edge+j*edge/3,-edge+(j+1)*edge/3,[[1,.35,.53],[1,.65,.25],[1,.86,.30],[.35,.81,.49],[.34,.70,.98],[.70,.45,.92]][j] as V,.19);}
 }
 }
 for(const center of route.tunnels){
 const radius=edge+.55,roof=5.5,from=center-route.span,to=center+route.span;
 const shell:V=ocean?[.33,.72,.83]:space?[.43,.51,.70]:candy?[.63,.34,.22]:magic?[.48,.31,.65]:snow?[.72,.82,.89]:material;
 const arch=(z:number,a:number):V=>point(z,Math.cos(a)*radius,.15+Math.sin(a)*roof);
 for(let z=from;z<to;z++){
 for(let j=0;j<16;j++){const a=j*Math.PI/16,b=(j+1)*Math.PI/16;
 if(!ocean&&!(future&&j%4===1))quad(arch(z,a),arch(z+1,a),arch(z+1,b),arch(z,b),shell);
 if((z-from)%3===0)branchMesh(arch(z,a),arch(z,b),.13,.13,metal);
 }
 if((z-from)%4===0)for(const side of [-1,1])ellipsoid(road(z)+side*(radius*.78),deck(z)+3.3,z,.18,.16,.42,[1,.93,.65],6);
 }
 }
 for(let z=0;z<length;z+=20){for(const side of [-1,1]){const x=road(z)+side*(route.width+.8),y=height(x,z);branchMesh([x,y,z],[x,y+5,z],.085,.065,[.55,.59,.64]);branchMesh([x,y+5,z],[x-side*.8,y+5,z],.065,.05,[.55,.59,.64]);ellipsoid(x-side*.8,y+4.95,z,.32,.13,.22,[1,1,.83],8);}}for(let z=0;z<length;z++){const absolute=offset+z;if(absolute%RUSH_CONFIG.lapLength===4||absolute%RUSH_CONFIG.lapLength===5){for(let j=0;j<12;j++)strip(z,-route.width+j*route.width/6,-route.width+(j+1)*route.width/6,(j+absolute)%2?[1,1,1]:[.025,.025,.035],.32);}}
 for(let z=0;z<length;z++){if((offset+z)%RUSH_CONFIG.lapLength!==4)continue;for(const side of [-1,1]){const x=road(z)+side*(route.width+.35),y=deck(z);branchMesh([x,y,z],[x,y+2.6,z],.09,.09,[.94,.94,.94]);for(let j=0;j<4;j++)for(let k=0;k<3;k++)quad([x,y+1.7+j*.22,z+k*.25],[x,y+1.7+(j+1)*.22,z+k*.25],[x,y+1.7+(j+1)*.22,z+(k+1)*.25],[x,y+1.7+j*.22,z+(k+1)*.25],(j+k)%2?[1,1,1]:[.03,.03,.04]);}}
 const buffer=gl.createBuffer()!;gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);chunks.set(index,{buffer,count:data.length/9});data.length=0;};
 buildChunk(0);
 gl.enable(gl.DEPTH_TEST);gl.clearColor(space?.07:ocean?.12:forest?.62:.47,space?.10:ocean?.48:forest?.78:.75,space?.23:ocean?.72:forest?.72:.91,1);
 const view=gl.getUniformLocation(program,'view'),eye=gl.getUniformLocation(program,'eye'),aspect=gl.getUniformLocation(program,'aspect');
 let frame=0,start=0,last=0,distance=0,velocity=0,elapsed=0,peak=0,lastHud=-1,ready=0;
 // Advance the race simulation before rendering each frame.
 function updateRace(now: number, dt: number) {
   if (throttle.current && !paused.current && !started.current && ready === 0) {
     ready = 3;
   }

   if (ready > 0 && !paused.current) {
     ready = Math.max(0, ready - dt);
     if (ready === 0) started.current = true;
   }

   const raceDistance = RUSH_CONFIG.lapLength * RUSH_CONFIG.laps;
   const active = started.current && !paused.current
     && elapsed < durationSeconds && distance < raceDistance;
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
   }

   const done = elapsed >= durationSeconds || distance >= raceDistance;
   if (done) {
     velocity = 0;
     throttle.current = false;
   }

   if (!preview && (now - lastHud > 100 || lastHud < 0)) {
     lastHud = now;
     setCountdown(ready > 0 ? Math.ceil(ready) : null);
     speedAudio.current = velocity;
     setPrecip(space || ocean || desert ? 0 : Math.max(0, Math.sin(((now - start) / 1000 - 25) / 17)) * .8);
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
   const dt = Math.min(.1, (now - last) / 1000);
   last = now;
   updateRace(now, dt);

   // Camera and visible terrain chunks.
   const z=preview?Math.max(4,(route.bridges[0]??route.tunnels[0]??25)-route.span-8):4+distance;if(!preview){const index=Math.floor(z/length);if(!chunks.has(index))buildChunk(index);if(z%length>length-155&&!chunks.has(index+1))buildChunk(index+1);for(const [k,v] of chunks)if(k<index-1){gl.deleteBuffer(v.buffer);chunks.delete(k);}}const cz=z+ (preview?0:5.8);const e:V=[road(z),deck(z)+(preview?(city||nile?2.65:3.3):4.2),z];const target:V=[road(z+15),deck(z+15)+(preview?1:.55),z+15];const back=unit(sub(e,target)),right=unit(cross([0,1,0],back)),up=cross(back,right);const dpr=Math.min(devicePixelRatio,1.5),w=preview?480:Math.max(1,Math.round(canvas.clientWidth*dpr)),h=preview?260:Math.max(1,Math.round(canvas.clientHeight*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 const seconds=preview?0:(now-start)/1000,weather=preview||space||ocean||desert?0:Math.max(0,Math.sin((seconds-25)/17))*.8,phase=seconds/180*6.2831853+1.0;
 const sun:V=unit([Math.cos(phase)*.8,Math.sin(phase),.42]);
 const day=space?.18:ocean?.65:Math.max(0,Math.min(1,(sun[1]+.12)/.40));
 const twilight=Math.max(0,1-Math.abs(sun[1])/.30);
 const horizon:V=ocean?[.13,.48,.62]:space?[.045,.055,.15]:[.13+.575*day+.22*twilight,.18+.645*day+.07*twilight,.32+.57*day-.03*twilight];
 gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.useProgram(skyProgram);gl.bindBuffer(gl.ARRAY_BUFFER,skyBuffer);
 const pos=gl.getAttribLocation(skyProgram,'pos');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
 for(const [name,v] of [['rightDir',right],['upDir',up],['backDir',back],['sunDir',sun],['horizon',horizon]] as [string,V][])gl.uniform3fv(gl.getUniformLocation(skyProgram,name),v);
 for(const [name,v] of [['aspect',w/h],['clock',seconds],['daylight',day],['mode',ocean?2:space?1:0],['weather',weather]] as [string,number][])gl.uniform1f(gl.getUniformLocation(skyProgram,name),v);
 gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.disableVertexAttribArray(pos);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);
 gl.useProgram(program);
 gl.uniform3fv(gl.getUniformLocation(program,'sunDir'),sun[1]>0?sun:unit([-sun[0],-sun[1],-sun[2]]));gl.uniform1f(gl.getUniformLocation(program,'daylight'),day);gl.uniform1f(gl.getUniformLocation(program,'weather'),weather);gl.uniform1f(gl.getUniformLocation(program,'clock'),seconds);gl.uniform3fv(gl.getUniformLocation(program,'horizon'),horizon);
 gl.uniformMatrix4fv(view,false,new Float32Array([right[0],up[0],back[0],0,right[1],up[1],back[1],0,right[2],up[2],back[2],0,-dot(right,e),-dot(up,e),-dot(back,e),1]));gl.uniform3fv(eye,e);gl.uniform1f(aspect,w/h);gl.uniform1f(gl.getUniformLocation(program,'zoom'),1.65-.16*velocity/RUSH_CONFIG.maxSpeed);for(const chunk of chunks.values()){gl.bindBuffer(gl.ARRAY_BUFFER,chunk.buffer);for(const [i,name] of ['p','n','c'].entries()){const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,36,i*12);}gl.drawArrays(gl.TRIANGLES,0,chunk.count);}if(!preview){
 const forward=unit([road(cz+.5)-road(cz-.5),deck(cz+.5)-deck(cz-.5),1]),side=unit(cross([0,1,0],forward)),vertical=cross(forward,side),base:V=[road(cz),deck(cz)+.12,cz];let at=0;
 const emit=(data:number[],wheel=-1)=>{const angle=distance/.37,cs=Math.cos(angle),sn=Math.sin(angle);for(let i=0;i<data.length;i+=9){let [x,y,z,nx,ny,nz]=data.slice(i,i+6);if(wheel>=0){const yy=y*cs-z*sn,zz=y*sn+z*cs,nn=ny*cs-nz*sn;nz=ny*sn+nz*cs;ny=nn;x+=(wheel%2?1:-1)*.91;y=yy+.37;z=zz+(wheel<2?-1.23:1.23);}for(let k=0;k<3;k++)carFrame[at++]=base[k]+side[k]*x+vertical[k]*y+forward[k]*z;for(let k=0;k<3;k++)carFrame[at++]=side[k]*nx+vertical[k]*ny+forward[k]*nz;carFrame[at++]=data[i+6];carFrame[at++]=data[i+7];carFrame[at++]=data[i+8];}};
 emit(carData);wheelData.forEach((w,i)=>emit(w,i));gl.bindBuffer(gl.ARRAY_BUFFER,carBuffer);gl.bufferData(gl.ARRAY_BUFFER,carFrame,gl.DYNAMIC_DRAW);for(const [i,name] of ['p','n','c'].entries()){const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,36,i*12);}gl.drawArrays(gl.TRIANGLES,0,carFrame.length/9);frame=requestAnimationFrame(draw);}};
 dispose=()=>{cancelAnimationFrame(frame);for(const chunk of chunks.values())gl.deleteBuffer(chunk.buffer);chunks.clear();gl.deleteBuffer(carBuffer);gl.deleteBuffer(skyBuffer);gl.deleteProgram(skyProgram);gl.deleteShader(skyVS);gl.deleteShader(skyFS);gl.deleteProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);if(preview)gl.getExtension('WEBGL_lose_context')?.loseContext();};
 if(preview){try{draw(performance.now());const image=canvas.toDataURL('image/webp',.86);previewCache.set(world,image);if(!cancelled)setSnapshot(image);}finally{dispose();dispose=()=>{};}}else frame=requestAnimationFrame(draw);
 };
 if(preview){previewQueue=previewQueue.catch(()=>{}).then(()=>new Promise<void>(resolve=>{requestAnimationFrame(()=>{try{render();}catch(error){console.warn('Preview unavailable',world,error);}finally{resolve();}});}));}else render();
 return()=>{cancelled=true;dispose();};
 },[world,preview,round,durationSeconds]);
 useEffect(()=>{const key=(e:KeyboardEvent)=>{if(!preview&&e.key==='Escape')onExit();};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[onExit,preview]);
 useEffect(()=>{try{setBest(Number(localStorage.getItem('rush-best-'+world)||0));}catch{}},[world]);
 useEffect(()=>{if(!hud.done||preview)return;try{const key='rush-best-'+world;const value=Math.max(Number(localStorage.getItem(key)||0),Math.round(hud.distance));localStorage.setItem(key,String(value));setBest(value);}catch{}},[hud.done,hud.distance,world,preview]);
 const { unlockAudio } = useTrackAudio({
   preview, soundRef, speedAudio, throttle, brake, paused, countdown, hud,
 });

 if(preview&&snapshot)return <img src={snapshot} alt="" style={{width:'100%',height:'100%',objectFit:'cover',display:'block'}}/>;
 const glass={background:'#152c3b35',backdropFilter:'blur(5px)',border:'1px solid #ffffff66',borderRadius:14,color:'white',textShadow:'0 1px 3px #0008'};const restart=()=>{finished.current=false;speedAudio.current=0;previousLap.current=0;setCountdown(null);brake.current=false;setBraking(false);throttle.current=false;started.current=false;paused.current=false;setPressed(false);setPaused(false);setHud({time:durationSeconds,distance:0,speed:0,peak:0,done:false});setRound(n=>n+1);};const clock=Math.ceil(hud.time);
 return <><canvas ref={ref} aria-label={ar?'بيئة السباق':city?'Happy City environment':nile?'Nile Village environment':flowers?'Flower Paradise environment':desert?'Golden Desert environment':snow?'Snowy Mountains environment':island?'Tropical Island environment':forest?'Whispering Forest environment':'Green Valley environment'} style={preview?{width:'100%',height:'100%',display:'block'}:{position:'fixed',inset:0,width:'100%',height:'100%',zIndex:1000,display:'block',background:'#78bfe8'}} onDoubleClick={preview?undefined:onExit}/>{!preview&&precip>.15&&<div aria-hidden style={{position:'fixed',inset:0,zIndex:1001,pointerEvents:'none',opacity:precip*.55,overflow:'hidden'}}><style>{'@keyframes rushRain{from{transform:translateY(-20vh)}to{transform:translateY(120vh)}}'}</style>{Array.from({length:28},(_,i)=><span key={i} style={{position:'absolute',left:(i*37%100)+'%',top:'-15vh',width:snow?4:1,height:snow?4:22,borderRadius:4,background:'#e4f4ff',animation:'rushRain '+(snow?3+i%4:.65+i%4*.13)+'s linear infinite',animationDelay:-(i*.37)+'s'}}/>)}</div>}{!preview&&<div style={{position:'fixed',zIndex:1002,top:'max(12px, env(safe-area-inset-top))',left:12,right:12,display:'grid',gridTemplateColumns:'40px repeat(3,minmax(0,1fr)) 40px',gridTemplateRows:'40px 3px',alignItems:'stretch',gap:5,fontVariantNumeric:'tabular-nums',direction:ar?'rtl':'ltr'}}><button aria-label={sound?t("Mute sound"):t("Enable sound")} onClick={()=>{soundRef.current=!soundRef.current;setSound(soundRef.current);if(soundRef.current)unlockAudio();}} style={{...glass,appearance:'none',WebkitAppearance:'none',padding:0,width:'100%',height:'100%',minHeight:0,maxHeight:'100%',margin:0,boxSizing:'border-box',display:'grid',placeItems:'center'}}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/>{sound?<><path d="M15 9a4 4 0 0 1 0 6"/><path d="M18 6a8 8 0 0 1 0 12"/></>:<><path d="m16 9 6 6"/><path d="m22 9-6 6"/></>}</svg></button>{[[t("TIME"),String(Math.floor(clock/60)).padStart(2,'0')+':'+String(clock%60).padStart(2,'0')],[t("SPEED"),Math.round(hud.speed*3.6)+' '+km],[t("LAP"),Math.min(RUSH_CONFIG.laps,1+Math.floor(hud.distance/RUSH_CONFIG.lapLength))+'/'+RUSH_CONFIG.laps]].map(([label,value])=><div key={label} style={{...glass,padding:'0 2px',textAlign:'center',minWidth:0,height:'100%',minHeight:0,maxHeight:'100%',margin:0,boxSizing:'border-box',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:1,position:'relative'}}><div style={{fontSize:10,lineHeight:'11px',letterSpacing:ar?0:.4,whiteSpace:'nowrap'}}>{label}</div><strong style={{fontSize:14,lineHeight:'16px',whiteSpace:'nowrap',direction:'ltr'}}>{value}</strong>{label===t("TIME")&&<div style={{position:'absolute',bottom:3,left:6,right:6,height:2,background:'#ffffff33',borderRadius:2,overflow:'hidden'}}><div style={{height:2,width:(hud.time/durationSeconds*100)+'%',background:'white'}}/></div>}</div>)}<button style={{...glass,appearance:'none',WebkitAppearance:'none',padding:0,width:'100%',height:'100%',minHeight:0,maxHeight:'100%',margin:0,boxSizing:'border-box',fontSize:18,lineHeight:1,display:'grid',placeItems:'center'}} aria-label={isPaused?t("Resume"):t("Pause")} onClick={()=>{paused.current=!paused.current;brake.current=false;setBraking(false);throttle.current=false;setPressed(false);setPaused(paused.current);}}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{isPaused?<path d="m8 5 12 7-12 7z"/>:<><path d="M9 5v14"/><path d="M15 5v14"/></>}</svg></button><div style={{display:'flex',gap:4,gridColumn:'1 / -1',width:'100%',boxSizing:'border-box',padding:'0 4px'}}>{[0,1,2].map(i=><div key={i} style={{flex:1,height:3,borderRadius:4,background:'#ffffff40',overflow:'hidden'}}><div style={{height:'100%',width:Math.max(0,Math.min(100,(hud.distance/RUSH_CONFIG.lapLength-i)*100))+'%',background:'#ffffffdd'}}/></div>)}</div></div>}{!preview&&countdown!==null&&!isPaused&&<div style={{position:'fixed',inset:0,zIndex:1002,display:'grid',placeItems:'center',pointerEvents:'none',color:'white',fontSize:80,fontWeight:900,textShadow:'0 4px 20px #0008'}}>{countdown}</div>}{!preview&&(isPaused||hud.done)&&<div style={{position:'fixed',inset:0,zIndex:1003,display:'grid',placeItems:'center',background:'#0004'}}><div style={{...glass,padding:24,textAlign:'center',minWidth:220}}><h2>{hud.done?(hud.distance>=RUSH_CONFIG.lapLength*RUSH_CONFIG.laps?t("🏆 Race complete!"):t("Time is up")):t("Paused")}</h2>{hud.done&&<p>{t("Best distance")}: {best} {meter}</p>}{hud.done&&<p>{Math.round(hud.distance)} {meter} · {Math.round(hud.peak*3.6)} {km} {t("max")} · {Math.min(RUSH_CONFIG.laps,Math.floor(hud.distance/RUSH_CONFIG.lapLength))}/{RUSH_CONFIG.laps} {t("laps")}</p>}<button style={{...glass,padding:12,margin:5}} onClick={hud.done?restart:()=>{paused.current=false;setPaused(false);}}>{hud.done?t("Play again"):t("Resume")}</button><button style={{...glass,padding:12,margin:5}} onClick={onExit}>{t("Exit")}</button></div></div>}{!preview&&<button disabled={hud.done||isPaused} type="button" aria-label={t("Brake")} aria-pressed={braking} onPointerDown={e=>{e.preventDefault();unlockAudio();e.currentTarget.setPointerCapture(e.pointerId);brake.current=true;setBraking(true);}} onPointerUp={()=>{brake.current=false;setBraking(false);}} onPointerCancel={()=>{brake.current=false;setBraking(false);}} onLostPointerCapture={()=>{brake.current=false;setBraking(false);}} onBlur={()=>{brake.current=false;setBraking(false);}} style={{position:'fixed',zIndex:1001,left:24,bottom:'max(28px, env(safe-area-inset-bottom))',width:48,height:48,borderRadius:16,border:'1px solid #ffffff66',background:braking?'#ff8a8055':'linear-gradient(145deg,#ffffff38,#ffffff03,#ffffff20)',backdropFilter:'blur(2px)',touchAction:'none',display:'grid',placeContent:'center',gap:5,transform:braking?'scale(.94)':'none'}}>{[0,1,2].map(i=><span key={i} style={{width:22,height:3,borderRadius:5,background:'#ffffff99'}}/>)}</button>}{!preview&&<button disabled={hud.done||isPaused} type="button" aria-label={t("Accelerator")} aria-pressed={pressed} onPointerDown={e=>{e.preventDefault();unlockAudio();e.currentTarget.setPointerCapture(e.pointerId);throttle.current=true;setPressed(true);}} onPointerUp={()=>{throttle.current=false;setPressed(false);}} onPointerCancel={()=>{throttle.current=false;setPressed(false);}} onLostPointerCapture={()=>{throttle.current=false;setPressed(false);}} onKeyDown={e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();unlockAudio();throttle.current=true;setPressed(true);}}} onKeyUp={e=>{if(e.key===' '||e.key==='Enter'){throttle.current=false;setPressed(false);}}} onBlur={()=>{throttle.current=false;setPressed(false);}} style={{position:'fixed',zIndex:1001,right:24,bottom:'max(28px, env(safe-area-inset-bottom))',width:48,height:72,borderRadius:19,border:pressed?'1.5px solid #b7ffdbcc':'1px solid #ffffff66',background:pressed?'linear-gradient(145deg,#d5ffeb55 0%,#67e9b51a 48%,#b7ffdb33 100%)':'linear-gradient(145deg,#ffffff38 0%,#ffffff08 36%,#ffffff03 58%,#ffffff20 100%)',backdropFilter:'blur(2px) saturate(1.25)',WebkitBackdropFilter:'blur(2px) saturate(1.25)',color:'white',boxShadow:pressed?'0 0 20px #7affb944,inset 0 1px 8px #ffffff30':'0 3px 12px #0001,inset 0 1px 1px #ffffff99,inset 0 -1px 1px #ffffff22',transform:pressed?'scale(.94)':'none',transition:'transform 120ms, background 120ms, box-shadow 120ms',touchAction:'none',userSelect:'none',display:'grid',placeContent:'center',gap:5}}>{[0,1,2].map(i=><span key={i} style={{display:'block',width:22,height:3,borderRadius:5,background:pressed?'#d4ffe6dd':'#ffffff80',boxShadow:'0 1px 3px #0002'}}/>)}</button>}</>;
}
