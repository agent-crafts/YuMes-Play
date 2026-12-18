import {useEffect,useRef,useState} from 'react';
import {Pause,Play,RotateCcw,Volume2,VolumeX,Heart,Leaf,Flag,Star} from 'lucide-react';
import {ForestAudio} from '../games/adventure/audio';
import type {Input,Snapshot,Result} from '../games/adventure/level';
import {saveResult} from '../core/journey';
import './adventure.css';
const initial:Snapshot={hp:5,shards:0,enemies:0,boss:8,checkpoint:0,deaths:0,phase:'forest',x:105,time:0};
export function Adventure({ar,onExit}:{ar:boolean;onExit:()=>void}){
 const root=useRef<HTMLDivElement>(null), input=useRef(new Set<Input>()), audio=useRef<ForestAudio|null>(null), game=useRef<import('phaser').Game|null>(null);
 const [attempt,setAttempt]=useState(0),[state,setState]=useState(initial),[ready,setReady]=useState(false),[paused,setPaused]=useState(false),[exit,setExit]=useState(false),[muted,setMuted]=useState(false),[result,setResult]=useState<Result|null>(null),[error,setError]=useState(false);
 const t=(en:string,arabic:string)=>ar?arabic:en;
 useEffect(()=>{
  let disposed=false;const sound=new ForestAudio();audio.current=sound;let instance:import('phaser').Game|undefined;
  setReady(false);setPaused(false);setExit(false);setResult(null);setError(false);setState(initial);input.current.clear();
  const attemptId=globalThis.crypto?.randomUUID?.()??String(Date.now())+'-'+attempt;
  void import('../games/adventure/scene').then(({launch})=>{if(disposed||!root.current)return;instance=launch(root.current,{keys:input.current,audio:sound,ar,attemptId,ready:()=>{if(!disposed)setReady(true);},update:s=>{if(!disposed)setState(s);},finish:r=>{if(disposed)return;input.current.clear();if(r.success)saveResult(r.gameId,r.levelId,{score:r.score,stars:r.stars,shards:r.shards});setResult(r);}});game.current=instance;}).catch(()=>{if(!disposed)setError(true);});
  return()=>{disposed=true;input.current.clear();instance?.destroy(true);game.current=null;sound.destroy();audio.current=null;};
 },[attempt,ar]);
 useEffect(()=>{const sound=audio.current;if(!sound)return;sound.muted=muted;if(paused||result||exit||muted)sound.pause();else if(ready)sound.start();if(paused||exit||result){input.current.clear();game.current?.scene.pause('forest');}else if(ready)game.current?.scene.resume('forest');},[paused,exit,result,muted,ready]);
 useEffect(()=>{
  const mapping:Record<string,Input>={ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',ArrowUp:'jump',w:'jump',' ':'jump',x:'attack',j:'attack'};
  const down=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();setPaused(true);return;}const key=mapping[e.key];if(key){e.preventDefault();if(!paused&&!exit&&!result){input.current.add(key);if(!muted)audio.current?.start();}}};
  const up=(e:KeyboardEvent)=>{const k=mapping[e.key];if(k)input.current.delete(k);};
  const blur=()=>{input.current.clear();setPaused(true);};const visibility=()=>{if(document.hidden)blur();};
  window.addEventListener('keydown',down,true);window.addEventListener('keyup',up);window.addEventListener('blur',blur);document.addEventListener('visibilitychange',visibility);
  return()=>{window.removeEventListener('keydown',down,true);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',visibility);};
 },[paused,exit,result,muted]);
 const touch=useRef(new Map<number,{x:number;y:number;lastX:number;lastY:number;moved:boolean;direction?:Input}>());
 const release=(e:React.PointerEvent<HTMLDivElement>,cancel=false)=>{const p=touch.current.get(e.pointerId);if(!p)return;touch.current.delete(e.pointerId);if(p.direction&&!Array.from(touch.current.values()).some(g=>g.direction===p.direction))input.current.delete(p.direction);if(!cancel&&!p.moved){input.current.add('attack');window.setTimeout(()=>input.current.delete('attack'),160);}};
 const gestureDown=(e:React.PointerEvent<HTMLDivElement>)=>{if(!ready||paused||exit||result)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);touch.current.set(e.pointerId,{x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,moved:false});if(!muted)audio.current?.start();};
 const gestureMove=(e:React.PointerEvent<HTMLDivElement>)=>{const p=touch.current.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;if(Math.abs(dx)>12||Math.abs(dy)>12)p.moved=true;if(Math.abs(dx)>14){const dir:Input=dx>0?'right':'left';if(p.direction&&p.direction!==dir)input.current.delete(p.direction);p.direction=dir;input.current.add(dir);}else if(p.direction){input.current.delete(p.direction);p.direction=undefined;}if(e.clientY-p.lastY<-24||dy<-35){input.current.add('jump');window.setTimeout(()=>input.current.delete('jump'),190);p.y=e.clientY;}p.lastX=e.clientX;p.lastY=e.clientY;};
 const restart=()=>setAttempt(a=>a+1);
 return <section className="adventure" aria-label={t('YuMes Adventure game','لعبة مغامرة YuMes')}>
 <header className="adventure-top"><div><span className="adventure-eyebrow">{t('EMERALD FOREST • LEVEL 01','غابة الزمرد • المستوى ١')}</span><h2>{t('The Emerald Awakening','صحوة الزمرد')}</h2></div><div className="adventure-actions"><button aria-label={t('Sound','الصوت')} onClick={()=>setMuted(m=>!m)}>{muted?<VolumeX/>:<Volume2/>}</button><button aria-label={t('Pause','إيقاف مؤقت')} onClick={()=>setPaused(p=>!p)} disabled={!!result}>{paused?<Play/>:<Pause/>}</button><button aria-label={t('Exit level','خروج من المستوى')} onClick={()=>result?onExit():setExit(true)}>×</button></div></header>
 <div className="adventure-hud" dir="ltr" data-position={state.x} data-checkpoint={state.checkpoint} data-boss={state.boss}><span className="hearts" aria-label={state.hp+' health'}>{Array.from({length:5},(_,i)=><Heart key={i} size={19} fill={i<state.hp?'#fa9d85':'none'} color={i<state.hp?'#fa9d85':'#52685d'}/>)}</span><span><Leaf size={17}/>{state.shards}/10</span><span><Flag size={16}/>{state.checkpoint}/2</span><span>{Math.floor(state.time/60)}:{String(state.time%60).padStart(2,'0')}</span></div>
 <div className="adventure-meter"><i style={{width:Math.min(100,state.x/5700*100)+'%'}}/></div>
 <div className="adventure-viewport" dir="ltr"><div ref={root} className="adventure-canvas" aria-label="Emerald Forest gameplay"/><div className="gesture-surface" aria-label={t("Drag to move, swipe up to jump, tap to strike","اسحب للحركة، اسحب لأعلى للقفز، المس للهجوم")} onPointerDown={gestureDown} onPointerMove={gestureMove} onPointerUp={e=>release(e)} onPointerCancel={e=>release(e,true)} onLostPointerCapture={e=>release(e,true)}/>
 {!ready&&!error&&<div className="game-overlay"><div className="game-result"><h3>{t('Entering the forest…','جارٍ دخول الغابة…')}</h3></div></div>}
 {error&&<div className="game-overlay"><div className="game-result"><h3>{t('Could not load the game','تعذر تحميل اللعبة')}</h3><button onClick={restart}>{t('Retry','إعادة المحاولة')}</button></div></div>}
 {(paused||exit||result)&&!error&&<div className="game-overlay" dir={ar?'rtl':'ltr'}><div className="game-result">
 {result?<><div className="result-stars">{Array.from({length:3},(_,i)=><Star key={i} fill={i<result.stars?'#f5d17a':'none'} color="#f5d17a" size={34}/>)}</div><h3>{result.success?t('Forest restored!','استعدت الغابة!'):t('The forest awaits','الغابة في انتظارك')}</h3><p>{result.success?t('Score: ','النقاط: ')+result.score:t('Five falls. Try a fresh attempt.','خمس سقطات. جرب مرة أخرى.')} · {result.shards}/10 {t('shards','شظايا')}</p><button className="game-primary" onClick={restart}>{result.success?t('Replay level','إعادة المستوى'):t('Try again','حاول مجددًا')}</button><button onClick={onExit}>{t('Back to journey','العودة للرحلة')}</button></>:exit?<><h3>{t('Leave this level?','تغادر المستوى؟')}</h3><p>{t('Your current attempt will be lost. Best results stay saved.','ستفقد المحاولة الحالية، وستبقى أفضل نتائجك محفوظة.')}</p><button className="game-primary" onClick={()=>setExit(false)}>{t('Keep playing','تابع اللعب')}</button><button onClick={onExit}>{t('Leave','غادر')}</button></>:<><h3>{t('Paused','متوقف مؤقتًا')}</h3><button className="game-primary" onClick={()=>setPaused(false)}>{t('Resume','استئناف')}</button><button onClick={restart}><RotateCcw size={17}/>{t('Restart','إعادة')}</button></>}
 </div></div>}
 </div>
 <div className="adventure-objective" role="status">{state.phase==='boss'?t('Guardian of the Grove · dodge the glowing slam, then strike','حارس البستان · تفادَ الضربة المتوهجة ثم هاجم'):state.phase==='exit'?t('Guardian defeated! Reach the portal.','هُزم الحارس! اعبر البوابة.'):t('Collect emerald shards, activate checkpoints and defeat the guardian.','اجمع شظايا الزمرد وفعّل نقاط الحفظ واهزم الحارس.')}{state.phase==='boss'&&<span className="boss-health"><i style={{width:state.boss/8*100+'%'}}/></span>}</div>
 <p className="gesture-guide">{t('Drag ← → to move · Swipe ↑ to jump · Tap to strike','اسحب يمينًا أو يسارًا للحركة · لأعلى للقفز · المس للهجوم')}</p>
 <p className="keyboard-guide">{t('Keyboard: ← → / A D · Space to jump · X to strike','لوحة المفاتيح: الأسهم أو A D · مسافة للقفز · X للهجوم')}</p>
 </section>;
}
