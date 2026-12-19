import { useEffect, useRef, useState } from 'react';

type Mode = 'campaign' | 'endless';
type Item = { lane: number; z: number; kind: 'credit' | 'gate' | 'block' };
const zones = ['Green Valley','Flower Fields','Sunny Hills','Rainbow Road'];
const colors = ['#ff9e35','#f8cf42','#ff875c','#b77cf5'];
const key = 'yumes.neon-rush.v1:' + location.pathname;
function readBest(): number { try { return Math.max(0, Number(localStorage.getItem(key)) || 0); } catch { return 0; } }
export function LegacyNeonRush({ ar, onExit }: { ar: boolean; onExit: () => void }) {
 const canvas = useRef<HTMLCanvasElement>(null);
 const input = useRef({ lane: 0, phase: false, boost: false, paused: false });
 const [mode,setMode] = useState<Mode>('campaign');
 const [run,setRun] = useState(0);
 const [status,setStatus] = useState<'menu'|'playing'|'lost'|'won'>('menu');
 const [paused,setPaused] = useState(false);
 const [hud,setHud] = useState({score:0,distance:0,hp:3,energy:100,combo:1,zone:0,coins:0});
 const [best,setBest] = useState(readBest);
 const drag = useRef<number | null>(null);
 const steer = (x:number, element:HTMLCanvasElement) => { const bounds=element.getBoundingClientRect(); input.current.lane=Math.max(-1,Math.min(1,((x-bounds.left)/bounds.width-.5)/.22)); };
 const move = (d:number) => { input.current.lane = Math.max(-1,Math.min(1,input.current.lane+d)); };
 const start = (m:Mode) => { drag.current=null;input.current={lane:0,phase:false,boost:false,paused:false};setPaused(false);setMode(m);setHud({score:0,distance:0,hp:3,energy:100,combo:1,zone:0,coins:0});setStatus('playing');setRun(n=>n+1); };
 const togglePause = () => { drag.current=null;input.current.paused=!input.current.paused;setPaused(input.current.paused); };
 useEffect(()=>{
  
  const c=canvas.current; if(!c) return; const g=c.getContext('2d'); if(!g)return;
  let frame=0,last=0,clock=0,ship=0,score=0,coins=0,distance=0,hp=3,energy=100,combo=1,phase=0,boost=0,immune=0,spawn=.3,items:Item[]=[],done=false,hudTime=0;
  const keys=(e:KeyboardEvent)=>{if(done)return;if(['ArrowLeft','ArrowRight','ArrowUp',' '].includes(e.key))e.preventDefault();if(e.repeat)return;if(e.key==='Escape'){togglePause();return;}if(input.current.paused)return;if(e.key==='ArrowLeft')move(-1);if(e.key==='ArrowRight')move(1);if(e.key===' ')input.current.phase=true;if(e.key==='ArrowUp')input.current.boost=true;};
  const visibility=()=>{if(document.hidden){input.current.paused=true;setPaused(true);}};
  window.addEventListener('keydown',keys);document.addEventListener('visibilitychange',visibility);
  function finish(won:boolean){done=true;const value=Math.max(readBest(),Math.floor(score));try{localStorage.setItem(key,String(value));}catch{/* storage unavailable */}setBest(value);setStatus(won?'won':'lost');}
  function tick(now:number){
   const dt=last?Math.min(.04,(now-last)/1000):0;last=now;
   if(run&&!input.current.paused&&!done){
    const i=input.current;if(i.phase&&energy>=25&&phase<=0){energy-=25;phase=1.6;}if(i.boost&&energy>=40&&boost<=0){energy-=40;boost=2.1;}i.phase=i.boost=false;
    const speed=(boost>0?.95:.46)+Math.min(distance/6000,.24);clock+=dt*speed;distance+=dt*speed*110;score+=dt*speed*40*combo;ship+=(i.lane-ship)*Math.min(1,dt*15);energy=Math.min(100,energy+dt*4);phase=Math.max(0,phase-dt);boost=Math.max(0,boost-dt);immune=Math.max(0,immune-dt);spawn-=dt;
    if(spawn<=0){spawn=1.05+Math.random()*.45;const r=Math.random(),lane=Math.floor(Math.random()*3)-1;if(r<.75){for(let k=0;k<4;k++)items.push({lane,z:1+k*.14,kind:'credit'});}else items.push({lane,z:1,kind:r<.88?'gate':'block'});}
    for(const o of items){const old=o.z;o.z-=dt*speed;if(old>.025&&o.z<=.025){if(Math.abs(ship-o.lane)<(o.kind==='credit'?.68:.42)){if(o.kind==='credit'){coins++;score+=100*combo;energy=Math.min(100,energy+18);combo=Math.min(10,combo+1);}else if(boost>0||(phase>0&&o.kind==='gate')){score+=150*combo;combo=Math.min(10,combo+1);}else if(immune<=0){hp--;combo=1;immune=1.4;if(hp<=0){finish(false);break;}}}else if(o.kind!=='credit'){score+=25*combo;combo=Math.min(10,combo+1);}}}
    items=items.filter(o=>o.z>.025);if(!done&&mode==='campaign'&&distance>=1400)finish(true);
   }
   const zone=Math.min(mode==='campaign'?3:Infinity,Math.floor(distance/350))%4;hudTime+=dt;if(hudTime>.08||done){setHud({score:Math.floor(score),distance:Math.floor(distance),hp,energy,combo,zone,coins});hudTime=0;}
   const w=c!.clientWidth,h=c!.clientHeight,dpr=Math.min(devicePixelRatio||1,2);if(c!.width!==Math.round(w*dpr)||c!.height!==Math.round(h*dpr)){c!.width=Math.round(w*dpr);c!.height=Math.round(h*dpr);}g!.setTransform(dpr,0,0,dpr,0,0);
   const ctx=g!,col=colors[zone], horizon=h*.29;
   const poly=(p:number[][],fill:string,stroke?:string)=>{ctx.beginPath();p.forEach(([x,y],j)=>j?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}};
   const line=(x:number,y:number,a:number,b:number,color:string,width=1)=>{ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();};
   const bend=(p:number)=>Math.sin(clock*.65+p*2.4)*w*.17*(1-p);
   const project=(l:number,z:number)=>{const p=Math.pow(Math.max(0,1-z),1.65);return [w/2+bend(p)+l*w*.22*p,horizon+h*.65*p,p];};
   const ellipse=(x:number,y:number,rx:number,ry:number,color:string)=>{ctx.beginPath();ctx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();};
   const bg=ctx.createLinearGradient(0,0,0,horizon);bg.addColorStop(0,'#55c8ff');bg.addColorStop(1,'#d9faff');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
   ellipse(w*.82,h*.09,30,30,'#fff4a2');
   for(let j=0;j<5;j++){const x=((j*w*.28-clock*8)%(w+100)+w+100)%(w+100)-50,y=h*(.07+j%3*.045);ellipse(x,y,34,12,'#fff');ellipse(x+18,y-8,20,17,'#fff');ellipse(x+40,y,28,11,'#fff');}
   for(let j=0;j<7;j++){ellipse(j*w/5-w*.08,horizon+15,w*.23,h*.16,'#83cda0');ellipse(j*w/5+w*.08,horizon+30,w*.22,h*.11,'#53b975');}
   ctx.fillStyle='#81cf58';ctx.fillRect(0,horizon,w,h-horizon);
   for(let j=39;j>=0;j--){const z=j/40,zz=(j+1)/40,a=project(-1.65,z),b=project(1.65,z),d=project(-1.65,zz),e=project(1.65,zz);poly([[0,a[1]],[w,a[1]],[w,d[1]],[0,d[1]]],Math.floor(j+clock*40)%2?'#79c94f':'#8bd65d');poly([a,b,e,d],Math.floor(j+clock*40)%2?'#858b9b':'#9299a7');for(const l of [-1.65,1.65]){const q=project(l,z),t=project(l,zz);line(q[0],q[1],t[0],t[1],Math.floor(j+clock*40)%2?'#fff4d0':'#ff9b62',Math.max(1,a[2]*8));}if(Math.floor(j+clock*40)%4<2){const q=project(0,z),t=project(0,zz);line(q[0],q[1],t[0],t[1],'#fff6d2',Math.max(1,a[2]*4));}}
   const scenery=Array.from({length:32},(_,j)=>({j,z:((Math.floor(j/2)/16-clock*.6)%1+1)%1})).sort((a,b)=>b.z-a.z);
   for(const {j,z} of scenery){const [x,y,p]=project((j%2?1:-1)*(2.1+j%3*.28),z),s=Math.max(2,p*Math.min(w*.12,75));ellipse(x,y,s*.7,s*.19,'#4b9d47');if(j%4===0){for(let k=0;k<3;k++){const fx=x+(k-1)*s*.4;line(fx,y,fx,y-s*.45,'#368e45',2);ellipse(fx,y-s*.5,s*.17,s*.17,k%2?'#ffdc54':'#ff87b8');ellipse(fx,y-s*.5,s*.07,s*.07,'#fff6c1');}}else{ctx.fillStyle='#98603a';ctx.fillRect(x-s*.12,y-s*.9,s*.24,s*.9);ellipse(x,y-s,s*.65,s*.72,'#2eaa64');ellipse(x-s*.24,y-s*1.2,s*.43,s*.48,'#67d56a');ellipse(x+s*.27,y-s*.92,s*.4,s*.48,'#48bf5c');}}
   for(const o of [...items].sort((a,b)=>b.z-a.z)){if(o.z>1)continue;const [x,y,p]=project(o.lane,o.z),s=Math.max(2,p*Math.min(w*.065,36));ellipse(x,y,s*.75,s*.18,'#59616c');if(o.kind==='credit'){ellipse(x,y-s,s*.66,s,'#e49a18');ellipse(x,y-s,s*.53,s*.86,'#ffdf54');ellipse(x,y-s,s*.32,s*.63,'#ffed92');ctx.fillStyle='#d58c17';ctx.font='bold '+Math.max(5,s)+'px sans-serif';ctx.textAlign='center';ctx.fillText('★',x,y-s*.65);}else if(o.kind==='gate'){poly([[x-s,y],[x-s*.65,y-s*1.5],[x+s*.65,y-s*1.5],[x+s,y]],'#f7a341','#fff1d5');line(x-s*.8,y-s*.45,x+s*.8,y-s*.45,'#fff',s*.25);}else{poly([[x-s,y],[x-s,y-s*1.2],[x+s,y-s*1.2],[x+s,y]],'#b57a42','#85552d');line(x-s,y-s*1.2,x+s,y,'#e6b677',s*.15);line(x+s,y-s*1.2,x-s,y,'#e6b677',s*.15);}}
   const [x,y]=project(ship,0),s=Math.min(w*.105,58);
   ellipse(x,y+s*.23,s*1.1,s*.3,'#515968');
   if(immune<=0||Math.floor(immune*12)%2===0){for(const side of [-1,1]){ellipse(x+side*s*.78,y+s*.05,s*.32,s*.48,'#303b49');ellipse(x+side*s*.78,y+s*.08,s*.17,s*.24,'#b9d2df');}poly([[x-s*.75,y+s*.22],[x-s*.7,y-s*.55],[x-s*.36,y-s*.9],[x+s*.36,y-s*.9],[x+s*.7,y-s*.55],[x+s*.75,y+s*.22]],'#f58a28','#b75b19');ellipse(x,y-s*.52,s*.44,s*.35,'#a6e9ff');ellipse(x,y-s*.62,s*.25,s*.24,'#ffe0a3');ellipse(x,y-s*.75,s*.29,s*.19,'#ef5350');ctx.fillStyle='#fff1a5';ctx.fillRect(x-s*.58,y-s*.03,s*.24,s*.16);ctx.fillRect(x+s*.34,y-s*.03,s*.24,s*.16);poly([[x-s*.65,y+s*.16],[x+s*.65,y+s*.16],[x+s*.5,y+s*.34],[x-s*.5,y+s*.34]],'#ffb94d');}
   if(boost>0){ellipse(x,y+s*.6,s*.25,s*.35,'#fff0a0');ellipse(x,y+s*.9,s*.15,s*.3,col);}
   if(phase>0){ctx.strokeStyle='#d2a2ff';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x,y-s*.2,s*1.2,s,0,0,7);ctx.stroke();}
   if(!done)frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);return()=>{cancelAnimationFrame(frame);window.removeEventListener('keydown',keys);document.removeEventListener('visibilitychange',visibility);};
 },[run,mode]);
 const active=status==='playing'&&!paused;
 const progress=mode==='campaign'?Math.min(100,hud.distance/14):hud.distance%350/3.5;
 return <section className="rush-screen" dir="ltr">
 <style>{`
 .rush-screen{position:fixed;inset:0;z-index:1000;overflow:hidden;background:#78d5f4;color:white;font-family:ui-rounded,'Trebuchet MS',system-ui,sans-serif;isolation:isolate;user-select:none}
 .rush-screen *{box-sizing:border-box}
 .rush-screen button{font:inherit;cursor:pointer;touch-action:manipulation;color:white;border:2px solid #ffffffb0;font-weight:900;text-shadow:0 2px 1px #0004;box-shadow:0 5px 0 #173b4770,0 8px 16px #173b4730}
 .rush-screen button:active{transform:translateY(3px);box-shadow:0 2px 0 #173b4770}
 .rush-screen button:disabled{opacity:.45;cursor:default}
 .rush-top{position:absolute;top:calc(env(safe-area-inset-top) + 12px);left:12px;right:12px;display:flex;align-items:flex-start;justify-content:space-between;gap:8px;pointer-events:none}
 .rush-top button{pointer-events:auto;width:46px;height:46px;border-radius:16px;background:linear-gradient(#56b6ff,#2476cb);font-size:23px}
 .rush-stats{display:flex;flex-direction:column;align-items:center;gap:5px;min-width:0}
 .rush-pill{background:#173e5bd9;border:2px solid #fff9;border-radius:24px;padding:5px 13px;box-shadow:0 3px 8px #174a6540;font-weight:900;white-space:nowrap}
 .rush-hearts{font-size:24px;letter-spacing:2px;filter:drop-shadow(0 2px 1px #7e304a)}
 .rush-progress{position:absolute;top:calc(env(safe-area-inset-top) + 110px);left:50%;transform:translateX(-50%);width:min(65%,340px);text-align:center;pointer-events:none;font-weight:900;text-shadow:0 2px 3px #245d49}
 .rush-track{height:12px;border:2px solid white;border-radius:20px;background:#173e5b99;overflow:hidden;margin-top:5px}
 .rush-fill{height:100%;border-radius:20px;background:linear-gradient(#fff584,#ffb32d);transition:width .12s}
 .rush-bottom{position:absolute;bottom:calc(env(safe-area-inset-bottom) + 24px);left:18px;right:18px;display:flex;justify-content:space-between;align-items:end;pointer-events:none}
 .rush-power{pointer-events:auto;width:76px;height:76px;border-radius:50%;display:grid;place-content:center;text-align:center;line-height:1.1}
 .rush-power b{font-size:30px}.rush-power small{font-size:11px}
 .rush-overlay{position:absolute;inset:0;display:grid;place-items:center;padding:24px;background:linear-gradient(160deg,#54c8f6a8,#126b3d9e);backdrop-filter:blur(5px)}
 .rush-menu{width:min(100%,390px);text-align:center;padding:30px 22px;border-radius:32px;border:3px solid #fff;background:linear-gradient(155deg,#fffbe8,#e0f8b8);color:#24553a;box-shadow:0 12px 0 #256a4c70,0 24px 60px #173b4750}
 .rush-menu h2{font-size:clamp(36px,10vw,58px);line-height:.95;margin:14px 0;color:#ffad24;-webkit-text-stroke:1px #a55c15;text-shadow:0 4px 0 #a55c15;font-weight:1000;letter-spacing:-2px}
 .rush-menu button{display:block;width:100%;padding:15px;border-radius:19px;margin-top:12px;font-size:19px;background:linear-gradient(#80d94d,#319c44)}
 .rush-menu button.rush-secondary{background:linear-gradient(#62c5ff,#307acb)}
 `}</style>
 <div style={{position:'absolute',inset:0}}><canvas ref={canvas} aria-label="Track Rush race track" style={{display:'block',width:'100%',height:'100%',touchAction:'none'}} onPointerDown={e=>{if(status!=='playing'||paused||drag.current!==null)return;drag.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);steer(e.clientX,e.currentTarget);}} onPointerMove={e=>{if(status==='playing'&&!paused&&drag.current===e.pointerId)steer(e.clientX,e.currentTarget);}} onPointerUp={e=>{if(drag.current===e.pointerId)drag.current=null;}} onPointerCancel={e=>{if(drag.current===e.pointerId)drag.current=null;}} onLostPointerCapture={e=>{if(drag.current===e.pointerId)drag.current=null;}}/></div>
 <div className="rush-top"><button aria-label={ar?'خروج':'Exit'} onClick={onExit}>‹</button><div className="rush-stats"><div className="rush-pill">🟡 {hud.coins}　⭐ {hud.score}</div><div className="rush-hearts" aria-label={hud.hp+' / 3'}>{'❤️'.repeat(hud.hp)}{'🤍'.repeat(3-hud.hp)}</div></div><button aria-label={ar?'إيقاف':'Pause'} disabled={status!=='playing'} onClick={togglePause}>{paused?'▶':'Ⅱ'}</button></div>
 <div className="rush-progress"><small>{zones[hud.zone]} · {hud.distance} m</small><div className="rush-track"><div className="rush-fill" style={{width:progress+'%'}}/></div></div>
 {active&&<div className="rush-bottom"><button className="rush-power" style={{background:'linear-gradient(#b9a0ff,#7650d8)'}} disabled={hud.energy<25} onClick={()=>{input.current.phase=true;}}><b>🛡️</b><small>{ar?'درع':'SHIELD'}</small></button><div style={{textAlign:'center',textShadow:'0 2px 4px #234',fontWeight:800}}><small>{ar?'اسحب للتحرك':'DRAG TO STEER'}</small><div className="rush-track" style={{width:88}}><div className="rush-fill" style={{width:hud.energy+'%'}}/></div></div><button className="rush-power" style={{background:'linear-gradient(#ffdf57,#ff8b25)'}} disabled={hud.energy<40} onClick={()=>{input.current.boost=true;}}><b>⚡</b><small>{ar?'سرعة':'BOOST'}</small></button></div>}
 {!active&&<div className="rush-overlay"><div className="rush-menu"><small style={{fontWeight:900,letterSpacing:2}}>YUMES PLAY ORIGINAL</small><div style={{fontSize:54}}>🏎️</div><h2>YUMES<br/>RUSH</h2><p style={{fontWeight:800}}>{paused?(ar?'متوقف مؤقتًا':'Paused'):status==='won'?(ar?'أحسنت!':'Amazing!'):status==='lost'?(ar?'حاول مرة أخرى':'Great try!'):(ar?'مغامرات في الوادي الأخضر':'Little Roads. Big Adventures.')}</p><div style={{fontWeight:900}}>🏆 {best} {status==='menu'?'': ' · 🟡 '+hud.coins}</div>{paused?<button onClick={togglePause}>{ar?'استكمال':'Resume'}</button>:<><button onClick={()=>start('campaign')}>▶ {ar?'العب الآن':'Play adventure'}</button><button className="rush-secondary" onClick={()=>start('endless')}>{ar?'سباق بلا نهاية':'Endless ride'}</button></>}<button className="rush-secondary" onClick={onExit}>{ar?'رجوع':'Back to games'}</button></div></div>}
 </section>;
}

export { Environment as NeonRush } from './Environment';
