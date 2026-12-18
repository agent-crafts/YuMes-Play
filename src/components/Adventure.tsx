import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {Pause,Play,RotateCcw,Volume2,VolumeX,Heart,Leaf,Flag,Star,ArrowRight,Swords} from 'lucide-react';
import {ForestAudio} from '../games/adventure/audio';
import {levelTitles,type Input,type Snapshot,type Result} from '../games/adventure/level';
import {saveResult} from '../core/journey';
import './adventure.css';
const initial:Snapshot={hp:5,shards:0,enemies:0,boss:8,checkpoint:0,deaths:0,phase:'forest',x:105,time:0};
export function Adventure({ar,onExit,levelId=1}:{ar:boolean;onExit:()=>void;levelId?:number}){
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
 const speak=(line:string)=>{if(!unlocked.current||muted||!('speechSynthesis' in window))return;const synth=window.speechSynthesis;if(synth.speaking||synth.pending)synth.cancel();const lang=ar?'ar-EG':'en-US';const voice=synth.getVoices().find(v=>v.localService&&v.lang.toLowerCase()===lang.toLowerCase())??synth.getVoices().find(v=>v.lang.toLowerCase()===lang.toLowerCase())??synth.getVoices().find(v=>v.lang.toLowerCase().startsWith(ar?'ar':'en'));const u=new SpeechSynthesisUtterance(line);u.lang=lang;if(voice)u.voice=voice;u.volume=1;u.rate=.98;u.pitch=1.05;synth.resume();synth.speak(u);};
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
  void import('../games/adventure/scene').then(({launch})=>{if(disposed||!root.current)return;instance=launch(root.current,{keys:input.current,pauseState:pauseState.current,audio:sound,ar,attemptId,ready:()=>{if(!disposed)setReady(true);},update:s=>{if(!disposed)setState(s);},finish:r=>{if(disposed)return;input.current.clear();if(r.success)saveResult(r.gameId,r.levelId,{score:r.score,stars:r.stars,shards:r.shards});setResult(r);}},levelId);game.current=instance;}).catch(()=>{if(!disposed)setError(true);});
  return()=>{disposed=true;clearControls();instance?.destroy(true);game.current=null;sound.destroy();audio.current=null;};
 },[attempt,ar]);
 useLayoutEffect(()=>{pauseState.current.paused=paused||exit||!!result;const sound=audio.current;if(!sound)return;sound.muted=muted;if(paused||result||exit||muted)sound.pause();else if(ready)sound.start();if(paused||exit||result){clearControls();game.current?.scene.pause('forest');}else if(ready)game.current?.scene.resume('forest');},[paused,exit,result,muted,ready]);
 useEffect(()=>{
  const mapping:Record<string,Input>={ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',ArrowUp:'jump',w:'jump',' ':'jump',x:'attack',j:'attack',ArrowDown:'slide',s:'slide'};
  const down=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();setPaused(true);return;}const key=mapping[e.key];if(key){if(!unlocked.current){unlocked.current=true;speak(cheer||(ar?'يلا يا مسك، ورّينا شطارتك!':'Come on Mesk, you can do it!'));}e.preventDefault();if(!paused&&!exit&&!result){input.current.add(key);if(!muted)audio.current?.start();}}};
  const up=(e:KeyboardEvent)=>{const k=mapping[e.key];if(k)input.current.delete(k);};
  const blur=()=>{clearControls();setPaused(true);};const visibility=()=>{if(document.hidden)blur();};
  window.addEventListener('keydown',down,true);window.addEventListener('keyup',up);window.addEventListener('blur',blur);document.addEventListener('visibilitychange',visibility);
  return()=>{window.removeEventListener('keydown',down,true);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',visibility);};
 },[paused,exit,result,muted,cheer]);
 const release=(e:React.PointerEvent<HTMLDivElement>)=>{touch.current.delete(e.pointerId);};
 const gestureDown=(e:React.PointerEvent<HTMLDivElement>)=>{if(!ready||paused||exit||result)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);touch.current.set(e.pointerId,{x:e.clientX,y:e.clientY,moved:false,timer:0});};
 const gestureMove=(e:React.PointerEvent<HTMLDivElement>)=>{const p=touch.current.get(e.pointerId);if(!p||p.moved)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;if(Math.abs(dy)>=25&&Math.abs(dy)>Math.abs(dx)){p.moved=true;pulse(dy<0?'jump':'slide',210);}};
 const buttonDown=(e:React.PointerEvent<HTMLButtonElement>,key:Input)=>{if(!ready||paused||exit||result)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);if(!unlocked.current){unlocked.current=true;if(cheer)speak(cheer);}if(!muted)audio.current?.start();if(key==='attack')pulse(key,190);else input.current.add(key);};
 const stopMove=()=>{input.current.delete('right');};
 const restart=()=>setAttempt(a=>a+1);
 return <section className="adventure" onClickCapture={e=>{if(Date.now()<swallowClickUntil.current){e.preventDefault();e.stopPropagation();}}} aria-label={t('YuMes Adventure game','لعبة مغامرة YuMes')}>
 <header className="adventure-top"><div><span className="adventure-eyebrow">{t('EMERALD VALLEY • LEVEL '+levelId,'وادي الزمرد • المستوى '+levelId)}</span><h2>{levelTitles[levelId-1][ar?1:0]}</h2></div><div className="adventure-actions"><button aria-label={t('Sound','الصوت')} onClick={()=>setMuted(m=>!m)}>{muted?<VolumeX/>:<Volume2/>}</button><button aria-label={t('Pause','إيقاف مؤقت')} onClick={()=>setPaused(p=>!p)} disabled={!!result}>{paused?<Play/>:<Pause/>}</button><button aria-label={t('Exit level','خروج من المستوى')} onClick={()=>result?onExit():setExit(true)}>×</button></div></header>
 <div className="adventure-hud" dir="ltr" data-position={state.x} data-checkpoint={state.checkpoint} data-boss={state.boss} data-phase={state.phase} data-health={state.hp}><span className="hearts" aria-label={state.hp+' health'}>{Array.from({length:5},(_,i)=><Heart key={i} size={19} fill={i<state.hp?'#fa9d85':'none'} color={i<state.hp?'#fa9d85':'#52685d'}/>)}</span><span><Leaf size={17}/>{state.shards}/10</span><span><Flag size={16}/>{state.checkpoint}/2</span><span>{Math.floor(state.time/60)}:{String(state.time%60).padStart(2,'0')}</span></div>
 <div className="adventure-meter"><i style={{width:Math.min(100,state.x/5700*100)+'%'}}/></div>
 <div className="adventure-viewport" dir="ltr"><div ref={root} className="adventure-canvas" aria-label="Emerald Forest gameplay"/><div className="gesture-surface" aria-label={t('Swipe up to jump, down to crawl','اسحب لفوق عشان تنط، ولتحت عشان تزحف')} onContextMenu={e=>e.preventDefault()} onPointerDown={gestureDown} onPointerMove={gestureMove} onPointerUp={e=>release(e)} onPointerCancel={e=>release(e)} onLostPointerCapture={e=>release(e)}/>
 {ready&&!paused&&!exit&&!result&&<div style={{position:'absolute',bottom:'calc(env(safe-area-inset-bottom, 0px) + 76px)',left:16,right:16,zIndex:3,display:'flex',justifyContent:'space-between',pointerEvents:'none'}}><button aria-label={t('Move','حركة')} style={{pointerEvents:'auto',touchAction:'none',width:64,height:64,borderRadius:'50%',background:'#13231dcc'}} onPointerDown={e=>buttonDown(e,'right')} onPointerUp={stopMove} onPointerCancel={stopMove} onLostPointerCapture={stopMove}><ArrowRight size={30}/></button><button aria-label={t('Attack','ضرب')} style={{pointerEvents:'auto',touchAction:'none',width:64,height:64,borderRadius:'50%',background:'#13231dcc'}} onPointerDown={e=>buttonDown(e,'attack')}><Swords size={30}/></button></div>}
 {cheer&&!paused&&!exit&&!result&&<div dir={ar?'rtl':'ltr'} role="status" className="mesk-cheer">{cheer}</div>}
 {!ready&&!error&&<div className="game-overlay"><div className="game-result"><h3>{t('Entering the forest…','جارٍ دخول الغابة…')}</h3></div></div>}
 {error&&<div className="game-overlay"><div className="game-result"><h3>{t('Could not load the game','تعذر تحميل اللعبة')}</h3><button onClick={restart}>{t('Retry','إعادة المحاولة')}</button></div></div>}
 {(paused||exit||result)&&!error&&<div className="game-overlay" dir={ar?'rtl':'ltr'}><div className="game-result">
 {result?<><div className="result-stars">{Array.from({length:3},(_,i)=><Star key={i} fill={i<result.stars?'#f5d17a':'none'} color="#f5d17a" size={34}/>)}</div><h3>{result.success?t('Forest restored!','رجّعتي الغابة يا بطلة!'):t('The forest awaits','الغابة في انتظارك')}</h3><p>{result.success?t('You did it, Mesk!','برافو يا مسك! عملتيها!'):t('Try again, Mesk!','معلش يا مسك، حاولي تاني!')}</p><p>{result.success?t('Score: ','النقاط: ')+result.score:t('Five falls. Try a fresh attempt.','معلش يا مسك، جربي تاني.')} · {result.shards}/10 {t('shards','شظايا')}</p><button className="game-primary" onClick={restart}>{result.success?t('Replay level','إعادة المستوى'):t('Try again','جربي تاني')}</button><button onClick={onExit}>{t('Back to journey','العودة للرحلة')}</button></>:exit?<><h3>{t('Leave this level?','تغادر المستوى؟')}</h3><p>{t('Your current attempt will be lost. Best results stay saved.','ستفقد المحاولة الحالية، وستبقى أفضل نتائجك محفوظة.')}</p><button className="game-primary" onClick={()=>setExit(false)}>{t('Keep playing','تابع اللعب')}</button><button onClick={onExit}>{t('Leave','غادر')}</button></>:<><h3>{t('Paused','متوقف مؤقتًا')}</h3><button className="game-primary" onClick={()=>setPaused(false)}>{t('Resume','استئناف')}</button><button onClick={restart}><RotateCcw size={17}/>{t('Restart','إعادة')}</button></>}
 </div></div>}
 </div>
 <div className="adventure-objective" role="status">{state.phase==='boss'?t('Arena · move freely, dodge the glowing slam, then strike','خلي بالك من ضربات الحارس يا مسك واضربيه بالسيف!'):state.phase==='exit'?t('Guardian defeated! Reach the portal.','عاش يا مسك! كمّلي للبوابة.'):t('Hold move · collect emerald shards and avoid obstacles.','دوسي على زر الحركة واجمعي الجواهر يا مسك!')}{state.phase==='boss'&&<span className="boss-health"><i style={{width:state.boss/8*100+'%'}}/></span>}</div>
 <p className="gesture-guide">{t('Hold move · Swipe ↑ jump · ↓ crawl · Sword attack','دوسي للحركة · اسحبي لفوق للنط · لتحت للزحف · زر السيف للضرب')}</p>
 <p className="keyboard-guide">{t('Hold → to move · Space jump · ↓ crawl · X attack','السهم للحركة · مسافة للنط · لتحت للزحف · X للضرب')}</p>
 </section>;
}

