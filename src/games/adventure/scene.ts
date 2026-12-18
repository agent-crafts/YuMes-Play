import Phaser from 'phaser';
import {WIDTH,GROUND,ledges,shards,foes,checkpoints,BOSS_X,EXIT_X,type Input,type Snapshot,type Result} from './level';
import {ForestAudio} from './audio';
import {createAnimations,preloadAnimations,attackFrame,type MeskState} from './animation';
type Enemy={sprite:Phaser.GameObjects.Sprite;x:number;range:number;hp:number;nextHit:number;boss:boolean;hitUntil?:number;dead?:boolean;bar?:Phaser.GameObjects.Graphics};
export type Hooks={keys:Set<Input>;audio:ForestAudio;update:(s:Snapshot)=>void;finish:(r:Result)=>void;ready:()=>void;attemptId:string;ar:boolean};
const H=540;
export function launch(parent:HTMLElement,hooks:Hooks){
 const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const viewWidth=()=>Math.max(250,Math.round(H*parent.clientWidth/Math.max(1,parent.clientHeight)));let W=viewWidth();
 class Forest extends Phaser.Scene{
  player!:Phaser.Physics.Arcade.Sprite; actor!:Phaser.GameObjects.Sprite; state:MeskState='idle'; attackFacing=1; attackHit=false; actionUntil=0; dyingUntil=0; wasGrounded=false; jumpUntil=0; lastDust=0; platforms!:Phaser.Physics.Arcade.StaticGroup;
  bg!:Phaser.GameObjects.TileSprite; mist!:Phaser.GameObjects.Graphics; enemies:Enemy[]=[];
  gems:Phaser.GameObjects.Image[]=[]; flags:Phaser.GameObjects.Container[]=[];
  hp=5; collected=0;kills=0;deaths=0;checkpoint=0;bossHP=8; face=1; lastGround=0;lastJump=0;nextAttack=0;invulnerable=0;start=0;elapsed=0;lastPublish=0;ended=false;bossStarted=false; bossAttack=0;
  particles!:Phaser.GameObjects.Particles.ParticleEmitter; portal!:Phaser.GameObjects.Container; blade!:Phaser.GameObjects.Graphics; hint!:Phaser.GameObjects.Text; heroShadow!:Phaser.GameObjects.Ellipse;
  constructor(){super('forest');}
  preload(){const root=import.meta.env.BASE_URL+'art/adventure/';this.load.image('forest',root+'forest.webp');this.load.image('mesk',root+'mesk.webp');preloadAnimations(this,root);}
  create(){
   this.physics.world.setBounds(0,0,WIDTH,H+240,true,true,true,false);
   this.cameras.main.setBounds(0,0,WIDTH,H);
   this.bg=this.add.tileSprite(0,0,W,H,'forest').setOrigin(0).setScrollFactor(0).setDepth(-10);
   const tx=this.textures.get('forest').getSourceImage();this.bg.setTileScale(Math.max(H/tx.height,W/tx.width));
   this.mist=this.add.graphics().setScrollFactor(0).setDepth(-8);
   this.mist.fillStyle(0x09221b,.16);if(this.game.renderer.type===Phaser.WEBGL)this.mist.fillGradientStyle(0x0b2424,0x0b2424,0x09221b,0x09221b,.12,.12,.58,.58);this.mist.fillRect(0,0,W,H);
   const g=this.make.graphics({x:0,y:0});
   g.fillStyle(0xffffff);g.fillRect(0,0,8,8);g.generateTexture('solid',8,8);g.clear();
   // Four individually drawn foot/antenna positions give crawlers a real gait.
   for(let i=0;i<4;i++){
    const stride=[-5,0,5,0][i];g.fillStyle(0x38261e);
    for(let leg=0;leg<4;leg++){const x=13+leg*12;g.fillRoundedRect(x+(leg%2?stride:-stride),35,10,13,4);}
    g.fillStyle(0x48312c);g.fillEllipse(32,30,57,35);g.fillStyle(0x896248);g.fillEllipse(30,25,54,32);
    g.fillStyle(0x597c38);g.fillEllipse(24,17,44,18);g.lineStyle(3,0x76944e);g.lineBetween(19,14,14+stride,4);g.lineBetween(36,14,41-stride,4);
    g.fillStyle(0xffc56a);g.fillCircle(19,26,5);g.fillCircle(37,26,5);g.fillStyle(0x182c25);g.fillCircle(17,27,2);g.fillCircle(35,27,2);
    g.generateTexture('crawler-'+i,64,52);g.clear();
   }
   g.fillStyle(0xfff5b1);g.fillCircle(5,5,5);g.generateTexture('spark-particle',10,10);g.clear();
   g.fillStyle(0xd2ff94,.17);g.fillCircle(24,24,24);g.fillStyle(0x8afc9d,.5);g.fillCircle(24,24,16);g.fillStyle(0xd7ffb1);g.fillPoints([{x:24,y:5},{x:36,y:22},{x:24,y:43},{x:12,y:22}],true);g.fillStyle(0x80c878);g.fillTriangle(24,5,36,22,24,43);g.lineStyle(2,0xfffbd1);g.strokePoints([{x:24,y:5},{x:36,y:22},{x:24,y:43},{x:12,y:22}],true);g.generateTexture('shard',48,48);g.destroy();
   createAnimations(this);
   this.particles=this.add.particles(0,0,'spark-particle',{emitting:false,lifespan:{min:180,max:520},speed:{min:35,max:150},angle:{min:190,max:350},scale:{start:.65,end:0},alpha:{start:1,end:0},gravityY:170,tint:[0xe7ffa3,0x98c05e,0xffd88e]}).setDepth(7);
   this.platforms=this.physics.add.staticGroup();
   const rng=new Phaser.Math.RandomDataGenerator(['emerald-awakening']);
   for(const [x,w,y] of ledges){
    const p=this.platforms.create(x+w/2,y+18,'solid') as Phaser.Physics.Arcade.Image;p.setDisplaySize(w,36).refreshBody().setVisible(false);if(y!==GROUND){const body=p.body as Phaser.Physics.Arcade.StaticBody;body.checkCollision.left=false;body.checkCollision.right=false;body.checkCollision.down=false;}
    const a=this.add.graphics().setDepth(-1);a.fillStyle(0x132a23);a.fillRoundedRect(x,y+4,w,(y===GROUND?H-y+40:32),10);a.fillGradientStyle(0x4a6940,0x273d30,0x112c25,0x112c25,1);a.fillRoundedRect(x+2,y+6,w-4,(y===GROUND?H-y+20:26),8);
    a.fillStyle(0x71974a);a.fillRoundedRect(x,y-3,w,13,6);a.lineStyle(2,0xc0d87c,.8);a.lineBetween(x+6,y-2,x+w-8,y-2);
    for(let n=10;n<w-12;n+=rng.between(20,48)){const yy=y+rng.between(14,y===GROUND?48:22);a.fillStyle(rng.pick([0x30573a,0x48644a,0x213b30]));a.fillRoundedRect(x+n,yy,rng.between(9,26),rng.between(5,15),3);if(rng.frac()>.41){if(n%3===0){const grass=this.add.graphics({x:x+n,y:y-2}).setDepth(0);grass.lineStyle(2,0x95b65d,.85);grass.lineBetween(0,0,-5,-rng.between(8,22));grass.lineBetween(0,0,7,-rng.between(8,19));if(!reduceMotion)this.tweens.add({targets:grass,angle:{from:-9,to:9},duration:rng.between(1100,2300),yoyo:true,repeat:-1,ease:'Sine.inOut'});}else{a.lineStyle(2,0x95b65d,.8);a.lineBetween(x+n,y-3,x+n-5,y-12);a.lineBetween(x+n,y-3,x+n+7,y-15);}}}
   }
   for(let i=0;i<65;i++){const x=rng.between(0,WIDTH),y=rng.between(40,405);const light=this.add.circle(x,y,rng.realInRange(1,3),0xe2f7ac,rng.realInRange(.2,.7)).setDepth(-2);this.tweens.add({targets:light,y:y-16,alpha:.12,duration:rng.between(1100,2400),yoyo:true,repeat:-1});}
   this.gems=shards.map(([x,y])=>{const gem=this.add.image(x,y,'shard').setDisplaySize(38,38);this.tweens.add({targets:gem,y:y-6,duration:730,yoyo:true,repeat:-1,ease:'Sine.inOut'});return gem;});
   for(const cp of checkpoints){const base=this.add.ellipse(0,-2,60,12,0x457b46),pole=this.add.rectangle(0,-45,5,85,0x9eae70),halo=this.add.circle(0,-78,17,0x5a9d76,.25),crystal=this.add.image(0,-78,'shard').setDisplaySize(36,36).setTint(0x669a77);this.flags.push(this.add.container(cp.x,cp.y,[base,pole,halo,crystal]));}
   this.heroShadow=this.add.ellipse(0,0,56,10,0x091a14,.46);
   this.player=this.physics.add.sprite(105,GROUND-70,'mesk').setDisplaySize(88,96).setDepth(5).setCollideWorldBounds(true).setVisible(false);
   this.actor=this.add.sprite(this.player.x,this.player.y+48,'anim-locomotion',0).setOrigin(.5,242/256).setDisplaySize(134,134).setDepth(5).play('mesk-idle');
   this.actor.on(Phaser.Animations.Events.ANIMATION_UPDATE,(anim:Phaser.Animations.Animation,frame:Phaser.Animations.AnimationFrame)=>{parent.dataset.frame=String(frame.index);if(anim.key==='mesk-attack'&&frame.index>=attackFrame&&!this.attackHit&&this.state==='attack'&&!this.dyingUntil){this.attackHit=true;this.strike();}});
   // Cap collision hull independently of illustration/cape/sword.
   this.player.body!.setSize(this.player.width*.43,this.player.height*.80);
   this.player.body!.setOffset(this.player.width*.285,this.player.height*.16);
   this.physics.add.collider(this.player,this.platforms);
   this.cameras.main.startFollow(this.player,true,.12,.08,-Math.min(170,W*.12),0);
   this.scale.on('resize',(size:Phaser.Structs.Size)=>{W=size.width;this.bg.setSize(W,H);this.bg.setTileScale(Math.max(H/tx.height,W/tx.width));this.mist.clear();this.mist.fillStyle(0x09221b,.16);if(this.game.renderer.type===Phaser.WEBGL)this.mist.fillGradientStyle(0x0b2424,0x0b2424,0x09221b,0x09221b,.12,.12,.58,.58);this.mist.fillRect(0,0,W,H);this.cameras.main.setFollowOffset(-Math.min(170,W*.12),0);});
   for(const [x,range] of foes)this.enemies.push({sprite:this.add.sprite(x,GROUND-27,'crawler-0').setDisplaySize(65,54).setDepth(3).play('crawler-walk'),x,range,hp:2,nextHit:0,boss:false});
   const guardian=this.add.sprite(BOSS_X,GROUND-86,'anim-guardian',0).setOrigin(.5,242/256-86/208).setDisplaySize(208,208).setDepth(4).play('guardian-idle');
   this.enemies.push({sprite:guardian,x:BOSS_X,range:150,hp:8,nextHit:0,boss:true,bar:this.add.graphics().setDepth(6)});
   const gate=this.add.graphics();gate.lineStyle(20,0x324b3e);gate.strokeRoundedRect(-47,-132,94,132,44);gate.lineStyle(4,0x92bb73);gate.strokeRoundedRect(-47,-132,94,132,44);const core=this.add.ellipse(0,-65,69,114,0x22574b,.62);this.portal=this.add.container(EXIT_X,GROUND,[core,gate]).setDepth(1);
   this.blade=this.add.graphics().setDepth(8);
   this.hint=this.add.text(0,0,'',{fontFamily:'system-ui, sans-serif',fontSize:'19px',fontStyle:'bold',color:'#e8ffd8',stroke:'#152e25',strokeThickness:5}).setOrigin(.5).setDepth(15);
   const labels:[[number,string,string],[number,string,string],[number,string,string]]=[[290,'THE EMERALD AWAKENING','صحوة الزمرد'],[1760,'Whispering Grove','البستان الهامس'],[4240,'Guardian’s Sanctum','معبد الحارس']];
   labels.forEach(([x,en,ar])=>this.add.text(x,125,hooks.ar?ar:en,{fontFamily:'Georgia, serif',fontSize:'25px',color:'#f5f5be',stroke:'#17332a',strokeThickness:4}).setOrigin(.5).setDepth(0));
   parent.dataset.animation='idle';this.start=this.time.now;hooks.ready();this.publish();
  }
  publish(){hooks.update({hp:this.hp,shards:this.collected,enemies:this.kills,boss:this.bossHP,checkpoint:this.checkpoint,deaths:this.deaths,phase:this.bossHP===0?'exit':this.bossStarted?'boss':'forest',x:Math.round(this.player.x),time:Math.floor(this.elapsed/1000)});}
  playState(state:MeskState){if(this.state===state)return;this.state=state;this.actor.play('mesk-'+state);parent.dataset.animation=state;}
  syncActor(){const p=this.player;this.actor.setPosition(p.x,p.y+48).setFlipX((this.state==='attack'?this.attackFacing:this.face)<0);}
  burst(x:number,y:number,count=8){if(!reduceMotion)this.particles.explode(count,x,y);}
  strike(){const p=this.player;hooks.audio.effect('attack');for(const e of this.enemies){if(e.hp<=0||Math.abs(e.sprite.y-p.y)>(e.boss?145:110)||Math.abs(e.sprite.x-p.x)>(e.boss?155:108)||((e.sprite.x-p.x)*this.attackFacing<-28))continue;e.hp--;e.hitUntil=this.time.now+155;e.sprite.setTint(0xffe7b0);this.burst(e.sprite.x,e.sprite.y,12);if(e.boss){this.bossHP=e.hp;this.bossStarted=true;}if(!e.hp){e.dead=true;if(e.boss){e.sprite.play('guardian-death');e.bar?.clear();this.cameras.main.flash(180,126,220,132,false);}else{e.sprite.anims.stop();this.kills++;}
     this.tweens.add({targets:e.sprite,alpha:0,duration:400,delay:e.boss?400:100,onComplete:()=>e.sprite.setVisible(false)});}}}
  hurt(time:number,source:number){if(time<this.invulnerable||this.ended||this.dyingUntil)return;this.hp--;this.invulnerable=time+1000;hooks.audio.effect('hit');this.player.setVelocity((this.player.x<source?-1:1)*260,-285);this.actionUntil=time+170;this.playState('hurt');this.burst(this.player.x,this.player.y,7);this.cameras.main.shake(90,.003);if(this.hp<=0)this.respawn(time);}
  respawn(time:number){if(this.dyingUntil)return;this.dyingUntil=time+360;this.deaths++;if(this.player.y>H){this.player.y=H-45;this.syncActor();}this.player.setVelocity(0,0);(this.player.body as Phaser.Physics.Arcade.Body).allowGravity=false;this.playState('death');this.actor.setAlpha(1);this.publish();}
  restore(time:number){this.dyingUntil=0;this.hp=5;this.invulnerable=time+1000;this.actionUntil=0;this.nextAttack=time;this.attackHit=false;this.wasGrounded=false;const cp=checkpoints[this.checkpoint-1];this.player.setPosition(cp?.x??105,(cp?.y??GROUND)-75).setVelocity(0,0);(this.player.body as Phaser.Physics.Arcade.Body).allowGravity=true;this.playState('idle');this.syncActor();this.cameras.main.flash(250,30,65,48,false);this.publish();if(this.deaths>=5)this.finish(false);}
  finish(success:boolean){if(this.ended)return;this.ended=true;this.physics.pause();this.player.setVelocity(0,0);if(success)hooks.audio.effect('win');const stars=success?(this.deaths===0&&this.collected===shards.length?3:this.deaths<=2&&this.collected>=7?2:1):0;hooks.finish({gameId:'yumes-adventure',levelId:1,attemptId:hooks.attemptId,success,score:success?500+this.collected*50+this.kills*40+stars*100:0,stars,shards:this.collected,deaths:this.deaths,seconds:Math.floor(this.elapsed/1000)});}
  update(time:number,delta:number){
   if(!this.player||this.ended)return;this.elapsed+=delta;const p=this.player,b=p.body as Phaser.Physics.Arcade.Body,k=hooks.keys;
   if(this.dyingUntil){if(time>=this.dyingUntil)this.restore(time);return;}
   const grounded=b.blocked.down||b.touching.down;if(grounded)this.lastGround=time;
   const dir=Number(k.has('right'))-Number(k.has('left'));p.setVelocityX(dir*300);if(dir)this.face=dir;
   if(k.has('jump')&&time-this.lastGround<150&&time-this.lastJump>310){p.setVelocityY(-630);this.lastJump=time;this.lastGround=0;this.jumpUntil=time+220;hooks.audio.effect('jump');this.burst(p.x,p.y+45,5);}
   const landing=grounded&&!this.wasGrounded&&time-this.lastJump>200;this.wasGrounded=grounded;
   if(landing){this.burst(p.x,p.y+45,6);if(this.state!=='attack'&&this.state!=='hurt'){this.actionUntil=time+130;this.playState('land');}}
   if(k.has('attack')&&time>=this.nextAttack&&(this.state!=='hurt'||time>=this.actionUntil)&&this.state!=='attack'){this.nextAttack=time+410;this.attackFacing=this.face;this.attackHit=false;this.actionUntil=time+389;this.playState('attack');}
   if((this.state==='attack'?!this.actor.anims.isPlaying:(this.state==='hurt'||this.state==='land')&&time>=this.actionUntil))this.playState(!grounded||time<this.jumpUntil?(b.velocity.y<0?'jump':'fall'):dir?'run':'idle');
   else if(this.state!=='attack'&&this.state!=='hurt'&&this.state!=='land')this.playState(!grounded||time<this.jumpUntil?(b.velocity.y<0?'jump':'fall'):dir?'run':'idle');
   if(grounded&&dir&&time-this.lastDust>120){this.lastDust=time;this.burst(p.x-dir*20,p.y+46,2);}
   this.syncActor();this.actor.setAlpha(!reduceMotion&&time<this.invulnerable&&Math.floor(time/85)%2===0?.55:1);
   this.heroShadow.setPosition(p.x,Math.min(GROUND,p.y+48)).setAlpha(grounded?.45:.15);
   this.bg.tilePositionX=this.cameras.main.scrollX*.27;
   this.blade.clear();if(this.state==='attack'&&this.attackHit&&time<this.actionUntil-65){this.blade.lineStyle(9,0xe8ffac,.82);this.blade.beginPath();this.blade.arc(p.x+this.attackFacing*16,p.y,67,this.attackFacing===1?-1.1:2.04,this.attackFacing===1?1.1:4.24);this.blade.strokePath();this.blade.lineStyle(3,0xffffff,.9);this.blade.strokePath();}
   for(const gem of this.gems){if(gem.active&&Phaser.Math.Distance.Between(p.x,p.y,gem.x,gem.y)<49){gem.setActive(false).setVisible(false);this.collected++;this.burst(gem.x,gem.y,14);hooks.audio.effect('coin');}}
   checkpoints.forEach((cp,i)=>{if(this.checkpoint<i+1&&Math.abs(p.x-cp.x)<65&&p.y>260){this.checkpoint=i+1;this.hp=5;(this.flags[i].list[3] as Phaser.GameObjects.Image).clearTint();hooks.audio.effect('checkpoint');}});
   for(const e of this.enemies){if(e.hp<=0)continue;const s=e.sprite;if(e.boss){if(p.x>4620){this.bossStarted=true;const toward=Math.sign(p.x-s.x);s.x=Phaser.Math.Clamp(s.x+toward*delta*.075,4800,5500);s.setFlipX(toward>0);if(this.bossAttack===0)this.bossAttack=time+2000;if(time>=this.bossAttack){this.bossAttack=time+2300;s.play('guardian-slam');this.burst(s.x,GROUND-6,22);this.cameras.main.shake(100,.002);if(Math.abs(p.x-s.x)<200&&grounded)this.hurt(time,s.x);}const warn=this.bossAttack-time<650;if(warn){if(s.anims.currentAnim?.key!=='guardian-windup')s.play('guardian-windup');}else if(s.anims.currentAnim?.key!=='guardian-slam'||!s.anims.isPlaying)s.play('guardian-walk',true);s.setTint((e.hitUntil??0)>time?0xffe7b0:warn?0xffaa79:0xffffff);if(warn){this.blade.lineStyle(3,0xffb371,.8);this.blade.strokeEllipse(s.x,GROUND-5,380,24);}e.bar!.clear();e.bar!.fillStyle(0x142c24);e.bar!.fillRoundedRect(s.x-68,s.y-102,136,9,4);e.bar!.fillStyle(0xf5ae65);e.bar!.fillRoundedRect(s.x-68,s.y-102,136*e.hp/8,9,4);}}
    else{if((e.hitUntil??0)<=time)s.clearTint();s.x=e.x+Math.sin(time/810+e.x)*e.range;s.setFlipX(Math.cos(time/810+e.x)>0);s.y=GROUND-27+Math.sin(time/140)*2;}
    if(Math.abs(p.x-s.x)<(e.boss?74:43)&&Math.abs(p.y-s.y)<(e.boss?99:44))this.hurt(time,s.x);
   }
   if(p.y>H+100)this.respawn(time);
   const open=this.bossHP===0;(this.portal.list[0] as Phaser.GameObjects.Ellipse).setFillStyle(open?0xc7ff8b:0x22574b,open?.86:.62);
   if(p.x>EXIT_X-65&&p.y>260&&open)this.finish(true);
   this.hint.setPosition(p.x,p.y-74).setText(p.x<330?(hooks.ar?'تحرك واقفز واضرب':'Move • Jump • Strike'):p.x>EXIT_X-180&&!open?(hooks.ar?'اهزم الحارس أولاً':'Defeat the guardian first'):'');
   if(time-this.lastPublish>110){this.lastPublish=time;this.publish();}
  }
 }
 const game=new Phaser.Game({type:Phaser.AUTO,parent,width:W,height:H,backgroundColor:'#112b25',scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},physics:{default:'arcade',arcade:{gravity:{x:0,y:1150},debug:false}},scene:Forest,render:{antialias:true,pixelArt:false},audio:{noAudio:true},banner:false});
 const observer=new ResizeObserver(()=>{const width=viewWidth();if(Math.abs(game.scale.gameSize.width-width)>2)game.scale.setGameSize(width,H);});observer.observe(parent);game.events.once(Phaser.Core.Events.DESTROY,()=>observer.disconnect());return game;
}
