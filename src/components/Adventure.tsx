import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {Pause,Play,RotateCcw,Volume2,VolumeX,Heart,Leaf,Flag,Star} from 'lucide-react';
import {ForestAudio} from '../games/adventure/audio';
import type {Input,Snapshot,Result} from '../games/adventure/level';
import {saveResult} from '../core/journey';
import './adventure.css';
const initial:Snapshot={hp:5,shards:0,enemies:0,boss:8,checkpoint:0,deaths:0,phase:'forest',x:105,time:0};
export function Adventure({ar,onExit}:{ar:boolean;onExit:()=>void}){
 const root=useRef<HTMLDivElement>(null), input=useRef(new Set<Input>()), audio=useRef<ForestAudio|null>(null), game=useRef<import('phaser').Game|null>(null);
 const pauseState=useRef({paused:false});
 const swallowClickUntil=useRef(0);
 const touch=useRef(new Map<number,{x:number;y:number;moved:boolean;axis?:'horizontal'|'vertical';direction?:Input;timer:number}>());
 const pulses=useRef(new Map<Input,number>());
 const clearControls=()=>{for(const p of touch.current.values())window.clearTimeout(p.timer);touch.current.clear();for(const timer of pulses.current.values())window.clearTimeout(timer);pulses.current.clear();input.current.clear();};
 const pulse=(key:Input,duration=190)=>{const timer=pulses.current.get(key);if(timer!==undefined)window.clearTimeout(timer);input.current.add(key);pulses.current.set(key,window.setTimeout(()=>{input.current.delete(key);pulses.current.delete(key);},duration));};
 const [attempt,setAttempt]=useState(0),[state,setState]=useState(initial),[ready,setReady]=useState(false),[paused,setPaused]=useState(false),[exit,setExit]=useState(false),[muted,setMuted]=useState(false),[result,setResult]=useState<Result|null>(null),[error,setError]=useState(false);
 const t=(en:string,arabic:string)=>ar?arabic:en;
 const [cheer,setCheer]=useState('');
 const previous=useRef(initial), lastCheer=useRef(-20), unlocked=useRef(false), sequence=useRef(0), idleSince=useRef(0);
 const speak=(line:string)=>{if(!unlocked.current||muted||!('speechSynthesis' in window))return;const synth=window.speechSynthesis;if(synth.speaking)return;const lang=ar?'ar-EG':'en-US';const voice=synth.getVoices().find(v=>v.localService&&v.lang.toLowerCase()===lang.toLowerCase())??synth.getVoices().find(v=>v.localService&&v.lang.startsWith(ar?'ar':'en'));if(!voice)return;const u=new SpeechSynthesisUtterance(line);u.lang=lang;u.voice=voice;u.rate=1.05;u.pitch=1.12;synth.speak(u);};
 useEffect(()=>{previous.current=initial;lastCheer.current=-20;idleSince.current=0;sequence.current=0;setCheer('');return()=>{if('speechSynthesis' in window)window.speechSynthesis.cancel();};},[attempt,ar]);
 useEffect(()=>{if(paused||exit||muted||result||!ready){if('speechSynthesis' in window)window.speechSynthesis.cancel();} },[paused,exit,muted,result,ready]);
 useEffect(()=>{if(!ready||paused||exit)return;const old=previous.current;previous.current=state;if(Math.abs(state.x-old.x)>2)idleSince.current=state.time;
 let lines:string[][]|undefined;let urgent=false;
 if(result){lines=result.success?[['You did it, Mesk!','برافو يا مسك! عملتيها!']]:[['Try again, Mesk!','معلش يا مسك، حاولي تاني!']];urgent=true;}
 else if(state.boss===0&&old.boss>0){lines=[['Amazing, Mesk!','الله عليكي يا مسك!']];urgent=true;}
 else if(state.deaths>old.deaths){lines=[['Come on, Mesk, try again!','يلا يا مسك، حاولي تاني!']];urgent=true;}
 else if(state.phase==='boss'&&old.phase!=='boss'){lines=[['You can do it, Mesk!','متخافيش يا مسك، إنتِ قدها!']];urgent=true;}
 else if(state.hp<old.hp){lines=state.hp<=2?[['Careful, Mesk!','خلي بالك من نفسك يا مسك!']]:[['Keep going, Mesk!','سلامتك يا مسك، كمّلي!']];}
 else if(state.checkpoint>old.checkpoint)lines=[['Great job, Mesk!','جدعة يا مسك!']];
 else if(state.shards>old.shards||state.enemies>old.enemies)lines=[['Well done, Mesk!','برافو عليكي يا مسك!'],['Nice one!','عاش يا مسك!'],['Keep it up!','أيوه كده يا بطلة!']];
 else if(lastCheer.current===-20)lines=[['Let’s go, Mesk!','يلا يا مسك، ورّينا شطارتك!']];
 else if(state.time-idleSince.current>=15)lines=[['Ready, Mesk?','جاهزة يا مسك؟ يلا نكمّل!']];
 else if(state.time-lastCheer.current>=22)lines=[['Keep going, Mesk!','كمّلي يا مسك، إحنا معاكي!'],['Look how far you’ve come!','بصي إنتِ وصلتي لفين!']];
 if(!lines||(!urgent&&state.time-lastCheer.current<7))return;lastCheer.current=state.time;const line=lines[sequence.current++%lines.length][ar?1:0];setCheer(line);speak(line);
 },[state,ready,paused,exit,result,ar]);
 useEffect(()=>{if(!cheer)return;const timer=window.setTimeout(()=>setCheer(''),3500);return()=>window.clearTimeout(timer);},[cheer]);
 useEffect(()=>{
  let disposed=false;const sound=new ForestAudio();audio.current=sound;let instance:import('phaser').Game|undefined;
  setReady(false);setPaused(false);setExit(false);setResult(null);setError(false);setState(initial);swallowClickUntil.current=0;clearControls();
  const attemptId=globalThis.crypto?.randomUUID?.()??String(Date.now())+'-'+attempt;
  void import('../games/adventure/scene').then(({launch})=>{if(disposed||!root.current)return;instance=launch(root.current,{keys:input.current,pauseState:pauseState.current,audio:sound,ar,attemptId,ready:()=>{if(!disposed)setReady(true);},update:s=>{if(!disposed)setState(s);},finish:r=>{if(disposed)return;input.current.clear();if(r.success)saveResult(r.gameId,r.levelId,{score:r.score,stars:r.stars,shards:r.shards});setResult(r);}});game.current=instance;}).catch(()=>{if(!disposed)setError(true);});
  return()=>{disposed=true;clearControls();instance?.destroy(true);game.current=null;sound.destroy();audio.current=null;};
 },[attempt,ar]);
 useLayoutEffect(()=>{pauseState.current.paused=paused||exit||!!result;const sound=audio.current;if(!sound)return;sound.muted=muted;if(paused||result||exit||muted)sound.pause();else if(ready)sound.start();if(paused||exit||result){clearControls();game.current?.scene.pause('forest');}else if(ready)game.current?.scene.resume('forest');},[paused,exit,result,muted,ready]);
 useEffect(()=>{
  const mapping:Record<string,Input>={ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',ArrowUp:'jump',w:'jump',' ':'jump',x:'attack',j:'attack',ArrowDown:'slide',s:'slide'};
  const down=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();setPaused(true);return;}const key=mapping[e.key];if(key){if(!unlocked.current){unlocked.current=true;if(cheer)speak(cheer);}e.preventDefault();if(!paused&&!exit&&!result){input.current.add(key);if(!muted)audio.current?.start();}}};
  const up=(e:KeyboardEvent)=>{const k=mapping[e.key];if(k)input.current.delete(k);};
  const blur=()=>{clearControls();setPaused(true);};const visibility=()=>{if(document.hidden)blur();};
  window.addEventListener('keydown',down,true);window.addEventListener('keyup',up);window.addEventListener('blur',blur);document.addEventListener('visibilitychange',visibility);
  return()=>{window.removeEventListener('keydown',down,true);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',visibility);};
 },[paused,exit,result,muted,cheer]);
 const release=(e:React.PointerEvent<HTMLDivElement>,cancel=false)=>{const p=touch.current.get(e.pointerId);if(!p){if(swallowClickUntil.current===Infinity){swallowClickUntil.current=Date.now()+500;if(!cancel)e.preventDefault();}return;}window.clearTimeout(p.timer);touch.current.delete(e.pointerId);if(p.direction&&!Array.from(touch.current.values()).some(g=>g.direction===p.direction))input.current.delete(p.direction);if(!cancel&&!p.moved&&!paused)pulse('attack');};
 const gestureDown=(e:React.PointerEvent<HTMLDivElement>)=>{if(!ready||paused||exit||result)return;if(!unlocked.current){unlocked.current=true;if(cheer)speak(cheer);}e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
  const id=e.pointerId;const timer=window.setTimeout(()=>{const p=touch.current.get(id);if(p&&!p.moved){p.moved=true;swallowClickUntil.current=Infinity;pauseState.current.paused=true;clearControls();game.current?.scene.pause('forest');setPaused(true);}},450);
  touch.current.set(id,{x:e.clientX,y:e.clientY,moved:false,timer});if(!muted)audio.current?.start();};
 const gestureMove=(e:React.PointerEvent<HTMLDivElement>)=>{const p=touch.current.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;
  if(Math.hypot(dx,dy)>12){p.moved=true;window.clearTimeout(p.timer);}
  if(!p.axis&&Math.max(Math.abs(dx),Math.abs(dy))>=25){p.axis=Math.abs(dy)>Math.abs(dx)?'vertical':'horizontal';if(p.axis==='vertical')pulse(dy<0?'jump':'slide',210);}
  if(p.axis==='horizontal'&&state.phase==='boss'){const dir:Input|undefined=Math.abs(dx)<14?undefined:dx>0?'right':'left';if(p.direction&&p.direction!==dir)input.current.delete(p.direction);p.direction=dir;if(dir)input.current.add(dir);}
 };
 const restart=()=>setAttempt(a=>a+1);
 return <section className="adventure" onClickCapture={e=>{if(Date.now()<swallowClickUntil.current){e.preventDefault();e.stopPropagation();}}} aria-label={t('YuMes Adventure game','لعبة مغامرة YuMes')}>
 <header className="adventure-top"><div><span className="adventure-eyebrow">{t('EMERALD FOREST • LEVEL 01','غابة الزمرد • المستوى ١')}</span><h2>{t('The Emerald Awakening','صحوة الزمرد')}</h2></div><div className="adventure-actions"><button aria-label={t('Sound','الصوت')} onClick={()=>setMuted(m=>!m)}>{muted?<VolumeX/>:<Volume2/>}</button><button aria-label={t('Pause','إيقاف مؤقت')} onClick={()=>setPaused(p=>!p)} disabled={!!result}>{paused?<Play/>:<Pause/>}</button><button aria-label={t('Exit level','خروج من المستوى')} onClick={()=>result?onExit():setExit(true)}>×</button></div></header>
 <div className="adventure-hud" dir="ltr" data-position={state.x} data-checkpoint={state.checkpoint} data-boss={state.boss} data-phase={state.phase} data-health={state.hp}><span className="hearts" aria-label={state.hp+' health'}>{Array.from({length:5},(_,i)=><Heart key={i} size={19} fill={i<state.hp?'#fa9d85':'none'} color={i<state.hp?'#fa9d85':'#52685d'}/>)}</span><span><Leaf size={17}/>{state.shards}/10</span><span><Flag size={16}/>{state.checkpoint}/2</span><span>{Math.floor(state.time/60)}:{String(state.time%60).padStart(2,'0')}</span></div>
 <div className="adventure-meter"><i style={{width:Math.min(100,state.x/5700*100)+'%'}}/></div>
 <div className="adventure-viewport" dir="ltr"><div ref={root} className="adventure-canvas" aria-label="Emerald Forest gameplay"/><div className="gesture-surface" aria-label={state.phase==='boss'?t("Drag to move in the arena; swipe up to jump, tap to strike","اسحب للحركة في الساحة، لأعلى للقفز، المس للهجوم"):t("Auto-run: swipe up to jump, down to slide, tap to strike, hold to pause","جري تلقائي: اسحب لأعلى للقفز، لأسفل للانزلاق، المس للهجوم، اضغط مطولًا للإيقاف")} onContextMenu={e=>e.preventDefault()} onPointerDown={gestureDown} onPointerMove={gestureMove} onPointerUp={e=>release(e)} onPointerCancel={e=>release(e,true)} onLostPointerCapture={e=>release(e,true)}/>
 {cheer&&!paused&&!exit&&!result&&<div dir={ar?'rtl':'ltr'} role="status" className="mesk-cheer">{cheer}</div>}
 {!ready&&!error&&<div className="game-overlay"><div className="game-result"><h3>{t('Entering the forest…','جارٍ دخول الغابة…')}</h3></div></div>}
 {error&&<div className="game-overlay"><div className="game-result"><h3>{t('Could not load the game','تعذر تحميل اللعبة')}</h3><button onClick={restart}>{t('Retry','إعادة المحاولة')}</button></div></div>}
 {(paused||exit||result)&&!error&&<div className="game-overlay" dir={ar?'rtl':'ltr'}><div className="game-result">
 {result?<><div className="result-stars">{Array.from({length:3},(_,i)=><Star key={i} fill={i<result.stars?'#f5d17a':'none'} color="#f5d17a" size={34}/>)}</div><h3>{result.success?t('Forest restored!','استعدت الغابة!'):t('The forest awaits','الغابة في انتظارك')}</h3><p>{result.success?t('You did it, Mesk!','برافو يا مسك! عملتيها!'):t('Try again, Mesk!','معلش يا مسك، حاولي تاني!')}</p><p>{result.success?t('Score: ','النقاط: ')+result.score:t('Five falls. Try a fresh attempt.','خمس سقطات. جرب مرة أخرى.')} · {result.shards}/10 {t('shards','شظايا')}</p><button className="game-primary" onClick={restart}>{result.success?t('Replay level','إعادة المستوى'):t('Try again','حاول مجددًا')}</button><button onClick={onExit}>{t('Back to journey','العودة للرحلة')}</button></>:exit?<><h3>{t('Leave this level?','تغادر المستوى؟')}</h3><p>{t('Your current attempt will be lost. Best results stay saved.','ستفقد المحاولة الحالية، وستبقى أفضل نتائجك محفوظة.')}</p><button className="game-primary" onClick={()=>setExit(false)}>{t('Keep playing','تابع اللعب')}</button><button onClick={onExit}>{t('Leave','غادر')}</button></>:<><h3>{t('Paused','متوقف مؤقتًا')}</h3><button className="game-primary" onClick={()=>setPaused(false)}>{t('Resume','استئناف')}</button><button onClick={restart}><RotateCcw size={17}/>{t('Restart','إعادة')}</button></>}
 </div></div>}
 </div>
 <div className="adventure-objective" role="status">{state.phase==='boss'?t('Arena · move freely, dodge the glowing slam, then strike','ساحة الحارس · تحكّمي بالحركة وتفادي الضربة ثم هاجمي'):state.phase==='exit'?t('Guardian defeated! Reach the portal.','هُزم الحارس! اعبر البوابة.'):t('Auto-run · collect emerald shards and avoid obstacles.','جري تلقائي · اجمعي شظايا الزمرد وتفادي العقبات.')}{state.phase==='boss'&&<span className="boss-health"><i style={{width:state.boss/8*100+'%'}}/></span>}</div>
 <p className="gesture-guide">{state.phase==='boss'?t('Drag ← → · Swipe ↑ jump · Tap strike · Hold pause','اسحبي يمينًا أو يسارًا · لأعلى للقفز · لمسة للهجوم · ضغطة مطولة للإيقاف'):t('Swipe ↑ jump · ↓ slide · Tap strike · Hold pause','اسحبي لأعلى للقفز · لأسفل للانزلاق · لمسة للهجوم · ضغطة مطولة للإيقاف')}</p>
 <p className="keyboard-guide">{state.phase==='boss'?t('← → / A D move · Space jump · X strike · Esc pause','الأسهم للحركة · مسافة للقفز · X للهجوم · Esc للإيقاف'):t('Auto-run · Space jump · ↓ / S slide · X strike · Esc pause','جري تلقائي · مسافة للقفز · ↓ / S للانزلاق · X للهجوم · Esc للإيقاف')}</p>
 </section>;
}

