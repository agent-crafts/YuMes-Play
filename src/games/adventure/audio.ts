// Original synthesized sound effects and ambient arpeggio, no external audio.
export class ForestAudio {
 private context?:AudioContext;
 private timer?:number;
 private step=0;
 muted=false;
 start(){if(this.muted)return;try{this.context??=new AudioContext();void this.context.resume().catch(()=>{});if(!this.timer)this.timer=window.setInterval(()=>{const scale=[196,293.66,329.63,440,392,293.66,261.63,329.63];this.tone(scale[this.step++%scale.length],.55,.018,'sine');},480);}catch{/* audio is optional */}}
 tone(hz:number,seconds=.14,volume=.09,type:OscillatorType='sine',end=hz){const c=this.context;if(!c||this.muted||c.state!=='running')return;const o=c.createOscillator(),g=c.createGain(),t=c.currentTime;o.type=type;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,end),t+seconds);g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(volume,t+.015);g.gain.exponentialRampToValueAtTime(.001,t+seconds);o.connect(g).connect(c.destination);o.start();o.stop(t+seconds+.02);}
 effect(kind:'jump'|'attack'|'coin'|'hit'|'checkpoint'|'win'){const sounds={jump:[220,540],attack:[420,90],coin:[660,1320],hit:[170,55],checkpoint:[440,880],win:[523,1046]};const [a,b]=sounds[kind];this.tone(a,kind==='win'?.65:.19,.075,kind==='hit'?'triangle':'sine',b);}
 pause(){if(this.timer)window.clearInterval(this.timer);this.timer=undefined;void this.context?.suspend().catch(()=>{});}
 destroy(){this.pause();void this.context?.close().catch(()=>{});}
}
