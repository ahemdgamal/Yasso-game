const Sound={ctx:null,muted:false,
 start(){try{if(!this.ctx){const A=window.AudioContext||window.webkitAudioContext;this.ctx=new A();this.out=this.ctx.createGain();this.out.connect(this.ctx.destination);
  const n=[523,659,784,880,1047,880,784,659,587,698,880,698];let i=0;setInterval(()=>{if(this.muted||document.hidden)return;this.note(n[i%12]*[1,.75,1.25,1.12,1][this.level||0],2.4,.035);if(!this.level&&Math.random()<.25){const f=2200+Math.random()*900;[0,.12,.22].forEach(w=>this.note(f+w*2000,.1,.02,w))};if(i%4==0)this.note(n[i%12]/4,4,.05);i++},650)}this.ctx.resume()}catch(e){document.getElementById('mute').textContent='الصوت غير متاح'}},
 note(f,d,v,w=0,type='sine'){if(!this.ctx||this.muted)return;const t=this.ctx.currentTime+w,o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.03);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(this.out);o.start(t);o.stop(t+d)},
 play(k){const s={tap:[880],star:[784,988,1175,1568],door:[147,196,247],gift:[523,659,784,1047,1319,1568],no:[220]}[k];s.forEach((f,i)=>this.note(f,k=='tap'?.25:1.2,.12,i*.11,k=='door'?'triangle':'sine'))},
 toggle(){this.muted=!this.muted;if(this.out)this.out.gain.value=this.muted?0:1;return this.muted}
};
