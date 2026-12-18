export const worlds: Record<string,{en:string;ar:string;colors:[string,string];symbol:string;levels:number}> = {
 'yumes-adventure':{en:'Emerald Valley',ar:'وادي الزمرد',colors:['#d9f2c5','#256e4b'],symbol:'✦',levels:20},
 'neon-rush':{en:'Neon City',ar:'مدينة النيون',colors:['#101b38','#49e9ff'],symbol:'⚡',levels:50},
 'mind-flip':{en:'Memory Forest',ar:'غابة الذاكرة',colors:['#13231d','#ceef90'],symbol:'✦',levels:50},
 'color-panic':{en:'Color Islands',ar:'جزر الألوان',colors:['#321c48','#ffb5ef'],symbol:'◆',levels:50},
};
export type LevelResult={score:number;stars:number;shards?:number};
export type Progress=Record<string,Record<number,LevelResult>>;
export function loadProgress():Progress {
 try {const raw=JSON.parse(localStorage.getItem('yumes.progress.v1')||'{}');const out:Progress={};for(const [id,w] of Object.entries(worlds)){out[id]={};for(let n=1;n<=w.levels;n++){const r=raw?.[id]?.[n];if(!r||(id==='yumes-adventure'&&(n!==1||!Number.isInteger(r.shards)||r.shards<0||r.shards>10))||!Number.isFinite(r.score)||r.score<0||!Number.isInteger(r.stars)||r.stars<1||r.stars>3)break;out[id][n]={score:r.score,stars:r.stars,...(id==='yumes-adventure'?{shards:r.shards}:{})};}}return out;}catch{return {};}
}
export function nextLevel(progress:Progress,id:string){return Object.keys(progress[id]||{}).length+1;}

export function saveResult(id:string,level:number,result:LevelResult){const p=loadProgress();if(!worlds[id]||(id==='yumes-adventure'&&(level!==1||!Number.isInteger(result.shards)||result.shards!<0||result.shards!>10))||level<1||level>worlds[id].levels||level>nextLevel(p,id)||!Number.isInteger(level)||!Number.isFinite(result.score)||result.score<0||!Number.isInteger(result.stars)||result.stars<1||result.stars>3)return;const old=p[id]?.[level];p[id]={...p[id],[level]:{score:Math.max(old?.score||0,result.score),stars:Math.max(old?.stars||0,result.stars),...(id==='yumes-adventure'?{shards:Math.max(old?.shards||0,result.shards||0)}:{})}};try{localStorage.setItem('yumes.progress.v1',JSON.stringify(p));}catch{/* storage unavailable */}}


export function progressTotals(){const p=loadProgress(),records=Object.values(p).flatMap(g=>Object.values(g));return {cleared:records.length,xp:records.length*100,coins:records.reduce((n,r)=>n+(r.shards||0),0)};}
