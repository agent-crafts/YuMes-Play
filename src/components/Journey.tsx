import {useState} from 'react';
import {LockKeyhole,Star,ChevronRight,TreePine} from 'lucide-react';
import {games,type Game} from '../core/catalog';
import {worlds,loadProgress,nextLevel} from '../core/journey';
import './journey.css';
export function Journey({ar,onOpen}:{ar:boolean;onOpen:(g:Game)=>void}){
 const progress=loadProgress();
 return <div className="journey-list">{games.map(g=>{const w=worlds[g.id],done=nextLevel(progress,g.id)-1;return <button key={g.id} className="journey-world-card surface" onClick={()=>onOpen(g)}><span className="journey-world-icon" style={{background:w.colors[0],color:w.colors[1]}}>{g.id==='yumes-adventure'?<TreePine size={30}/>:w.symbol}</span><span><strong>{g.title}</strong><small>{ar?w.ar:w.en} · {done}/{w.levels}</small><span className="progress-track"><span style={{width:done/w.levels*100+'%'}}/></span></span><ChevronRight className="direction-icon"/></button>})}</div>;
}

const chapters=[['Emerald Valley','وادي الزمرد'],['Golden Kingdom','المملكة الذهبية'],['Crystal Islands','جزر الكريستال'],['Star Kingdom','مملكة النجوم']];
export function GameJourney({game,ar,onStart}:{game:Game;ar:boolean;onStart?:(level:number)=>void}){
 const w=worlds[game.id],progress=loadProgress(),next=nextLevel(progress,game.id),adventure=game.id==='yumes-adventure',[selected,setSelected]=useState(1);

 return <div className="game-journey">{adventure?<div className="adventure-summary"><div><Star size={22} fill="#ffd36a"/><strong>{Object.values(progress[game.id]||{}).reduce((sum,r)=>sum+r.stars,0)} / {w.levels*3}</strong><small>{ar?'النجوم':'Stars'}</small></div><div><strong>{next-1} / {w.levels}</strong><small>{ar?'المستويات':'Levels'}</small></div><div><strong>{Math.round((next-1)/w.levels*100)}%</strong><small>{ar?'التقدم':'Progress'}</small><span className="progress-track"><span style={{width:(next-1)/w.levels*100+'%'}}/></span></div></div>:<><h3>{ar?w.ar:w.en}</h3><p>{next-1}/{w.levels} {ar?'مستوى مكتمل':'levels cleared'}</p></>}

 {adventure?<div className="chapter-cards">{chapters.map(([en,arabic],i)=><section className={'chapter-card chapter-'+i} key={en}><div className="chapter-picture" aria-hidden="true"/><header><h3>{ar?arabic:en}</h3><small>{i*5+1}–{i*5+5} · {Object.keys(progress[game.id]||{}).filter(n=>Number(n)>i*5&&Number(n)<=i*5+5).length}/5</small></header><div className="chapter-path"><svg viewBox="0 0 300 90" preserveAspectRatio="none" aria-hidden="true"><path d="M30 65 Q60 65 90 25 T150 65 T210 25 T270 65" fill="none" stroke="#fff" strokeWidth="4" strokeDasharray="5 5"/></svg>{Array.from({length:5},(_,j)=>{const n=i*5+j+1,r=progress[game.id]?.[n];return <button key={n} className={'world-level '+(r?'cleared':n===next?'current':'')} disabled={n>5||n>next} onClick={()=>onStart?.(n)} aria-label={(ar?'المستوى ':'Level ')+n}>{n>5||n>next?<LockKeyhole size={15}/>:n}<small>{r?'★'.repeat(r.stars):n>5||n>next?n:ar?'ابدأ':'PLAY'}</small></button>})}</div></section>)}</div>:<div className="world-map" style={{backgroundColor:w.colors[0],color:w.colors[1]}}>{Array.from({length:w.levels},(_,i)=><div className={'world-stop '+(i%2?'right':'left')} key={i}><button className="world-level" disabled={i+1>next} onClick={()=>setSelected(i+1)}>{i+1>next?<LockKeyhole size={18}/>:i+1}</button></div>)}</div>}{!adventure&&<p role="status">{ar?'المستوى':'Level'} {selected} · {ar?'اللعبة قيد التطوير':'Game in development'}</p>}</div>;
}
