// Hand-authored world. Coordinates use a 960 × 540 virtual camera.
export const WIDTH=5920, GROUND=446;
export const ledges: readonly [number,number,number][] = [
 [0,740,446],[850,650,446],[1630,660,446],[2420,650,446],[3200,770,446],[4100,1820,446],
 [380,160,350],[1080,170,335],[1790,150,350],[2000,150,265],[2660,170,334],[3460,180,338],[3660,160,250],[4300,170,335]
];
export const shards = [[240,400],[460,305],[1010,400],[1160,290],[1860,305],[2070,220],[2740,289],[3550,293],[3730,205],[4380,290]] as const;
export const foes = [[610,120],[1320,90],[2180,80],[2910,100],[3850,70],[4540,90]] as const;
export const checkpoints=[{x:1735,y:GROUND-4},{x:4230,y:GROUND-4}];
export const BOSS_X=5100, EXIT_X=5700;
export type Input='left'|'right'|'jump'|'attack';
export type Snapshot={hp:number;shards:number;enemies:number;boss:number;checkpoint:number;deaths:number;phase:'forest'|'boss'|'exit';x:number;time:number};
export type Result={gameId:'yumes-adventure';levelId:1;attemptId:string;success:boolean;score:number;stars:number;shards:number;deaths:number;seconds:number};
