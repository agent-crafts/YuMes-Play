// Standalone environment showcase.
import { useEffect, useRef } from 'react';

type V = [number,number,number];
const sub=(a:V,b:V):V=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross=(a:V,b:V):V=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=(a:V):V=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l) as V;};
const dot=(a:V,b:V)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const road=(z:number)=>9*Math.sin(z*.032)+4*Math.sin(z*.071);
const height=(x:number,z:number)=>1.3*Math.sin(z*.036)+Math.min(1,Math.max(0,(Math.abs(x-road(z))-5)/13))*(3+2*Math.sin(x*.12+z*.04)+2*Math.cos(z*.09-x*.08));
export function Environment({onExit}:{ar:boolean;onExit:()=>void}){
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
 for(let z=-20;z<240;z+=2)for(let x=-80;x<80;x+=2){const k=.91+rand()*.13;quad(ground(x,z),ground(x,z+2),ground(x+2,z+2),ground(x+2,z),[.35*k,.64*k,.24*k]);}
 const strip=(z:number,a:number,b:number,col:V,lift=.05)=>{const p=(t:number,o:number):V=>[road(t)+o,height(road(t),t)+lift,t];quad(p(z,a),p(z+1,a),p(z+1,b),p(z,b),col);};
 for(let z=-20;z<239;z++){strip(z,-4.6,4.6,[.66,.58,.42]);strip(z,-3.9,3.9,[.31+rand()*.015,.34,.36],.08);for(const x of [-3.65,3.5])strip(z,x,x+.15,[.92,.89,.76],.10);if(z%9<4)strip(z,-.065,.065,[.96,.86,.52],.11);}
 const ellipsoid=(x:number,y:number,z:number,rx:number,ry:number,rz:number,col:V,steps=10)=>{const p=(a:number,b:number):V=>[x+rx*Math.sin(a)*Math.cos(b),y+ry*Math.cos(a),z+rz*Math.sin(a)*Math.sin(b)];for(let i=0;i<6;i++)for(let j=0;j<steps;j++){const a=i*Math.PI/6,b=j*2*Math.PI/steps,aa=(i+1)*Math.PI/6,bb=(j+1)*2*Math.PI/steps;quad(p(a,b),p(aa,b),p(aa,bb),p(a,bb),col);}};
 for(let i=0;i<230;i++){const z=rand()*235,x=road(z)+(rand()<.5?-1:1)*(7+rand()*48),y=height(x,z),s=.65+rand()*1.5;ellipsoid(x,y+.9*s,z,.19*s,1.2*s,.19*s,[.42,.27,.13],7);ellipsoid(x,y+2.4*s,z,1.15*s,1.45*s,1.05*s,[.19,.47+rand()*.13,.18]);ellipsoid(x-.55*s,y+2.2*s,z+.3*s,.8*s,.9*s,.8*s,[.30,.59,.22]);}
 for(let i=0;i<900;i++){const z=rand()*220,x=road(z)+(rand()<.5?-1:1)*(5+rand()*13),y=height(x,z),s=.12+rand()*.18;tri([x-s,y,z],[x,y+s*3,z+.06],[x+s,y,z],[.24,.49,.16]);if(i%5===0)ellipsoid(x,y+s*2,z,s,s*.65,s,i%2?[.98,.76,.18]:[.95,.62,.67],5);}
 for(let i=0;i<14;i++){const x=-130+i*20,z=185+rand()*35;ellipsoid(x,4,z,25,15+rand()*20,24,[.35,.54,.48]);}
 for(let i=0;i<13;i++){const x=-100+rand()*200,z=45+rand()*170,y=26+rand()*15;for(let j=0;j<4;j++)ellipsoid(x+j*3,y+rand()*2,z,5,2.1,3,[1,1,.98]);}
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
 for(const [i,name] of ['p','n','c'].entries()){const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,36,i*12);}
 gl.enable(gl.DEPTH_TEST);gl.clearColor(.47,.75,.91,1);
 const view=gl.getUniformLocation(program,'view'),eye=gl.getUniformLocation(program,'eye'),aspect=gl.getUniformLocation(program,'aspect');
 let frame=0,start=0;
 const draw=(now:number)=>{if(!start)start=now;const z=4+((now-start)/1000*2.5)%150;const e:V=[road(z),height(road(z),z)+3.3,z];const target:V=[road(z+15),height(road(z+15),z+15)+1,z+15];const back=unit(sub(e,target)),right=unit(cross([0,1,0],back)),up=cross(back,right);const dpr=Math.min(devicePixelRatio,1.5),w=Math.max(1,Math.round(canvas.clientWidth*dpr)),h=Math.max(1,Math.round(canvas.clientHeight*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniformMatrix4fv(view,false,new Float32Array([right[0],up[0],back[0],0,right[1],up[1],back[1],0,right[2],up[2],back[2],0,-dot(right,e),-dot(up,e),-dot(back,e),1]));gl.uniform3fv(eye,e);gl.uniform1f(aspect,w/h);gl.drawArrays(gl.TRIANGLES,0,data.length/9);frame=requestAnimationFrame(draw);};
 frame=requestAnimationFrame(draw);return()=>{cancelAnimationFrame(frame);gl.deleteBuffer(buffer);gl.deleteProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);};
 },[]);
 useEffect(()=>{const key=(e:KeyboardEvent)=>{if(e.key==='Escape')onExit();};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[onExit]);
 return <canvas ref={ref} aria-label="Green Valley environment" style={{position:'fixed',inset:0,width:'100%',height:'100%',zIndex:1000,display:'block',background:'#78bfe8'}} onDoubleClick={onExit}/>;
}
