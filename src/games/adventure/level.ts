// Hand-authored world. Coordinates use a 960 × 540 virtual camera.
export const WIDTH=5920, GROUND=446;
export const ledges: readonly [number,number,number][] = [
 [0,850,446],[945,650,446],[1695,665,446],[2465,680,446],[3250,790,446],[4140,1780,446],
 [390,165,362],[1100,160,350],[1830,140,350],[2000,180,270],[2680,180,350],[3450,180,350],[3670,145,270],[4350,155,350]
];
export const shards = [[240,400],[460,320],[1010,400],[1160,308],[1860,308],[2070,228],[2740,308],[3550,308],[3730,228],[4380,308]] as const;
export const foes = [[665,35],[1430,40],[2245,35],[2990,35],[3910,35],[4530,35]] as const;
export const checkpoints=[{x:1800,y:GROUND-4},{x:4270,y:GROUND-4}];
export const BOSS_X=5100, EXIT_X=5700;
export const ARENA_START=4670, ARENA_END=5580;
export const gaps=[850,1595,2360,3145,4040] as const;
// Overhead snags: their lower edge is above a sliding Mesk's collision hull.
export const snags=[1265,2780,3630] as const;
export type Input='left'|'right'|'jump'|'attack'|'slide';
export type Snapshot={hp:number;shards:number;enemies:number;boss:number;checkpoint:number;deaths:number;phase:'forest'|'boss'|'exit';x:number;time:number};
export type Result={gameId:'yumes-adventure';levelId:number;attemptId:string;success:boolean;score:number;stars:number;shards:number;deaths:number;seconds:number};

export const levelTitles=[['Beginning of the Story','بداية الحكاية'],['Wish Falls','شلالات الأمنيات'],['Secret Garden','حديقة الأسرار'],['Gem Cavern','كهف الجواهر'],['Emerald Guardian','حارس وادي الزمرد']] as const;
export function getLevel(id:number){
 if(id===1)return {ledges,shards,foes,checkpoints,gaps,snags,bossHP:0,tint:0xffffff};
 const layouts:Record<number,{ground:number[][];extra:number[][];gems:number[][];enemies:number[][];crawl:number[];bossHP:number;tint:number}>={
 2:{ground:[[0,650],[740,280],[1110,300],[1510,450],[2060,280],[2440,350],[2890,550],[3540,350],[3990,1930]],extra:[[450,170,360],[790,180,370],[1550,180,350],[2490,180,350],[3000,180,350],[4300,180,350]],gems:[[240,400],[510,320],[900,330],[1250,400],[1650,310],[2200,400],[2570,310],[3080,310],[4380,310],[4600,400]],enemies:[[1250,30],[3200,30]],crawl:[],bossHP:0,tint:0xb5eaff},
 3:{ground:[[0,1200],[1290,1500],[2880,3040]],extra:[[400,220,350],[620,220,270],[840,220,190],[1500,220,350],[1720,220,270],[1940,220,190],[3100,220,350],[3320,220,270],[3540,220,190]],gems:[[240,400],[480,310],[700,230],[1580,310],[1800,230],[2100,400],[3180,310],[3400,230],[4000,400],[4600,400]],enemies:[[950,35],[2400,35],[3900,35]],crawl:[1100,2650],bossHP:0,tint:0xffe5b5},
 4:{ground:[[0,900],[990,950],[2040,950],[3090,950],[4140,1780]],extra:[[500,160,350],[1300,160,350],[2300,160,350],[3400,160,350],[4500,160,350]],gems:[[240,400],[580,310],[1100,400],[1380,310],[2200,400],[2380,310],[3300,400],[3480,310],[4300,400],[4580,310]],enemies:[[800,25],[1850,25],[2900,25]],crawl:[350,1600,2600,3700,4700],bossHP:0,tint:0xdac4ff},
 5:{ground:[[0,1100],[1200,1200],[2500,1200],[3800,2120]],extra:[[500,180,350],[1500,180,350],[2500,180,350],[3500,180,350]],gems:[[240,400],[580,310],[1000,400],[1580,310],[2000,400],[2580,310],[3000,400],[3580,310],[4000,400],[4500,400]],enemies:[[1200,35],[2200,35],[4200,35]],crawl:[800,2800,4100],bossHP:12,tint:0xffe4a0}};
 const d=layouts[id]??layouts[2];return {ledges:[...d.ground.map(([x,w])=>[x,w,GROUND]),...d.extra] as [number,number,number][],shards:d.gems as [number,number][],foes:d.enemies as [number,number][],checkpoints:[{x:id===2?1850:1800,y:GROUND-4},{x:4270,y:GROUND-4}],gaps:d.ground.slice(0,-1).map(([x,w])=>x+w),snags:d.crawl,bossHP:d.bossHP,tint:d.tint};
}
