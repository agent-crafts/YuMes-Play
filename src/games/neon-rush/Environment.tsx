// Standalone environment showcase.
import { useEffect, useRef } from 'react';

type V = [number,number,number];
const sub=(a:V,b:V):V=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross=(a:V,b:V):V=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=(a:V):V=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l) as V;};
const dot=(a:V,b:V)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const valleyRoad=(z:number)=>9*Math.sin(z*.032)+4*Math.sin(z*.071);
const valleyHeight=(x:number,z:number)=>1.3*Math.sin(z*.036)+Math.min(1,Math.max(0,(Math.abs(x-valleyRoad(z))-5)/13))*(3+2*Math.sin(x*.12+z*.04)+2*Math.cos(z*.09-x*.08));
export function Environment({onExit,world='valley',preview=false}:{ar:boolean;onExit:()=>void;world?:'valley'|'forest'|'island'|'desert'|'snow'|'flowers'|'city'|'nile';preview?:boolean}){
 const forest=world==='forest',island=world==='island',desert=world==='desert',snow=world==='snow',flowers=world==='flowers',city=world==='city',nile=world==='nile';
 const road=city?(z:number)=>0:nile?(z:number)=>3*Math.sin(z*.045):flowers?(z:number)=>7*Math.sin(z*.07)+2*Math.cos(z*.15):desert?(z:number)=>11*Math.sin(z*.038)+5*Math.sin(z*.09):snow?(z:number)=>13*Math.sin(z*.065)+4*Math.sin(z*.13):island?(z:number)=>8*Math.sin(z*.045)+3*Math.cos(z*.085):forest?(z:number)=>6*Math.sin(z*.055)+3*Math.sin(z*.12):valleyRoad;
 const height=city||nile?(_x:number,_z:number)=>0:flowers?(x:number,z:number)=>.45*Math.sin(z*.07)+Math.min(1,Math.max(0,(Math.abs(x-road(z))-3.4)/8))*(.8+.6*Math.sin(x*.2+z*.09)):desert?(x:number,z:number)=>.8*Math.sin(z*.045)+Math.min(1,Math.max(0,(Math.abs(x-road(z))-3.8)/9))*(3+2*Math.sin(x*.15+z*.08)+2*Math.cos(z*.07)):snow?(x:number,z:number)=>3*Math.sin(z*.04)+1.4*Math.sin(z*.09)+Math.min(1,Math.max(0,(Math.abs(x-road(z))-3.8)/10))*(6+4*Math.sin(x*.12+z*.05)+3*Math.cos(z*.08)):island?(x:number,z:number)=>{const d=x-road(z);return d>5?Math.max(-2,1-(d-5)*.35):1+Math.min(1,Math.max(0,(-d-4)/10))*(2+Math.sin(z*.09+x*.18));}:forest?(x:number,z:number)=>.65*Math.sin(z*.065)+Math.min(1,Math.max(0,(Math.abs(x-road(z))-2.6)/5))*(1.5+1.2*Math.sin(x*.24+z*.11)):valleyHeight;
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
 const canvas=ref.current;if(!canvas)return;
 const gl=canvas.getContext('webgl',{antialias:true,alpha:false});if(!gl)return;
 const shader=(type:number,source:string)=>{const s=gl.createShader(type)!;gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s)||'Shader error');return s;};
 const vs=shader(gl.VERTEX_SHADER,'attribute vec3 p,n,c; uniform mat4 view; uniform vec3 eye; uniform float aspect; varying vec3 color; varying float fog; void main(){vec4 q=view*vec4(p,1.); float d=-q.z; gl_Position=vec4(q.x*1.65/aspect,q.y*1.65,1.002*d-.2,d); float light=.57+.43*max(0.,dot(normalize(n),normalize(vec3(-.55,.85,-.3)))); color=c*light; fog=smoothstep(35.,155.,distance(p,eye));}');
 const fs=shader(gl.FRAGMENT_SHADER,'precision mediump float; varying vec3 color; varying float fog; void main(){gl_FragColor=vec4(mix(color,vec3(.70,.84,.87),fog),1.);}');
 const program=gl.createProgram()!;gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.useProgram(program);
 let seed=81;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const data:number[]=[];
 const tri=(a:V,b:V,c:V,col:V)=>{let n=unit(cross(sub(b,a),sub(c,a)));for(const p of [a,b,c])data.push(...p,...n,...col);};
 const quad=(a:V,b:V,c:V,d:V,col:V)=>{tri(a,b,c,col);tri(a,c,d,col);};
 const ground=(x:number,z:number):V=>[x,height(x,z),z];
 for(let z=-20;z<240;z+=2)for(let x=-80;x<80;x+=2){const k=.91+rand()*.13;quad(ground(x,z),ground(x,z+2),ground(x+2,z+2),ground(x+2,z),city?[.67*k,.69*k,.65*k]:nile?[.38*k,.64*k,.24*k]:flowers?[.38*k,.68*k,.29*k]:desert?[.83*k,.59*k,.32*k]:snow?[.88*k,.93*k,.96*k]:island?(x>road(z)+4?[.88*k,.76*k,.48*k]:[.43*k,.66*k,.26*k]):forest?[.25*k,.39*k,.16*k]:[.35*k,.64*k,.24*k]);}
 const strip=(z:number,a:number,b:number,col:V,lift=.05)=>{const p=(t:number,o:number):V=>[road(t)+o,height(road(t),t)+lift,t];quad(p(z,a),p(z+1,a),p(z+1,b),p(z,b),col);};
 if(!forest&&!island&&!desert&&!snow&&!flowers&&!city&&!nile)for(let z=-20;z<239;z++){strip(z,-4.6,4.6,[.66,.58,.42]);strip(z,-3.9,3.9,[.31+rand()*.015,.34,.36],.08);for(const x of [-3.65,3.5])strip(z,x,x+.15,[.92,.89,.76],.10);if(z%9<4)strip(z,-.065,.065,[.96,.86,.52],.11);}
 const ellipsoid=(x:number,y:number,z:number,rx:number,ry:number,rz:number,col:V,steps=10)=>{const p=(a:number,b:number):V=>[x+rx*Math.sin(a)*Math.cos(b),y+ry*Math.cos(a),z+rz*Math.sin(a)*Math.sin(b)];for(let i=0;i<6;i++)for(let j=0;j<steps;j++){const a=i*Math.PI/6,b=j*2*Math.PI/steps,aa=(i+1)*Math.PI/6,bb=(j+1)*2*Math.PI/steps;quad(p(a,b),p(aa,b),p(aa,bb),p(a,bb),col);}};
 const branchMesh=(a:V,b:V,r1:number,r2:number,col:V)=>{const axis=unit(sub(b,a)),u=unit(cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0])),v=cross(axis,u);const ring=(p:V,r:number,t:number):V=>[p[0]+r*(u[0]*Math.cos(t)+v[0]*Math.sin(t)),p[1]+r*(u[1]*Math.cos(t)+v[1]*Math.sin(t)),p[2]+r*(u[2]*Math.cos(t)+v[2]*Math.sin(t))];for(let j=0;j<7;j++){const t=j*6.283/7,q=(j+1)*6.283/7;quad(ring(a,r1,t),ring(a,r1,q),ring(b,r2,q),ring(b,r2,t),col);}};
 if(city||nile){
 const slab=(x:number,z:number,w:number,d:number,y:number,col:V)=>quad([x,y,z],[x,y,z+d],[x+w,y,z+d],[x+w,y,z],col);
 const block=(x:number,z:number,w:number,d:number,h:number,col:V,y=0)=>{const a:V=[x,y,z],b:V=[x+w,y,z],cc:V=[x+w,y,z+d],dd:V=[x,y,z+d],e:V=[x,y+h,z],f:V=[x+w,y+h,z],g:V=[x+w,y+h,z+d],k:V=[x,y+h,z+d];quad(a,b,f,e,col);quad(b,cc,g,f,col);quad(cc,dd,k,g,col);quad(dd,a,e,k,col);quad(e,k,g,f,col);};
 const colors:V[]=[[.91,.66,.43],[.62,.78,.87],[.92,.85,.65],[.77,.60,.74],[.74,.83,.68]];
 for(let z=-20;z<239;z++){strip(z,-5,5,[.78,.75,.67]);strip(z,-3.7,3.7,city?[.31,.35,.39]:[.65,.48,.29],.08);if(city&&z%8<4)strip(z,-.07,.07,[.97,.86,.54],.10);}
 if(city){
 for(let z=0;z<230;z+=28){slab(-65,z,130,6,.11,[.32,.36,.40]);for(let j=0;j<7;j++)slab(-3.4+j, z+7,.48,2,.12,[.96,.96,.90]);}
 for(let z=9;z<225;z+=28)for(const side of [-1,1])for(let j=0;j<3;j++){const x=side*(8+j*13)-(side<0?8:0),h=5+rand()*15;block(x,z,8,12,h,colors[Math.floor(rand()*5)]);for(let y=1.5;y<h-1;y+=2.3)for(let k=0;k<3;k++){const wx=x+1+k*2.2;block(wx,z-.03,1.25,.05,1.15,[.24,.43,.55],y);block(wx,z+12,1.25,.05,1.15,[.24,.43,.55],y);}block(x-.2,z-.2,8.4,12.4,.3,[.78,.80,.77],h);}
 for(let z=5;z<225;z+=10)for(const side of [-1,1]){const x=side*5.8;branchMesh([x,0,z],[x,3.5,z],.09,.07,[.35,.40,.43]);ellipsoid(x,3.5,z,.3,.18,.3,[.98,.91,.66],6);}
 }else{
 slab(19,-20,15,260,.07,[.20,.59,.72]);for(let z=0;z<230;z+=18){for(let j=0;j<7;j++)slab(-35+j*3,z,2,13,.06,[.25+rand()*.18,.55+rand()*.2,.18]);const x=road(z)+7;block(x,z,5,6,3.5,colors[Math.floor(rand()*5)]);block(x-.2,z-.2,5.4,6.4,.25,[.72,.49,.30],3.5);block(x+1.8,z-.04,1.1,.08,2,[.39,.25,.16]);}
 for(let i=0;i<60;i++){const z=rand()*230,x=road(z)+(i%2?1:-1)*(6+rand()*5),h=4+rand()*2;branchMesh([x,0,z],[x,h,z],.17,.09,[.53,.35,.19]);for(let j=0;j<7;j++){const t=j*6.283/7,dx=Math.cos(t),dz=Math.sin(t);quad([x,h,z],[x+dx-dz*.35,h+.5,z+dz+dx*.35],[x+dx*2.4,h-.5,z+dz*2.4],[x+dx+dz*.35,h+.5,z+dz-dx*.35],[.18,.53,.23]);}}
 }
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
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
 for(const [i,name] of ['p','n','c'].entries()){const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,36,i*12);}
 gl.enable(gl.DEPTH_TEST);gl.clearColor(forest?.62:.47,forest?.78:.75,forest?.72:.91,1);
 const view=gl.getUniformLocation(program,'view'),eye=gl.getUniformLocation(program,'eye'),aspect=gl.getUniformLocation(program,'aspect');
 let frame=0,start=0;
 const draw=(now:number)=>{if(!start)start=now;const z=preview?(city?3:nile?5:flowers?20:desert?12:snow?18:island?25:14):4+((now-start)/1000*2.5)%150;const e:V=[road(z),height(road(z),z)+3.3,z];const target:V=[road(z+15),height(road(z+15),z+15)+1,z+15];const back=unit(sub(e,target)),right=unit(cross([0,1,0],back)),up=cross(back,right);const dpr=Math.min(devicePixelRatio,1.5),w=Math.max(1,Math.round(canvas.clientWidth*dpr)),h=Math.max(1,Math.round(canvas.clientHeight*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniformMatrix4fv(view,false,new Float32Array([right[0],up[0],back[0],0,right[1],up[1],back[1],0,right[2],up[2],back[2],0,-dot(right,e),-dot(up,e),-dot(back,e),1]));gl.uniform3fv(eye,e);gl.uniform1f(aspect,w/h);gl.drawArrays(gl.TRIANGLES,0,data.length/9);if(!preview)frame=requestAnimationFrame(draw);};
 frame=requestAnimationFrame(draw);return()=>{cancelAnimationFrame(frame);gl.deleteBuffer(buffer);gl.deleteProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);};
 },[world,preview]);
 useEffect(()=>{const key=(e:KeyboardEvent)=>{if(!preview&&e.key==='Escape')onExit();};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[onExit,preview]);
 return <canvas ref={ref} aria-label={city?'Happy City environment':nile?'Nile Village environment':flowers?'Flower Paradise environment':desert?'Golden Desert environment':snow?'Snowy Mountains environment':island?'Tropical Island environment':forest?'Whispering Forest environment':'Green Valley environment'} style={preview?{width:'100%',height:'100%',display:'block'}:{position:'fixed',inset:0,width:'100%',height:'100%',zIndex:1000,display:'block',background:'#78bfe8'}} onDoubleClick={preview?undefined:onExit}/>;
}
