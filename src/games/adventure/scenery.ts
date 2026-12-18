import Phaser from 'phaser';
export function decorate(scene:Phaser.Scene,level:number,width:number,ground:number,ledges:readonly [number,number,number][],reduced:boolean){
 const rng=new Phaser.Math.RandomDataGenerator(['valley-art-'+level]);
 const animate=(target:Phaser.GameObjects.Graphics,props:object)=>{if(!reduced)scene.tweens.add({targets:target,...props,yoyo:true,repeat:-1,ease:'Sine.inOut'});};
 const far=scene.add.graphics().setDepth(-9).setScrollFactor(.35,0);
 for(let x=0;x<width+800;x+=240){
  const y=rng.between(140,260);
  far.fillStyle(0xffffff,.65);for(let j=0;j<4;j++)far.fillEllipse(x+j*28,y-110-(j%2)*10,75,30);
  if(level===1||level===3){far.fillStyle(0x97603c);far.fillRoundedRect(x+60,y,22,200,10);for(let j=0;j<9;j++){far.fillStyle([0x429c55,0x78c65a,0xa5dc70][j%3]);const cx=x+60+rng.between(-65,65),cy=y+rng.between(-45,35),rad=rng.between(30,55);far.fillCircle(cx,cy,rad);far.fillStyle(0x214e39,.16);far.fillEllipse(cx+rad*.2,cy+rad*.35,rad*1.5,rad*.9);far.fillStyle(0xf0ffbc,.23);far.fillEllipse(cx-rad*.24,cy-rad*.35,rad*1.1,rad*.65);}}
  if(level===2){far.fillStyle(0x8baca5);far.fillRoundedRect(x,y,130,330,22);for(let j=0;j<7;j++){const stream=scene.add.graphics({x:x+20+j*13,y}).setDepth(-8).setScrollFactor(.35,0);stream.fillStyle(j%2?0xcafaff:0x60cce8,.8);stream.fillRoundedRect(0,0,9,300,4);animate(stream,{y:y+14,alpha:.45,duration:450+j*60});}}
  if(level===4){for(let j=0;j<4;j++){const crystal=scene.add.graphics({x:x+j*50,y:420}).setDepth(-7).setScrollFactor(.6,0);crystal.fillStyle([0x8fe7ff,0xe0a5ff,0xa8f5df][j%3],.8);crystal.fillPoints([{x:-22,y:0},{x:-18,y:-95},{x:0,y:-145},{x:25,y:-80},{x:18,y:0}],true);crystal.lineStyle(3,0xffffff,.7);crystal.lineBetween(0,-145,0,-12);animate(crystal,{alpha:.45,duration:1200+j*200});}}
  if(level===5){far.fillStyle(0xe9ca89);far.fillRoundedRect(x+30,130,40,330,8);far.fillStyle(0xffe8b4);far.fillRect(x+35,140,9,300);far.fillStyle(0xc99a4c);far.fillRoundedRect(x+18,115,65,20,5);far.lineStyle(18,0xe9ca89);far.beginPath();far.arc(x+150,135,100,Math.PI,0);far.strokePath();const flag=scene.add.graphics({x:x+70,y:150}).setDepth(-7).setScrollFactor(.35,0);flag.fillStyle(0xe76d93);flag.fillTriangle(0,0,65,18,0,45);animate(flag,{scaleX:.75,duration:700});}
 }
 for(const [x,w,y] of ledges){
  const rock=scene.add.graphics().setDepth(-.5);
  const depth=y===ground?110:45;
  rock.fillStyle(0x173c39,.24);rock.fillEllipse(x+w/2,y+depth+5,w*.95,22);
  rock.fillStyle(0x60432e);rock.fillRoundedRect(x,y+5,w,depth,12);
  for(let n=0;n<w;n+=35){const size=Math.min(35,w-n);rock.fillStyle(rng.pick([0xb58b61,0xd3aa7b,0x99704e,0xc49a70]));rock.fillPoints([{x:x+n+2,y:y+10},{x:x+n+size-2,y:y+8},{x:x+n+size-4,y:y+depth-5},{x:x+n+7,y:y+depth-2}],true);rock.fillStyle(0xffe3ad,.32);rock.fillTriangle(x+n+2,y+10,x+n+size-2,y+8,x+n+8,y+depth-8);rock.fillStyle(0x51382c,.25);rock.fillTriangle(x+n+size-2,y+8,x+n+size-4,y+depth-5,x+n+7,y+depth-2);}
  rock.fillStyle(0x477c27);rock.fillRoundedRect(x,y-3,w,18,6);rock.fillStyle(level===4?0x9cd8f2:0x9cda4e);rock.fillRoundedRect(x,y-6,w,12,5);rock.fillStyle(0xe6ffab,.65);rock.fillRoundedRect(x+4,y-5,w-8,3,2);rock.lineStyle(3,0x4e3527,.4);rock.lineBetween(x+8,y+depth-5,x+w-8,y+depth-5);
  for(let n=5;n<w-5;n+=9){rock.fillStyle(rng.pick([0x9cda45,0xc6ef64,0x5d9c35]));rock.fillTriangle(x+n-4,y+3,x+n+4,y+3,x+n,y+17);}
  for(let n=20;n<w-15;n+=rng.between(45,95)){const flower=scene.add.graphics({x:x+n,y:y-3}).setDepth(0);flower.lineStyle(2,0x43873c);flower.lineBetween(0,0,0,-15);flower.fillStyle(0x64b448);flower.fillEllipse(-5,-7,10,5);flower.fillStyle(rng.pick([0xff9bd2,0xffdc6c,0xffffff,0xc3a4ff]));for(let p=0;p<5;p++)flower.fillCircle(Math.cos(p*1.256)*5,-17+Math.sin(p*1.256)*5,4);flower.fillStyle(0xffc64d);flower.fillCircle(0,-17,3);animate(flower,{angle:8,duration:rng.between(900,1800)});}
 }
 for(let x=180;x<width;x+=320){const butterfly=scene.add.graphics({x,y:rng.between(100,310)}).setDepth(2);butterfly.fillStyle(0xffa6db);butterfly.fillEllipse(-6,-4,13,18);butterfly.fillEllipse(6,-4,13,18);butterfly.fillStyle(0xfff1b0);butterfly.fillEllipse(0,0,3,13);animate(butterfly,{x:x+70,y:butterfly.y-35,scaleX:.65,duration:rng.between(1300,2400)});}
}
