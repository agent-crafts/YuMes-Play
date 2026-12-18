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
export type Result={gameId:'yumes-adventure';levelId:1;attemptId:string;success:boolean;score:number;stars:number;shards:number;deaths:number;seconds:number};
