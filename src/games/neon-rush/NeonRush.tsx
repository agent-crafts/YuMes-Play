import { useEffect, useRef, useState } from 'react';

type Mode = 'campaign' | 'endless';
type Item = { lane: number; z: number; kind: 'credit' | 'gate' | 'block' };
const zones = ['Neon City','Data Core','Gravity Rift','Void Gate'];
const colors = ['#00eaff','#50ff9c','#ffb64c','#ad65ff'];
const key = 'yumes.neon-rush.v1:' + location.pathname;
function readBest(): number { try { return Math.max(0, Number(localStorage.getItem(key)) || 0); } catch { return 0; } }
export function NeonRush({ ar }: { ar: boolean }) {
 const canvas = useRef<HTMLCanvasElement>(null);
 const input = useRef({ lane: 0, phase: false, boost: false, paused: false });
 const [mode,setMode] = useState<Mode>('campaign');
 const [run,setRun] = useState(0);
 const [status,setStatus] = useState<'menu'|'playing'|'lost'|'won'>('menu');
 const [paused,setPaused] = useState(false);
 const [hud,setHud] = useState({score:0,distance:0,hp:3,energy:100,combo:1,zone:0});
 const [best,setBest] = useState(readBest);
 const drag = useRef<number | null>(null);
 const steer = (x:number, element:HTMLCanvasElement) => { const bounds=element.getBoundingClientRect(); input.current.lane=Math.max(-1,Math.min(1,((x-bounds.left)/bounds.width-.5)/.22)); };
 const move = (d:number) => { input.current.lane = Math.max(-1,Math.min(1,input.current.lane+d)); };
 const start = (m:Mode) => { drag.current=null;input.current={lane:0,phase:false,boost:false,paused:false};setPaused(false);setMode(m);setHud({score:0,distance:0,hp:3,energy:100,combo:1,zone:0});setStatus('playing');setRun(n=>n+1); };
 const togglePause = () => { drag.current=null;input.current.paused=!input.current.paused;setPaused(input.current.paused); };
 useEffect(()=>{
  if (!run) return;
  const c=canvas.current; if(!c) return; const g=c.getContext('2d'); if(!g)return;
  let frame=0,last=0,clock=0,ship=0,score=0,distance=0,hp=3,energy=100,combo=1,phase=0,boost=0,immune=0,spawn=.5,items:Item[]=[],done=false,hudTime=0;
  const keys=(e:KeyboardEvent)=>{if(done)return;if(['ArrowLeft','ArrowRight','ArrowUp',' '].includes(e.key))e.preventDefault();if(e.repeat)return;if(e.key==='Escape'){togglePause();return;}if(input.current.paused)return;if(e.key==='ArrowLeft')move(-1);if(e.key==='ArrowRight')move(1);if(e.key===' ')input.current.phase=true;if(e.key==='ArrowUp')input.current.boost=true;};
  const visibility=()=>{if(document.hidden){input.current.paused=true;setPaused(true);}};
  window.addEventListener('keydown',keys);document.addEventListener('visibilitychange',visibility);
  function finish(won:boolean){done=true;const value=Math.max(readBest(),Math.floor(score));try{localStorage.setItem(key,String(value));}catch{/* storage unavailable */}setBest(value);setStatus(won?'won':'lost');}
  function tick(now:number){
   const dt=last?Math.min(.04,(now-last)/1000):0;last=now;
   if(!input.current.paused&&!done){
    const i=input.current;if(i.phase&&energy>=25&&phase<=0){energy-=25;phase=1.6;}if(i.boost&&energy>=40&&boost<=0){energy-=40;boost=2.1;}i.phase=i.boost=false;
    const speed=(boost>0?.95:.46)+Math.min(distance/6000,.24);clock+=dt*speed;distance+=dt*speed*110;score+=dt*speed*40*combo;ship+=(i.lane-ship)*Math.min(1,dt*15);energy=Math.min(100,energy+dt*4);phase=Math.max(0,phase-dt);boost=Math.max(0,boost-dt);immune=Math.max(0,immune-dt);spawn-=dt;
    if(spawn<=0){spawn=.7+Math.random()*.45;const r=Math.random();items.push({lane:Math.floor(Math.random()*3)-1,z:1,kind:r<.35?'credit':r<.55?'gate':'block'});}
    for(const o of items){const old=o.z;o.z-=dt*speed;if(old>.08&&o.z<=.08){if(Math.abs(ship-o.lane)<.48){if(o.kind==='credit'){score+=100*combo;energy=Math.min(100,energy+18);combo=Math.min(10,combo+1);}else if(boost>0||(phase>0&&o.kind==='gate')){score+=150*combo;combo=Math.min(10,combo+1);}else if(immune<=0){hp--;combo=1;immune=1.4;if(hp<=0){finish(false);break;}}}else if(o.kind!=='credit'){score+=25*combo;combo=Math.min(10,combo+1);}}}
    items=items.filter(o=>o.z>-.1);if(!done&&mode==='campaign'&&distance>=1400)finish(true);
   }
   const zone=Math.min(mode==='campaign'?3:Infinity,Math.floor(distance/350))%4;hudTime+=dt;if(hudTime>.08||done){setHud({score:Math.floor(score),distance:Math.floor(distance),hp,energy,combo,zone});hudTime=0;}
   const w=c!.clientWidth,h=c!.clientHeight,dpr=Math.min(devicePixelRatio||1,2);if(c!.width!==Math.round(w*dpr)||c!.height!==Math.round(h*dpr)){c!.width=Math.round(w*dpr);c!.height=Math.round(h*dpr);}g!.setTransform(dpr,0,0,dpr,0,0);
   const ctx=g!,col=colors[zone], horizon=h*.29;
   const poly=(p:number[][],fill:string,stroke?:string)=>{ctx.beginPath();p.forEach(([x,y],j)=>j?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}};
   const line=(x:number,y:number,a:number,b:number,color:string,width=1)=>{ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();};
   const project=(l:number,z:number)=>{const p=Math.pow(Math.max(0,1-z),1.65);return [w/2+l*w*.22*p,horizon+h*.65*p,p];};
   const bg=ctx.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#050719');bg.addColorStop(.5,'#26143e');bg.addColorStop(1,'#080d20');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
   for(let j=0;j<36;j++){const side=j%2?1:-1,z=((Math.floor(j/2)/18-clock*.18)%1+1)%1,p=Math.pow(1-z,1.6),x=w/2+side*(w*.08+w*.55*p),y=horizon+h*.7*p,bw=8+w*.12*p,bh=25+h*.65*p*(.35+j%7/9);ctx.fillStyle=j%3?'#10182f':'#26133c';ctx.fillRect(x-bw/2,y-bh,bw,bh);line(x-bw/2,y-bh,x-bw/2,y,j%3?col:'#f32eaa');for(let k=1;k<8;k++){ctx.fillStyle=j%3?'#16435d':'#762657';ctx.fillRect(x-bw*.3,y-bh+k*bh/9,bw*.55,Math.max(1,2*p));}}
   poly([[w*.47,horizon],[w*.53,horizon],[w*.98,h],[w*.02,h]],'#11192e');
   for(let j=0;j<22;j++){const z=((j/22-clock)%1+1)%1,a=project(-1.7,z),b=project(1.7,z);line(a[0],a[1],b[0],b[1],'#29374e');}
   for(const l of [-1.7,-.5,.5,1.7]){const a=project(l,1),b=project(l,-.08);ctx.shadowBlur=10;ctx.shadowColor=col;line(a[0],a[1],b[0],b[1],Math.abs(l)>1?'#ff35ac':col,2);ctx.shadowBlur=0;}
   for(const o of [...items].sort((a,b)=>b.z-a.z)){const [x,y,p]=project(o.lane,o.z),s=Math.max(2,p*w*.085),a=o.kind==='credit'?'#ffd56a':o.kind==='gate'?'#b16aff':'#ff3979';ctx.shadowBlur=10;ctx.shadowColor=a;if(o.kind==='credit')poly([[x,y-s],[x+s*.45,y-s*.5],[x,y],[x-s*.45,y-s*.5]],a,'#fff5c0');else{poly([[x-s,y-s],[x+s,y-s],[x+s,y],[x-s,y]],'#381a38',a);line(x-s,y-s,x+s,y,a,2);line(x+s,y-s,x-s,y,a,2);}ctx.shadowBlur=0;}
   const x=w/2+ship*w*.22,y=h*.86,s=Math.min(w*.11,55);const trail=ctx.createLinearGradient(0,y,0,h);trail.addColorStop(0,'#ffffff');trail.addColorStop(.25,boost>0?'#ff77ff':col);trail.addColorStop(1,'#00eaff00');poly([[x-s*.35,y],[x+s*.35,y],[x+s*.65,h],[x-s*.65,h]],'#00eaff44');ctx.fillStyle=trail;ctx.fillRect(x-s*.2,y,s*.4,h-y);
   if(immune<=0||Math.floor(immune*12)%2===0){ctx.shadowBlur=15;ctx.shadowColor=col;poly([[x,y-s*1.25],[x+s*.3,y-s*.5],[x+s,y+s*.2],[x+s*.3,y+s*.13],[x,y+s*.4],[x-s*.3,y+s*.13],[x-s,y+s*.2],[x-s*.3,y-s*.5]],'#253954',col);poly([[x,y-s],[x+s*.23,y-s*.2],[x,y+s*.08],[x-s*.23,y-s*.2]],col,'#efffff');ctx.shadowBlur=0;}
   if(phase>0){ctx.strokeStyle='#d2a2ff';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x,y-s*.2,s*1.2,s,0,0,7);ctx.stroke();}
   if(!done)frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);return()=>{cancelAnimationFrame(frame);window.removeEventListener('keydown',keys);document.removeEventListener('visibilitychange',visibility);};
 },[run,mode]);
 const button={background:'#17243c',color:'#fff',border:'1px solid #456080',borderRadius:8,padding:'12px 8px',fontWeight:700,flex:1};
 return <section dir="ltr" style={{background:'#070b18',color:'#fff',borderRadius:12,overflow:'hidden',position:'relative'}}>
 <div style={{padding:12,display:'flex',justifyContent:'space-between',gap:8}}><div><strong>{hud.score.toString().padStart(6,'0')}</strong><div style={{color:'#ff478b'}}>{'◆'.repeat(hud.hp)}{'◇'.repeat(3-hud.hp)}</div><small>×{hud.combo} COMBO</small></div><div style={{textAlign:'right'}}><strong>{zones[hud.zone]}</strong><div>{hud.distance} m</div><progress value={hud.energy} max={100} style={{width:90}} aria-label="Energy"/></div></div>
 <div style={{position:'relative'}}><canvas ref={canvas} aria-label="Neon Rush race track" style={{display:'block',width:'100%',height:'min(52vh,440px)',touchAction:'none'}} onPointerDown={e=>{if(status!=='playing'||paused||drag.current!==null)return;drag.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);steer(e.clientX,e.currentTarget);}} onPointerMove={e=>{if(status==='playing'&&!paused&&drag.current===e.pointerId)steer(e.clientX,e.currentTarget);}} onPointerUp={e=>{if(drag.current===e.pointerId)drag.current=null;}} onPointerCancel={e=>{if(drag.current===e.pointerId)drag.current=null;}} onLostPointerCapture={e=>{if(drag.current===e.pointerId)drag.current=null;}}/>
 {(status!=='playing'||paused)&&<div style={{position:'absolute',inset:0,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:12,background:'linear-gradient(135deg,#070b18,#25143eeb)',padding:16}}><small style={{color:'#00eaff',letterSpacing:3}}>YUMES PLAY ORIGINAL</small><h2 style={{fontSize:36,fontStyle:'italic',margin:0,color:'#fff'}}>NEON RUSH</h2><p>{paused?(ar?'متوقف مؤقتًا':'Paused'):status==='won'?(ar?'اكتملت الحملة':'Campaign complete'):status==='lost'?(ar?'انتهت الجولة':'Run complete'):'BEYOND THE LIMIT'}</p><small>BEST {best}</small>{paused?<button style={button} onClick={togglePause}>{ar?'استكمال':'Resume'}</button>:<div style={{display:'flex',gap:8}}><button style={button} onClick={()=>start('campaign')}>{ar?'الحملة':'Campaign'}</button><button style={button} onClick={()=>start('endless')}>{ar?'بلا نهاية':'Endless'}</button></div>}</div>}</div>
 <div style={{display:'flex',gap:5,padding:8}}><button style={button} aria-label="Left" disabled={status!=='playing'||paused} onClick={()=>move(-1)}>◀</button><button style={button} disabled={status!=='playing'||paused} onClick={()=>{input.current.phase=true;}}>PHASE</button><button style={button} disabled={status!=='playing'||paused} onClick={()=>{input.current.boost=true;}}>BOOST</button><button style={button} aria-label="Right" disabled={status!=='playing'||paused} onClick={()=>move(1)}>▶</button><button style={button} aria-label="Pause" disabled={status!=='playing'} onClick={togglePause}>{paused?'▶':'Ⅱ'}</button></div>
 </section>;
}
