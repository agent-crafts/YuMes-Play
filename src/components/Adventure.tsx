import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {Pause,Play,RotateCcw,Volume2,VolumeX,Heart,Star,ArrowRight,ArrowLeft,ArrowUp,Gem,Swords} from 'lucide-react';
import {ForestAudio} from '../games/adventure/audio';
import {levelTitles,type Input,type Snapshot,type Result} from '../games/adventure/level';
import {saveResult} from '../core/journey';
import './adventure.css';
const spokenArabic:Record<string,string>={
  "برافو يا مسك! عملتيها!": "بْرَافُو يَا مِسْك! عَمَلْتِيهَا!",
  "معلش يا مسك، حاولي تاني!": "مَعْلِشّ يَا مِسْك، حَاوْلِي تَانِي!",
  "الله عليكي يا مسك!": "اللَّه عَلِيكِي يَا مِسْك!",
  "يلا يا مسك، حاولي تاني!": "يَلَّا يَا مِسْك، حَاوْلِي تَانِي!",
  "متخافيش يا مسك، إنتِ قدها!": "مَتْخَافِيش يَا مِسْك، إِنْتِي أَدَّهَا!",
  "خلي بالك من نفسك يا مسك!": "خَلِّي بَالِك مِنْ نَفْسِك يَا مِسْك!",
  "سلامتك يا مسك، كمّلي!": "سَلَامْتِك يَا مِسْك، كَمِّلِي!",
  "جدعة يا مسك!": "جَدْعَة يَا مِسْك!",
  "برافو عليكي يا مسك!": "بْرَافُو عَلِيكِي يَا مِسْك!",
  "عاش يا مسك!": "عَاش يَا مِسْك!",
  "أيوه كده يا بطلة!": "أَيْوَه كِدَه يَا بَطَلَة!",
  "يلا يا مسك، ورّينا شطارتك!": "يَلَّا يَا مِسْك، وَرِّينَا شَطَارْتِك!",
  "جاهزة يا مسك؟ يلا نكمّل!": "جَاهْزَة يَا مِسْك؟ يَلَّا نْكَمِّل!",
  "كمّلي يا مسك، إحنا معاكي!": "كَمِّلِي يَا مِسْك، إِحْنَا مَعَاكِي!",
  "بصي إنتِ وصلتي لفين!": "بُصِّي إِنْتِي وِصِلْتِي لِفِين!"
};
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
 const speak=(line:string)=>{if(!unlocked.current||muted||!('speechSynthesis' in window))return;const synth=window.speechSynthesis;if(synth.speaking||synth.pending)synth.cancel();const lang=ar?'ar-EG':'en-US';const voice=synth.getVoices().find(v=>v.localService&&v.lang.toLowerCase()===lang.toLowerCase())??synth.getVoices().find(v=>v.lang.toLowerCase()===lang.toLowerCase())??synth.getVoices().find(v=>v.lang.toLowerCase().startsWith(ar?'ar':'en'));const u=new SpeechSynthesisUtterance(ar?(spokenArabic[line]??line):line);u.lang=lang;if(voice)u.voice=voice;u.volume=1;u.rate=ar?.90:.98;u.pitch=1.05;synth.resume();synth.speak(u);};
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
 const buttonDown=(e:React.PointerEvent<HTMLButtonElement>,key:Input)=>{if(!ready||paused||exit||result)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);if(!unlocked.current){unlocked.current=true;speak(cheer||(ar?'يلا يا مسك، ورّينا شطارتك!':'Come on Mesk, you can do it!'));}if(!muted)audio.current?.start();if(key==='attack'||key==='jump')pulse(key,190);else input.current.add(key);};
 const stopMove=(key:Input)=>{input.current.delete(key);};
 const restart=()=>setAttempt(a=>a+1);
 return <section className="adventure" onClickCapture={e=>{if(Date.now()<swallowClickUntil.current){e.preventDefault();e.stopPropagation();}}} aria-label={t('YuMes Adventure game','لعبة مغامرة YuMes')}>

 <div className="adventure-viewport" dir="ltr"><div ref={root} className="adventure-canvas" aria-label="Emerald Forest gameplay"/><div className="gesture-surface" aria-label={t('Swipe up to jump, down to crawl','اسحب لفوق عشان تنط، ولتحت عشان تزحف')} onContextMenu={e=>e.preventDefault()} onPointerDown={gestureDown} onPointerMove={gestureMove} onPointerUp={e=>release(e)} onPointerCancel={e=>release(e)} onLostPointerCapture={e=>release(e)}/>
 <div className="mesk-hud"><div className="mesk-health"><img src={import.meta.env.BASE_URL+'art/adventure/mesk.webp'} alt=""/><div><span>{Array.from({length:3},(_,i)=><Heart key={i} size={24} fill={i<Math.ceil(state.hp*3/5)?'#f43f5e':'#52685d'} color="#ffe3b2"/>)}</span><i><b style={{width:state.hp/5*100+'%'}}/></i><strong>{t('Mesk','مسك')}</strong></div></div><div className="mesk-gems"><Gem color="#ff76dc" fill="#d51caa"/>{state.shards} / 10</div><div className="mesk-stage"><strong>{t('Level '+levelId,'المستوى '+levelId)} - {levelTitles[levelId-1][ar?1:0]}</strong><button aria-label={t('Pause','إيقاف مؤقت')} onClick={()=>setPaused(true)}><Pause/></button></div></div>
 {ready&&!paused&&!exit&&!result&&<div className="mesk-controls">{([['left',ArrowLeft],['right',ArrowRight],['attack',Swords],['jump',ArrowUp]] as const).map(([key,Icon])=><button key={key} aria-label={key} onPointerDown={e=>buttonDown(e,key)} onPointerUp={()=>stopMove(key)} onPointerCancel={()=>stopMove(key)} onLostPointerCapture={()=>stopMove(key)}><Icon size={38}/></button>)}</div>}
 {cheer&&!paused&&!exit&&!result&&<div dir={ar?'rtl':'ltr'} role="status" className="mesk-cheer">{cheer}</div>}
 {!ready&&!error&&<div className="game-overlay"><div className="game-result"><h3>{t('Entering the forest…','جارٍ دخول الغابة…')}</h3></div></div>}
 {error&&<div className="game-overlay"><div className="game-result"><h3>{t('Could not load the game','تعذر تحميل اللعبة')}</h3><button onClick={restart}>{t('Retry','إعادة المحاولة')}</button></div></div>}
 {(paused||exit||result)&&!error&&<div className="game-overlay" dir={ar?'rtl':'ltr'}><div className="game-result">
 {result?<><div className="result-stars">{Array.from({length:3},(_,i)=><Star key={i} fill={i<result.stars?'#f5d17a':'none'} color="#f5d17a" size={34}/>)}</div><h3>{result.success?t('Forest restored!','رجّعتي الغابة يا بطلة!'):t('The forest awaits','الغابة في انتظارك')}</h3><p>{result.success?t('You did it, Mesk!','برافو يا مسك! عملتيها!'):t('Try again, Mesk!','معلش يا مسك، حاولي تاني!')}</p><p>{result.success?t('Score: ','النقاط: ')+result.score:t('Five falls. Try a fresh attempt.','معلش يا مسك، جربي تاني.')} · {result.shards}/10 {t('shards','شظايا')}</p><button className="game-primary" onClick={restart}>{result.success?t('Replay level','إعادة المستوى'):t('Try again','جربي تاني')}</button><button onClick={onExit}>{t('Back to journey','العودة للرحلة')}</button></>:exit?<><h3>{t('Leave this level?','تغادر المستوى؟')}</h3><p>{t('Your current attempt will be lost. Best results stay saved.','ستفقد المحاولة الحالية، وستبقى أفضل نتائجك محفوظة.')}</p><button className="game-primary" onClick={()=>setExit(false)}>{t('Keep playing','تابع اللعب')}</button><button onClick={onExit}>{t('Leave','غادر')}</button></>:<><h3>{t('Paused','متوقف مؤقتًا')}</h3><button className="game-primary" onClick={()=>setPaused(false)}>{t('Resume','استئناف')}</button><button onClick={()=>setMuted(m=>!m)}>{muted?<VolumeX/>:<Volume2/>}</button><button onClick={()=>{setPaused(false);setExit(true);}}>{t('Exit','خروج')}</button><button onClick={restart}><RotateCcw size={17}/>{t('Restart','إعادة')}</button></>}
 </div></div>}
 </div>
 <div className="adventure-objective" role="status">{state.phase==='boss'?t('Arena · move freely, dodge the glowing slam, then strike','خلي بالك من ضربات الحارس يا مسك واضربيه بالسيف!'):state.phase==='exit'?t('Guardian defeated! Reach the portal.','عاش يا مسك! كمّلي للبوابة.'):t('Collect gems and avoid obstacles.','اجمعي الجواهر يا مسك!')}{state.phase==='boss'&&<span className="boss-health"><i style={{width:state.boss/8*100+'%'}}/></span>}</div>
 <p className="gesture-guide">{t('Arrows move · Jump · Sword attack','الأسهم للحركة والقفز · زر السيف للضرب')}</p>
 <p className="keyboard-guide">{t('Hold → to move · Space jump · ↓ crawl · X attack','السهم للحركة · مسافة للنط · لتحت للزحف · X للضرب')}</p>
 </section>;
}

