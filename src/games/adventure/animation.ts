import Phaser from 'phaser';

/** Artwork sheets are uniform 256×256 cells, with feet registered at y=242.
 * Keep all animation transforms on the visible actor, separate from Arcade physics.
 */
export const CELL=256;
export const attackFrame=4; // one-based Phaser AnimationFrame index
export type MeskState='idle'|'run'|'jump'|'fall'|'land'|'slide'|'attack'|'hurt'|'death';
const clip=(key:string,texture:string,frames:number[],frameRate:number,repeat=0)=>({
 key,frames:frames.map(frame=>({key:texture,frame})),frameRate,repeat
});
export function preloadAnimations(scene:Phaser.Scene,root:string){
 for(const name of ['locomotion','air','attack','guardian','slide'])scene.load.spritesheet('anim-'+name,root+'anim-'+name+'.webp',{frameWidth:CELL,frameHeight:CELL});
}
export function createAnimations(scene:Phaser.Scene){
 const clips=[
  clip('mesk-idle','anim-locomotion',[0,1,2,3,2,1],6,-1),
  clip('mesk-run','anim-locomotion',[4,5,6,7],12,-1),
  clip('mesk-jump','anim-air',[0,1,2],10),
  clip('mesk-fall','anim-air',[2,3,2,3],6,-1),
  clip('mesk-land','anim-air',[4,5],14),
  clip('mesk-slide','anim-slide',[0,1,2,2,2,3],9),
  clip('mesk-attack','anim-attack',[0,1,2,3,4,5,6],18),
  clip('mesk-hurt','anim-air',[6,5],10),
  clip('mesk-death','anim-air',[6,4,7],9),
  clip('guardian-idle','anim-guardian',[0,1,0,2],3,-1),
  clip('guardian-walk','anim-guardian',[1,0,2,0],5,-1),
  clip('guardian-windup','anim-guardian',[3,4],4),
  clip('guardian-slam','anim-guardian',[5,6],7),
  clip('guardian-death','anim-guardian',[6,7],5),
  {key:'crawler-walk',frames:[0,1,2,3].map(frame=>({key:'crawler-'+frame})),frameRate:10,repeat:-1},
 ];
 for(const c of clips)if(!scene.anims.exists(c.key))scene.anims.create(c);
}
